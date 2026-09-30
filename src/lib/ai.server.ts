import { GoogleGenAI } from "@google/genai";

export async function runPlantAi(
  message: string,
  image: string,
) {
  const apiKey = process.env["GEMINI_API_KEY"];

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const ai = new GoogleGenAI({
    apiKey,
  });

  const imageResponse = await fetch(image);

  if (!imageResponse.ok) {
    throw new Error("Unable to fetch plant image");
  }

  const imageArrayBuffer = await imageResponse.arrayBuffer();
  const base64Image = Buffer.from(imageArrayBuffer).toString("base64");

  const mimeType =
    imageResponse.headers.get("content-type") || "image/jpeg";

  const response = await ai.models.generateContent({
    model: "gemini-3.8-flash",
    contents: [
      {
        inlineData: {
          mimeType,
          data: base64Image,
        },
      },
      {
        text: message,
      },
    ],
  });

  return {
    message: response.text ?? "",
  };
}