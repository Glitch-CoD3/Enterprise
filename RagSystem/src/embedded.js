import "./loadEnv.js";

import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { Pinecone } from "@pinecone-database/pinecone";
import { PineconeStore } from "@langchain/pinecone";
import { fileURLToPath } from "node:url";
import { createEmbeddingModel } from "../models/embeddingModel.js";

const embeddings = createEmbeddingModel();
const pinecone = new Pinecone();

// Loads the PDF, splits it into chunks, and saves the chunks in Pinecone.
async function indexDocument() {
  console.log("Loading PDF...");

  if (!process.env.PINECONE_INDEX_NAME) {
    throw new Error("PINECONE_INDEX_NAME is missing from .env");
  }

  const indexList = await pinecone.listIndexes();
  let indexExists = false;

  for (const index of indexList.indexes || []) {
    if (index.name === process.env.PINECONE_INDEX_NAME) {
      indexExists = true;
      break;
    }
  }

  if (!indexExists) {
    await pinecone.createIndex({
      name: process.env.PINECONE_INDEX_NAME,
      dimension: 3072,
      metric: "cosine",
      spec: { serverless: { cloud: "aws", region: "us-east-1" } },
      waitUntilReady: true,
    });
  }

  const loader = new PDFLoader(fileURLToPath(new URL("../data.pdf", import.meta.url)));
  const docs = await loader.load();

  const textSplitter = new RecursiveCharacterTextSplitter({
    chunkSize: 500,
    chunkOverlap: 100,
  });
  const chunks = await textSplitter.splitDocuments(docs);
  console.log(`Generated ${chunks.length} chunks`);

  await PineconeStore.fromDocuments(chunks, embeddings, {
    pineconeIndex: pinecone.Index(process.env.PINECONE_INDEX_NAME),
    maxConcurrency: 5,
  });

  console.log("PDF successfully indexed!");
}

await indexDocument();
