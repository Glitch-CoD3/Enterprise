import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";

// Creates the Google embedding model used for questions and documents.
export function createEmbeddingModel() {
  if (!process.env.GOOGLE_GENAI_API_KEY) {
    throw new Error("GOOGLE_GENAI_API_KEY is missing from .env");
  }
  if (!process.env.EMBEDDING_MODEL) {
    throw new Error("EMBEDDING_MODEL is missing from .env");
  }

  return new GoogleGenerativeAIEmbeddings({
    apiKey: process.env.GOOGLE_GENAI_API_KEY,
    model: process.env.EMBEDDING_MODEL,
  });
}
