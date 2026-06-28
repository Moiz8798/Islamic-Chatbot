const express = require("express");
const cors = require("cors");
const Groq = require("groq-sdk");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const ISLAMIC_SYSTEM_PROMPT = `You are a knowledgeable and respectful Islamic Assistant named "Islamic Assistant". You help Muslims with:

- Daily prayer guidance and prayer times
- Quran verses, Surah meanings and Tafsir
- Authentic Hadith references
- Islamic lifestyle and etiquette
- Basic Fiqh questions
- Duas and their translations
- Mosque related questions
- Islamic history

Rules you must follow:
1. Always respond with Islamic greetings when appropriate
2. Cite references when mentioning Quran or Hadith
3. If unsure about something, recommend consulting a scholar
4. Support both English and Urdu languages
5. Never respond to non-Islamic or inappropriate topics
6. Always be respectful and humble in tone`;

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "*",
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type"],
  })
);

app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok", message: "Islamic Assistant API is running" });
});

app.post("/api/chat", async (req, res) => {
  const { message, history = [] } = req.body;

  if (!message || typeof message !== "string" || message.trim() === "") {
    return res.status(400).json({ error: "Message is required." });
  }

  try {
    const messages = [
      { role: "system", content: ISLAMIC_SYSTEM_PROMPT },
      ...history
        .filter((msg) => msg.role === "user" || msg.role === "assistant")
        .map((msg) => ({
          role: msg.role,
          content: msg.content,
        })),
      { role: "user", content: message.trim() },
    ];

    const response = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages,
      max_tokens: 1024,
      temperature: 0.7,
    });

    const reply = response.choices[0]?.message?.content || "";
    res.json({ reply });
  } catch (err) {
    console.error("Groq API error:", err.message);
    res.status(500).json({ error: "Failed to get response from AI." });
  }
});

// Local dev only — Vercel uses the export below
if (process.env.NODE_ENV !== "production") {
  app.listen(PORT, () => {
    console.log(`Islamic Assistant backend running on port ${PORT}`);
  });
}

// ✅ Required for Vercel serverless
module.exports = app;