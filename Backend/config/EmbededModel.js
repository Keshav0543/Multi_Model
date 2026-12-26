import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GOOGLE_API_KEY,
});


async function createEmbedding(text) {
  try {
    const response = await ai.models.embedContent({
      model: "gemini-embedding-001",
      contents: text,
    });

    const vectors = response.embeddings.map(e => e.values);
    const size = Array.isArray(text) ? text.length : 1;
    if (vectors.length !== size || vectors.some(v => !v?.length)) {
      throw new Error("Unexpected embedding response");
    }
    return Array.isArray(text) ? vectors : vectors[0];
  } catch (err) {
    console.log(err.message);
    throw err;
  }
}

export default createEmbedding;
