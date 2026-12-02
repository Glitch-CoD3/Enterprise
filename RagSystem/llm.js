import "./src/loadEnv.js";
import readlineSync from "readline-sync";
import { HumanMessage, SystemMessage, AIMessage } from "@langchain/core/messages";
import { Pinecone } from "@pinecone-database/pinecone";
import { createChatModel } from "./src/models/chatModel.js";
import { createRewriteQueryModel, rewriteQuery } from "./src/models/rewriteQueryModel.js";
import { createEmbeddingModel } from "./src/models/embeddingModel.js";
import { SYSTEM_INSTRUCTIONS } from "./src/instructions/systemMessage.js";

const embeddings = createEmbeddingModel();
const chatModel = createChatModel();
const rewriteModel = createRewriteQueryModel();
const conversationHistory = [];

if (!process.env.PINECONE_INDEX_NAME) {
  throw new Error("PINECONE_INDEX_NAME is missing from .env");
}

const pinecone = new Pinecone();
const pineconeIndex = pinecone.Index(process.env.PINECONE_INDEX_NAME);

// Finds relevant library information and asks the chat model to answer.

async function chatWithGroq(userQuestion) {
  // Keep only recent conversation history
  const recentHistory = conversationHistory.slice(-4);

  // Skip rewriting for the first question
  const searchQuestion =
    recentHistory.length === 0
      ? userQuestion
      : await rewriteQuery(
        rewriteModel,
        userQuestion,
        recentHistory
      );

  // Generate embedding
  const questionVector = await embeddings.embedQuery(searchQuestion);

  // Retrieve fewer documents
  const searchResults = await pineconeIndex.query({
    vector: questionVector,
    topK: 3,
    includeMetadata: true,
  });

  // Limit retrieved context
  const contextParts = [];

  for (const match of searchResults.matches || []) {
    if (match.metadata?.text) {
      contextParts.push(match.metadata.text.slice(0, 1500));
    }
  }

  const context = contextParts.join("\n\n---\n\n");

  const userMessage = new HumanMessage(`
Context:
${context || "No relevant information found."}

Question:
${userQuestion}
`);

  const response = await chatModel.invoke([
    new SystemMessage(SYSTEM_INSTRUCTIONS),
    ...recentHistory,
    userMessage,
  ]);

  const answer = response.content;

  // Maintain conversation history
  conversationHistory.push(new HumanMessage(userQuestion));
  conversationHistory.push(new AIMessage(answer));

  console.log("\nLibrary Assistant:", answer);
}


// Keeps the chat running and lets the user retry after a request error.
async function main() {
  while (true) {
    const userQuestion = readlineSync.question("Enter your question: ");

    if (!userQuestion.trim()) {
      continue;
    }

    try {
      await chatWithGroq(userQuestion);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`\nUnable to answer: ${message}`);
      console.error("Check your internet connection and service settings, then try again.");
    }
  }
}

await main();
