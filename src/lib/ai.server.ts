import OpenAI from "openai";

export async function runPlantAi(
  message: string,
  image: string,
) {
  const openai = new OpenAI({
    apiKey: process.env["OPENAI_API_KEY"],
  });

  const response = await openai.responses.create({
    model: "gpt-5.6-luna",
    input: [
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text: message,
          },
          {
            type: "input_image",
            image_url: image,
            detail: "auto",
          },
        ],
      },
    ],
  });

  return {
    message: response.output_text,
  };
}
