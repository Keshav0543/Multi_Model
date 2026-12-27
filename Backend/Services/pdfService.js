import { PDFParse } from "pdf-parse";
import { GoogleGenAI } from "@google/genai";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import fs from "node:fs/promises";

const ai = new GoogleGenAI({
  apiKey: process.env.GOOGLE_API_KEY,
});

const MIN_TEXT_CHARS = 50;

const analyzePdf = async (Pathfile) => {
  let imgcount = 0;
  let text = "";

  const buffer = await fs.readFile(Pathfile);

  const loadingContent = pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
  });
  const pdf = await loadingContent.promise;

  const imageOps = [
    pdfjsLib.OPS.paintImageXObject,
    pdfjsLib.OPS.paintInlineImageXObject,
    pdfjsLib.OPS.paintImageMaskXObject,
  ];

  try {
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);

      // Extract text
      const textContent = await page.getTextContent();

      text += textContent.items.map((data) => data.str).join(" ") + "\n";

      // Check for images
      const operatorList = await page.getOperatorList();

      for (let j = 0; j < operatorList.fnArray.length; j++) {
        if (imageOps.includes(operatorList.fnArray[j])) {
          imgcount++;
        }
      }

      page.cleanup();
    }
  } finally {
    await loadingContent.destroy();
  }

  if (imgcount > 0) {
    const buffer = await fs.readFile(Pathfile);
    return await ocrPdf(buffer, Pathfile);
  }

  return text.trim();
};

const ocrPdf = async (data, filename) => {
  const response = await ai.models.generateContent({
    model: "gemini-3.6-flash",
    contents: [
      {
        role: "user",
        parts: [
          {
            inlineData: {
              mimeType: "application/pdf",
              data: data.toString("base64"),
            },
          },
          {
            text: `This PDF is a scanned document. Transcribe all of its text exactly as written, page by page, preserving names, dates, numbers and table contents. Do not summarize or add information.`,
          },
        ],
      },
    ],
  });

  const text = response.text || "";
  console.log(`OCR extracted ${text.length} chars from ${filename}`);
  return text;
};

const readFile = async (filePath, filename) => {
  const data = fs.readFileSync(filePath);
  const parser = new PDFParse({
    data: data,
  });

  let text;
  try {
    const result = await parser.getText();
    // pdf-parse inserts "-- N of M --" page markers even when a page has no text layer
    text = result.text.replace(/--\s*\d+\s+of\s+\d+\s*--/g, "").trim();
    console.log(`Extracted ${text.length} chars from ${filename}`);
  } finally {
    await parser.destroy();
  }

  if (text.length >= MIN_TEXT_CHARS) return text;

  console.log(`${filename} has no text layer, falling back to OCR`);
  return ocrPdf(data, filename);
};

export default analyzePdf;
