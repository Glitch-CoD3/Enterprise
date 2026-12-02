import { ChatGroq } from "@langchain/groq";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { REWRITE_INSTRUCTIONS } from "../instructions/systemMessage.js";

// Creates the Groq model configured for rewriting follow-up questions.
export function createRewriteQueryModel() {
  if (!process.env.GROQ_API_KEY_REWRITE_QUERY_MODEL) {
    throw new Error("GROQ_API_KEY_REWRITE_QUERY_MODEL is missing from .env");
  }

  return new ChatGroq({
    apiKey: process.env.GROQ_API_KEY_REWRITE_QUERY_MODEL,
    model: process.env.QUERY_REWRITE_MODEL,
    temperature: 0,
    maxTokens: 150,
  });
}

// Uses the supplied chat model to rewrite a question from the conversation history.
export async function rewriteQuery(model, question, history) {
  const response = await model.invoke([
    new SystemMessage(REWRITE_INSTRUCTIONS),
    ...history,
    new HumanMessage(question),
  ]);
  const rewrittenQuestion = getResponseText(response.content).trim();

  if (!rewrittenQuestion) {
    console.warn("The rewrite model returned no text; using the original question.");
    return question;
  }

  return rewrittenQuestion;
}

// Converts the model response into a regular string.
function getResponseText(content) {
  if (typeof content === "string") {
    return content;
  }

  if (Array.isArray(content)) {
    let text = "";

    for (const part of content) {
      if (typeof part === "string") {
        text += part;
      } else if (part.text) {
        text += part.text;
      }
    }

    return text;
  }

  return "";
}
