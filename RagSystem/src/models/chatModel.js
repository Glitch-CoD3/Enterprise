import { ChatGroq } from "@langchain/groq";

// Creates the Groq model used to answer user questions.
export function createChatModel() {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is missing from .env");
  }
  if (!process.env.LLM_MODEL_NAME) {
    throw new Error("LLM_MODEL_NAME is missing from .env");
  }

  return new ChatGroq({
    apiKey: process.env.GROQ_API_KEY,
    model: process.env.LLM_MODEL_NAME,
    temperature: 0.2,
    maxTokens: 350,
  });
}
