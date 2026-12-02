
import "dotenv/config";
import { ChatGroq } from "@langchain/groq";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import readlineSync from "readline-sync";

const model = new ChatGroq({
  apiKey: process.env.GROQ_API_KEY,
  model: "openai/gpt-oss-120b",
  temperature: 0.7,
  maxTokens: 1024,
});

const messages = [
  new SystemMessage("You are a helpful AI assistant. Answer clearly in max 2 lines."),
];

while (true) {
  const question = readlineSync.question("You: ");

  if (question.toLowerCase() === "exit") break;
  if (!question.trim()) continue;

  try {
    messages.push(new HumanMessage(question));

    const response = await model.invoke(messages);

    console.log("AI:", response.content, "\n");

    messages.push(response);
  } catch (error) {
    console.error("Error:", error.message);
    messages.pop(); // Remove failed user message
  }
}