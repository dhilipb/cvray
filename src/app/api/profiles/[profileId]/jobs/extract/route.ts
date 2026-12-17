import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { clientIp } from "@/lib/rateLimit";
import { findProfile, isAiRateLimited, jsonError, parseBody, serverError } from "../../../_lib";
import { extractCompanyRole } from "../../../_extract";

/* --------- Validation Schema --------- */

const bodySchema = z.object({ jobDescription: z.string().trim().min(1).max(50_000) });

/* --------- Extract Company & Role --------- */

// Pulls company + job title out of a pasted job description so the form can prefill.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ profileId: string }> },
) {
  try {
    const { profileId } = await params;
    if (!(await findProfile(profileId))) return jsonError("Profile not found", 404);

    const parsed = await parseBody(req, bodySchema);
    if ("error" in parsed) return parsed.error;

    if (!process.env.GEMINI_API_KEY?.trim()) {
      return NextResponse.json({ success: true, company: "", role: "" });
    }

    if (isAiRateLimited(clientIp(req.headers))) {
      return jsonError("Too many AI requests, try again later", 429);
    }

    return NextResponse.json({
      success: true,
      ...(await extractCompanyRole(parsed.data.jobDescription)),
    });
  } catch (error: unknown) {
    return serverError("Extract Job Error:", error);
  }
}
