/* --------- Profile, Job & Workspace Types --------- */

export interface StoredProfile {
  id: string;
  name: string;
  description: string | null;
  email: string | null;
  originalCvText: string;
  parsedProfileJson: string;
  createdAt: string;
  updatedAt: string;
}

export interface Profile {
  id: string;
  name: string;
  description: string | null;
  email?: string | null;
  parsedProfileJson: string;
  updatedAt: string;
  createdAt: string;
  _count?: {
    JobApplications: number;
  };
}

export interface StoredJob {
  id: string;
  userProfileId: string;
  company: string;
  role: string;
  status: string;
  appliedAt: string;
  updatedAt: string;
  url: string | null;
  jobDescription: string | null;
  tweakedCvJson: string | null;
  notes: string | null;
}

export interface JobWithProfileSummary extends StoredJob {
  profileName: string;
}

export interface ActiveContext {
  route: string;
  profileId?: string | null;
  profileName?: string | null;
  jobId?: string | null;
  jobRole?: string | null;
  jobCompany?: string | null;
  updatedAt: string;
}

export type TerminalAgentId = "claude" | "gemini" | "agy" | "shell";

export interface TerminalAgentInfo {
  id: TerminalAgentId;
  label: string;
  command: string;
  available: boolean;
  path: string | null;
  accent: string;
}

export interface AppSettings {
  aiAgent: TerminalAgentId;
  updatedAt: string;
}
