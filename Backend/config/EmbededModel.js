import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GOOGLE_API_KEY,
});

const embedding = [];
async function createEmbedding(text) {
  try {
    const response = await ai.models.embedContent({
      model: "gemini-embedding-001",
      contents: text,
    });

    embedding.push(...response.embeddings.map((e) => e.values));
    return embedding;
  } catch (err) {
    console.log(err.message);
    throw err;
  }
}

export default createEmbedding;
