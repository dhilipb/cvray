import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createRateLimiter } from "@/lib/rateLimit";
import { getJob, getProfile } from "@/lib/store";
import type { CVData, Profile, StoredProfile } from "@/lib/types";

/* --------- Shared Helpers for /api/profiles Routes --------- */

export const jsonError = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

// Logs the real error server-side; never leaks internals to the client.
export function serverError(label: string, error: unknown) {
  console.error(label, error);
  return jsonError("Internal server error", 500);
}

export async function parseBody<T extends z.ZodType>(
  req: NextRequest,
  schema: T,
): Promise<{ data: z.infer<T> } | { error: NextResponse }> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { error: jsonError("Invalid JSON body", 400) };
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    const messages: string[] = [];
    for (let i = 0; i < result.error.issues.length; i += 1) {
      const issue = result.error.issues[i];
      messages.push(`${issue.path.join(".") || "body"}: ${issue.message}`);
    }
    return { error: jsonError(messages.join("; "), 400) };
  }
  return { data: result.data };
}

/* --------- Store Lookups & Serialization --------- */

export const findProfile = (profileId: string) => getProfile(profileId);

export const findJob = (profileId: string, jobId: string) => getJob(jobId, profileId);

export function toPublicProfile(profile: StoredProfile): Profile {
  return {
    id: profile.id,
    name: profile.name,
    description: profile.description,
    email: profile.email,
    parsedProfileJson: profile.parsedProfileJson,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  };
}

export function createStarterCv(name: string, summary = ""): CVData {
  return {
    name: name.trim() || "New Profile",
    title: "",
    email: "",
    phone: "",
    summary,
    skills: [],
    experience: [],
    education: [],
    certifications: [],
  };
}

/* --------- Rate Limiting --------- */

export const isAiRateLimited = createRateLimiter(20, 60 * 60 * 1000);

export * from "./_schemas";
