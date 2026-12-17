import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAppSettings, updateAppSettings } from "@/lib/store";
import { parseBody, serverError } from "@/app/api/profiles/_lib";

/* --------- Route Config & Validation Schema --------- */

export const dynamic = "force-dynamic";

const settingsSchema = z.object({
  aiAgent: z.enum(["claude", "gemini", "agy", "shell"]),
});

/* --------- Get App Settings --------- */

export async function GET() {
  try {
    const settings = await getAppSettings();
    return NextResponse.json({ success: true, settings });
  } catch (error: unknown) {
    return serverError("Fetch Settings Error:", error);
  }
}

/* --------- Update App Settings --------- */

export async function PUT(req: NextRequest) {
  try {
    const parsed = await parseBody(req, settingsSchema);
    if ("error" in parsed) return parsed.error;

    const settings = await updateAppSettings(parsed.data);
    return NextResponse.json({ success: true, settings });
  } catch (error: unknown) {
    return serverError("Update Settings Error:", error);
  }
}

export { PUT as PATCH };
