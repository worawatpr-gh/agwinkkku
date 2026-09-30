import { GoogleGenAI } from "@google/genai";

const RETRY_DELAYS_MS = [1000, 2000, 4000];

function isRetryableGeminiError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);

  return (
    message.includes('"code":503') ||
    message.includes('"code":429') ||
    message.includes("503 UNAVAILABLE") ||
    message.includes("429 RESOURCE_EXHAUSTED")
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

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

  const request = {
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
  };

  for (let attempt = 0; ; attempt += 1) {
    try {
      const response = await ai.models.generateContent(request);

      return {
        message: response.text ?? "",
      };
    } catch (error) {
      const canRetry =
        attempt < RETRY_DELAYS_MS.length &&
        isRetryableGeminiError(error);

      if (!canRetry) {
        throw error;
      }

      const delay = RETRY_DELAYS_MS[attempt];

      if (delay === undefined) {
        throw error;
      }

      await sleep(delay);
    }
  }
}
