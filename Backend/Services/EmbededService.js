import createEmbedding from "../config/EmbededModel.js";
import chunkschema from "../models/chunk.js";
import pLimit from "p-limit";

const batch_size = 50;
const limit = pLimit(4);

async function generateEmbedding(chunks, sessionId, documentId, userId) {
  try {
    const batch = [];
    for (let i = 0; i < chunks.length; i += batch_size) {
      batch.push(chunks.slice(i, i + batch_size));
    }

    const result = await Promise.all(
      batch.map((data, index) => {
        return limit(async () => {
          const result = await createEmbedding(data); //return embeddings
          return result.map((data, idx) => ({
            userId,
            sessionId,
            documentId,
            chunkIndex: batch_size * index + idx,
            text: chunks[batch_size * index + idx],
            embedding: data,
          }));
        });
      }),
    );

    const docs = result.flat();
    await chunkschema.insertMany(docs, { ordered: true });
    return { inserted: docs.length };
  } catch (err) {
    console.log(err.message);
    throw err;
  }
};

export default generateEmbedding;
