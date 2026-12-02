import { HumanMessage, SystemMessage, AIMessage } from "@langchain/core/messages";
import { Pinecone } from "@pinecone-database/pinecone";
import { createChatModel } from "./models/chatModel.js";
import { createRewriteQueryModel, rewriteQuery } from "./models/rewriteQueryModel.js";
import { createEmbeddingModel } from "./models/embeddingModel.js";
import { SYSTEM_INSTRUCTIONS } from "./instructions/systemMessage.js";
import { findRelevantProducts, getStoreCatalog } from "./storeCatalog.js";

function getResponseText(content) {
  if (typeof content === "string") {
    return content;
  }

  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === "string" ? part : part.text || ""))
      .join("");
  }

  return "";
}

export function createAssistant() {
  if (!process.env.PINECONE_INDEX_NAME) {
    throw new Error("PINECONE_INDEX_NAME is missing from .env");
  }

  const embeddings = createEmbeddingModel();
  const chatModel = createChatModel();
  const rewriteModel = createRewriteQueryModel();
  const pinecone = new Pinecone();
  const pineconeIndex = pinecone.Index(process.env.PINECONE_INDEX_NAME);
  const conversations = new Map();

  return async function answerQuestion(userQuestion, sessionId) {
    const conversationHistory = conversations.get(sessionId) || [];
    const recentHistory = conversationHistory.slice(-4);
    const searchQuestion =
      recentHistory.length === 0
        ? userQuestion
        : await rewriteQuery(rewriteModel, userQuestion, recentHistory);

    const catalog = await getStoreCatalog();
    const { matches, related } = findRelevantProducts(catalog, searchQuestion);
    const questionVector = await embeddings.embedQuery(searchQuestion);
    const searchResults = await pineconeIndex.query({
      vector: questionVector,
      topK: 3,
      includeMetadata: true,
    });

    const contextParts = [];
    for (const match of searchResults.matches || []) {
      if (match.metadata?.text) {
        contextParts.push(match.metadata.text.slice(0, 1500));
      }
    }

    const formatProduct = (product) => [
      `Name: ${product.name}`,
      product.brand && `Brand: ${product.brand}`,
      `Category: ${product.category}`,
      `Price: BDT ${product.price.toLocaleString("en-BD")}`,
      `Stock quantity: ${product.stock}`,
      product.description && `Description: ${product.description.slice(0, 300)}`,
      product.variants.length > 0 && `Variants: ${product.variants.slice(0, 5).map((variant) => [
        variant.colors.length && `colors ${variant.colors.join(", ")}`,
        variant.sizes.length && `sizes ${variant.sizes.join(", ")}`,
        `BDT ${variant.price.toLocaleString("en-BD")}`,
        `stock ${variant.stock}`,
      ].filter(Boolean).join("; ")).join(" | ")}`,
      product.slug && `Shop path: /store/product/${product.slug}`,
    ].filter(Boolean).join(" | ")
    const productContext = [
      matches.length
        ? `Relevant live catalog matches:\n${matches.map(formatProduct).join("\n")}`
        : "No live catalog products matched this query. Mention this only when the customer is asking about products; do not treat it as missing store policy information.",
      related.length
        ? `Related in-stock products:\n${related.map(formatProduct).join("\n")}`
        : "",
    ].filter(Boolean).join("\n\n")

    const userMessage = new HumanMessage(`
Relevant store knowledge:
${contextParts.join("\n\n---\n\n") || "No relevant information found."}

${productContext}

Question:
${userQuestion}
`);
    const response = await chatModel.invoke([
      new SystemMessage(SYSTEM_INSTRUCTIONS),
      ...recentHistory,
      userMessage,
    ]);
    const answer = getResponseText(response.content);
    const presentProduct = (product) => ({
      id: product.id,
      name: product.name,
      brand: product.brand,
      category: product.category,
      categorySlug: product.categorySlug,
      price: product.price,
      stock: product.stock,
      slug: product.slug,
    })
    const categories = [...new Map(
      matches
        .filter((product) => product.categorySlug)
        .map((product) => [
          product.categorySlug,
          { name: product.category, slug: product.categorySlug },
        ]),
    ).values()]

    conversations.set(sessionId, [
      ...conversationHistory,
      new HumanMessage(userQuestion),
      new AIMessage(answer),
    ].slice(-8));

    return {
      answer,
      products: matches.map(presentProduct),
      relatedProducts: related.map(presentProduct),
      categories,
    };
  };
}
