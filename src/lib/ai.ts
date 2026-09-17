import { createServerFn } from "@tanstack/react-start";
import { runPlantAi } from "./ai.server";

export const testAi = createServerFn({ method: "POST" })
  .validator((data: { message: string; image: string }) => data)
  .handler(async ({ data }) => {
    return runPlantAi(data.message, data.image);
  });
