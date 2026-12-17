import { createGoogleGenerativeAI } from "@ai-sdk/google";
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  safeValidateUIMessages,
  stepCountIs,
  streamText,
  type UIMessage,
} from "ai";
import { z } from "zod";
import { parseCv } from "@/lib/cv/mutations";
import { getJobWithProfile, getProfile, updateJob, updateProfile } from "@/lib/store";
import type { CVData } from "@/lib/types";
import { buildChatSystemPrompt } from "./_prompt";
import { getChatTools } from "./tools";

/* --------- Constants & Schema --------- */

const MAX_BODY_BYTES = 200_000;
const MAX_MESSAGES = 20;
const MAX_JD_CHARS = 15_000;

const bodySchema = z.object({
  // Without jobId the assistant edits the profile's base CV directly
  jobId: z.string().min(1).max(120).optional(),
  profileId: z.string().min(1).max(120).optional(),
  messages: z.array(z.unknown()).min(1).max(200),
  model: z.string().optional(),
});

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/* --------- Chat Streaming Endpoint --------- */

export async function POST(req: Request) {
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY_BYTES) {
      return json({ error: "Conversation too long. Please start a new chat." }, 413);
    }

    let parsedBody: unknown;
    try {
      parsedBody = JSON.parse(raw);
    } catch {
      return json({ error: "Invalid JSON" }, 400);
    }

    const body = bodySchema.safeParse(parsedBody);
    if (!body.success) {
      return json({ error: "Invalid request" }, 400);
    }

    const { jobId, profileId } = body.data;
    if (!jobId && !profileId) {
      return json({ error: "Invalid request" }, 400);
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return json({ error: "GEMINI_API_KEY is not configured on the server." }, 400);
    }
    const model = createGoogleGenerativeAI({ apiKey })("gemini-2.5-flash");

    const job = jobId ? await getJobWithProfile(jobId, profileId) : null;
    const profile = !jobId && profileId ? await getProfile(profileId) : null;
    if (!job && !profile) {
      return json({ error: "Job application not found" }, 404);
    }

    const initialCv = job
      ? (parseCv(job.tweakedCvJson) ?? parseCv(job.userProfile.parsedProfileJson))
      : parseCv(profile!.parsedProfileJson);
    if (!initialCv) {
      return json({ error: "This job has no valid CV data yet." }, 422);
    }

    const jobDescription = (job?.jobDescription || "").slice(0, MAX_JD_CHARS);

    let activeCvData: CVData = initialCv;
    let saveChain: Promise<unknown> = Promise.resolve();
    const getCurrentCv = () => activeCvData;
    const saveCv = async (updated: CVData) => {
      const valid = parseCv(updated);
      if (!valid) {
        throw new Error("The change produced an invalid or oversized CV and was not saved.");
      }
      activeCvData = valid;
      // Tool calls in one step run in parallel; serialize writes so the latest state wins.
      saveChain = saveChain.then(
        (): Promise<unknown> =>
          job
            ? updateJob(job.id, { tweakedCvJson: JSON.stringify(activeCvData) }, job.userProfileId)
            : updateProfile(profile!.id, { parsedProfileJson: JSON.stringify(activeCvData) }),
      );
      await saveChain;
      return valid;
    };

    const tools = getChatTools(getCurrentCv, saveCv);
    const validated = await safeValidateUIMessages<UIMessage>({ messages: body.data.messages });
    if (!validated.success) {
      return json({ error: "Invalid messages" }, 400);
    }

    let recent = validated.data.slice(-MAX_MESSAGES);
    while (recent.length > 0 && recent[0].role !== "user") {
      recent = recent.slice(1);
    }
    if (recent.length === 0) {
      return json({ error: "Invalid request" }, 400);
    }

    const result = streamText({
      model,
      messages: await convertToModelMessages(recent, { tools, ignoreIncompleteToolCalls: true }),
      stopWhen: stepCountIs(5),
      system: buildChatSystemPrompt(jobDescription, initialCv),
      tools,
    });

    return createUIMessageStreamResponse({
      stream: result.toUIMessageStream({
        onError: (error) => {
          console.error("Chat stream error:", error);
          const msg = error instanceof Error ? error.message : "";
          if (/api key|API_KEY|permission|unauthor/i.test(msg)) {
            return "The AI provider rejected GEMINI_API_KEY. Check your server configuration.";
          }
          return "The assistant hit an error. Please try again.";
        },
      }),
    });
  } catch (error: unknown) {
    console.error("Chat API Error:", error);
    return json({ error: "Internal server error" }, 500);
  }
}
