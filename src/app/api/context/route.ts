import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getActiveContext, setActiveContext } from "@/lib/store";
import { parseBody, serverError } from "@/app/api/profiles/_lib";

/* --------- Route Config & Validation Schema --------- */

export const dynamic = "force-dynamic";

const contextSchema = z.object({
  route: z.string().trim().min(1).max(500),
  profileId: z.string().max(120).nullable().optional(),
  profileName: z.string().max(200).nullable().optional(),
  jobId: z.string().max(120).nullable().optional(),
  jobRole: z.string().max(200).nullable().optional(),
  jobCompany: z.string().max(200).nullable().optional(),
});

/* --------- Get Active UI Context --------- */

export async function GET() {
  try {
    const context = await getActiveContext();
    return NextResponse.json({ success: true, context });
  } catch (error: unknown) {
    return serverError("Fetch Active Context Error:", error);
  }
}

/* --------- Update Active UI Context --------- */

export async function POST(req: NextRequest) {
  try {
    const parsed = await parseBody(req, contextSchema);
    if ("error" in parsed) return parsed.error;

    const context = await setActiveContext(parsed.data);
    return NextResponse.json({ success: true, context });
  } catch (error: unknown) {
    return serverError("Update Active Context Error:", error);
  }
}
