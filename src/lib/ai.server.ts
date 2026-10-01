import { GoogleGenAI } from "@google/genai";

const MAX_RETRIES = 2;
const RETRY_DELAYS_MS = [1000, 2500];

function getGeminiErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function isRetryableGeminiError(error: unknown) {
  const message = getGeminiErrorMessage(error);

  return (
    message.includes('"code":503') ||
    message.includes('"status":"UNAVAILABLE"') ||
    message.includes("503") ||
    message.includes("UNAVAILABLE")
  );
}

function isGeminiQuotaError(error: unknown) {
  const message = getGeminiErrorMessage(error);

  return (
    message.includes('"code":429') ||
    message.includes('"status":"RESOURCE_EXHAUSTED"') ||
    message.includes("RESOURCE_EXHAUSTED") ||
    message.includes("quota") ||
    message.includes("Quota exceeded")
  );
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

  let lastError: unknown;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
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
    } catch (error) {
      lastError = error;

      // 429 quota ไม่ควร retry
      if (isGeminiQuotaError(error)) {
        throw new Error("GEMINI_QUOTA_EXCEEDED");
      }

      // Retry เฉพาะ 503 / UNAVAILABLE
      if (
        attempt === MAX_RETRIES ||
        !isRetryableGeminiError(error)
      ) {
        throw error;
      }

      await new Promise((resolve) =>
        setTimeout(resolve, RETRY_DELAYS_MS[attempt]),
      );
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Gemini AI request failed");
}
