import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import { z } from "zod";

const extractSchema = z.object({
  company: z.string().describe("Hiring company name; empty string if not stated"),
  role: z.string().describe("Job title; empty string if not stated"),
});

// Pulls company + job title out of a job description with AI.
export async function extractCompanyRole(jobDescription: string) {
  const google = createGoogleGenerativeAI({ apiKey: process.env.GEMINI_API_KEY || "" });
  const { output } = await generateText({
    model: google("gemini-2.5-flash"),
    output: Output.object({ schema: extractSchema }),
    prompt: `Extract the hiring company and job title from this job description.\n\n${jobDescription.slice(0, 8000)}`,
  });
  return {
    company: output.company.trim().slice(0, 200),
    role: output.role.trim().slice(0, 200),
  };
}
