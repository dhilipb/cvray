import { NextRequest, NextResponse } from "next/server";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import { z } from "zod";
import {
  findOwnedProfile,
  getUserId,
  isAiRateLimited,
  jsonError,
  parseBody,
  serverError,
  unauthorized,
} from "../../../_lib";

const bodySchema = z.object({ jobDescription: z.string().trim().min(1).max(50_000) });
const extractSchema = z.object({
  company: z.string().describe("Hiring company name; empty string if not stated"),
  role: z.string().describe("Job title; empty string if not stated"),
});

// Pulls company + job title out of a pasted job description so the form can prefill.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ profileId: string }> },
) {
  try {
    const { profileId } = await params;
    const userId = await getUserId();
    if (!userId) return unauthorized();
    if (!(await findOwnedProfile(userId, profileId))) return jsonError("Profile not found", 404);

    const parsed = await parseBody(req, bodySchema);
    if ("error" in parsed) return parsed.error;
    if (isAiRateLimited(userId)) return jsonError("Too many AI requests, try again later", 429);

    const google = createGoogleGenerativeAI({ apiKey: process.env.GEMINI_API_KEY || "" });
    const { output: object } = await generateText({
      model: google("gemini-2.5-flash"),
      output: Output.object({ schema: extractSchema }),
      prompt: `Extract the hiring company and job title from this job description.\n\n${parsed.data.jobDescription.slice(0, 8000)}`,
    });
    return NextResponse.json({
      success: true,
      company: object.company.trim().slice(0, 200),
      role: object.role.trim().slice(0, 200),
    });
  } catch (error: unknown) {
    return serverError("Extract Job Error:", error);
  }
}
