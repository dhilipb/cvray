import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText } from "ai";
import {
  findOwnedProfile,
  getUserId,
  isAiRateLimited,
  jobCreateSchema,
  jsonError,
  parseBody,
  serverError,
  unauthorized,
} from "../../_lib";
import { extractCompanyRole } from "../../_extract";

function urlHost(url?: string | null) {
  try {
    return url ? new URL(url).hostname.replace(/^www\./, "") : null;
  } catch {
    return null;
  }
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ profileId: string }> },
) {
  try {
    const { profileId } = await params;
    const userId = await getUserId();
    if (!userId) return unauthorized();

    // Verify ownership of the profile
    const profile = await prisma.userProfile.findFirst({
      where: {
        id: profileId,
        userId: userId,
      },
      // Only the name is needed; don't drag the CV text/JSON out of the DB
      select: {
        name: true,
        JobApplications: {
          // Tailored CV JSON can be large and the list UI never reads it
          omit: { tweakedCvJson: true },
          orderBy: {
            appliedAt: "desc",
          },
        },
      },
    });

    if (!profile) {
      return jsonError("Profile not found", 404);
    }

    return NextResponse.json({
      success: true,
      jobs: profile.JobApplications,
      profileName: profile.name,
    });
  } catch (error: unknown) {
    return serverError("Fetch Jobs Error:", error);
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ profileId: string }> },
) {
  try {
    const { profileId } = await params;
    const userId = await getUserId();
    if (!userId) return unauthorized();

    // Verify ownership
    const profile = await findOwnedProfile(userId, profileId);

    if (!profile) {
      return jsonError("Profile not found", 404);
    }

    const parsed = await parseBody(req, jobCreateSchema);
    if ("error" in parsed) return parsed.error;
    const { jobDescription, url, status, notes } = parsed.data;
    let company = parsed.data.company ?? "";
    let role = parsed.data.role ?? "";

    if ((!company || !role) && jobDescription?.trim() && !isAiRateLimited(userId)) {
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

    let tweakedCvJson = undefined;

    const useAi = !!jobDescription && !!profile.parsedProfileJson;
    if (useAi && isAiRateLimited(userId)) {
      return jsonError("Too many AI requests, try again later", 429);
    }

    if (useAi && profile.parsedProfileJson) {
      try {
        const cvData = JSON.parse(profile.parsedProfileJson);
        // fullText duplicates the structured fields; keep it out of the prompt
        const { fullText: _fullText, ...promptCv } = cvData;
        const google = createGoogleGenerativeAI({
          apiKey: process.env.GEMINI_API_KEY || "",
        });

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

        const { text: coverLetter } = await generateText({
          model: google("gemini-2.5-flash"),
          prompt,
        });

        cvData.coverLetter = coverLetter;
        tweakedCvJson = JSON.stringify(cvData);
      } catch (aiError) {
        console.error("AI Cover Letter Generation Error:", aiError);
      }
    }

    const job = await prisma.jobApplication.create({
      data: {
        company,
        role,
        jobDescription,
        url,
        status,
        notes,
        userProfileId: profileId,
        tweakedCvJson,
      },
    });

    return NextResponse.json({ success: true, job });
  } catch (error: unknown) {
    return serverError("Create Job Error:", error);
  }
}
