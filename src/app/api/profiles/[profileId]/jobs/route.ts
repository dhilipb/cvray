import { NextRequest, NextResponse } from "next/server";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText } from "ai";
import { clientIp } from "@/lib/rateLimit";
import { createJob, listJobs } from "@/lib/store";
import type { StoredJob } from "@/lib/types";
import {
  findProfile,
  isAiRateLimited,
  jobCreateSchema,
  jsonError,
  parseBody,
  serverError,
} from "../../_lib";
import { extractCompanyRole } from "../../_extract";

/* --------- Helpers --------- */

type Params = { params: Promise<{ profileId: string }> };

function urlHost(url?: string | null): string | null {
  try {
    return url ? new URL(url).hostname.replace(/^www\./, "") : null;
  } catch {
    return null;
  }
}

function stripTailoredCv(job: StoredJob): Omit<StoredJob, "tweakedCvJson"> {
  const { tweakedCvJson: _omitted, ...summary } = job;
  return summary;
}

async function generateCoverLetter(
  apiKey: string,
  jobDescription: string,
  promptCv: Record<string, unknown>,
): Promise<string> {
  const google = createGoogleGenerativeAI({ apiKey });
  const prompt = `You are an expert career coach and cover letter writer.
Based on the following Job Description and the User's CV, generate a highly tailored, professional cover letter.
The cover letter should be comprehensive, highlighting the user's most relevant experiences and skills that align with the job requirements.

Important formatting rules:
- Do NOT include the header (name, contact info, date) as that is already rendered by the PDF template.
- Start directly with a professional greeting like "Dear Hiring Team," or "Dear Hiring Manager,".
- End with a professional sign-off and the user's name.
- Bold key terms, skills, and metrics in the cover letter (e.g., **9 years of experience**, **product delivery**, **Selenium automation**) to make them stand out, just like in modern cover letters. Use markdown **bolding** for this.
- Keep it to 4-5 well-crafted paragraphs.
- Ensure the tone is confident, professional, and directly addresses the needs mentioned in the job description.

Job Description:
${jobDescription}

User CV:
${JSON.stringify(promptCv)}`;

  const { text } = await generateText({
    model: google("gemini-2.5-flash"),
    prompt,
  });
  return text;
}

/* --------- List Jobs for Profile --------- */

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { profileId } = await params;
    const profile = await findProfile(profileId);
    if (!profile) return jsonError("Profile not found", 404);

    const rawJobs = await listJobs(profileId);
    const jobs: Omit<StoredJob, "tweakedCvJson">[] = [];
    for (let i = 0; i < rawJobs.length; i += 1) {
      jobs.push(stripTailoredCv(rawJobs[i]));
    }

    return NextResponse.json({
      success: true,
      jobs,
      profileName: profile.name,
    });
  } catch (error: unknown) {
    return serverError("Fetch Jobs Error:", error);
  }
}

/* --------- Create Job Application --------- */

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { profileId } = await params;
    const profile = await findProfile(profileId);
    if (!profile) return jsonError("Profile not found", 404);

    const parsed = await parseBody(req, jobCreateSchema);
    if ("error" in parsed) return parsed.error;
    const { jobDescription, url, status, notes } = parsed.data;
    let company = parsed.data.company ?? "";
    let role = parsed.data.role ?? "";

    const geminiKey = process.env.GEMINI_API_KEY?.trim() || "";
    const rateKey = clientIp(req.headers);

    if ((!company || !role) && jobDescription?.trim() && geminiKey && !isAiRateLimited(rateKey)) {
      try {
        const found = await extractCompanyRole(jobDescription);
        company ||= found.company;
        role ||= found.role;
      } catch (e) {
        console.error("Extract Company/Role Error:", e);
      }
    }
    if (!company) company = urlHost(url) ?? "Unknown company";
    if (!role) role = "Untitled role";

    // Always clone the Base CV so every job position starts with its own independent copy.
    let tweakedCvJson: string | null = profile.parsedProfileJson || null;

    const shouldGenerateCoverLetter =
      Boolean(geminiKey) && Boolean(jobDescription?.trim()) && Boolean(profile.parsedProfileJson);

    if (shouldGenerateCoverLetter) {
      if (isAiRateLimited(rateKey)) {
        return jsonError("Too many AI requests, try again later", 429);
      }
      try {
        const cvData = JSON.parse(profile.parsedProfileJson) as Record<string, unknown>;
        const { fullText: _fullText, ...promptCv } = cvData;
        cvData.coverLetter = await generateCoverLetter(geminiKey, jobDescription!.trim(), promptCv);
        tweakedCvJson = JSON.stringify(cvData);
      } catch (aiError) {
        console.error("AI Cover Letter Generation Error:", aiError);
      }
    }

    const job = await createJob({
      userProfileId: profileId,
      company,
      role,
      jobDescription,
      url,
      status,
      notes,
      tweakedCvJson,
    });

    return NextResponse.json({ success: true, job });
  } catch (error: unknown) {
    return serverError("Create Job Error:", error);
  }
}
