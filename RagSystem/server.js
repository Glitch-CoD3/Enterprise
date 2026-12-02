import "./src/loadEnv.js";
import { randomUUID } from "node:crypto";
import express from "express";
import { createAssistant } from "./src/assistant.js";

const app = express();
const port = Number(process.env.PORT) || 3001;
const answerQuestion = createAssistant();

app.use(express.json({ limit: "16kb" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.post("/assistent", async (req, res, next) => {
  const { message, sessionId } = req.body || {};
  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ error: "A non-empty message is required." });
  }
  if (message.length > 4000) {
    return res.status(400).json({ error: "Message must be 4000 characters or fewer." });
  }
  if (sessionId !== undefined && (typeof sessionId !== "string" || sessionId.length > 128)) {
    return res.status(400).json({ error: "sessionId must be a string of 128 characters or fewer." });
  }

  const activeSessionId = sessionId || randomUUID();
  try {
    const result = await answerQuestion(message.trim(), activeSessionId);
    return res.json({
      user: message.trim(),
      assistant: result.answer,
      sessionId: activeSessionId,
      products: result.products,
      relatedProducts: result.relatedProducts,
      categories: result.categories,
    });
  } catch (error) {
    return next(error);
  }
});

app.use((error, _req, res, _next) => {
  console.error("Assistant API error:", error);
  res.status(500).json({ error: "Unable to generate a response. Check the server configuration and try again." });
});

app.listen(port, () => {
  console.log(`Assistant API listening on http://localhost:${port}`);
});
