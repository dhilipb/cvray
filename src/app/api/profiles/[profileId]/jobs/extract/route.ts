import { NextRequest, NextResponse } from "next/server";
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
import { extractCompanyRole } from "../../../_extract";

const bodySchema = z.object({ jobDescription: z.string().trim().min(1).max(50_000) });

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

    return NextResponse.json({
      success: true,
      ...(await extractCompanyRole(parsed.data.jobDescription)),
    });
  } catch (error: unknown) {
    return serverError("Extract Job Error:", error);
  }
}
