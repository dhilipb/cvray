import type { CVData } from "@/lib/types";
import { createProfile } from "./profiles";
import { createJob } from "./jobs";

/* --------- Sample Seed Data --------- */

const SAMPLE_CV: CVData = {
  name: "Alex Morgan",
  title: "Senior Full-Stack Engineer",
  email: "alex.morgan@example.com",
  phone: "+44 7700 900123",
  location: "London, UK",
  linkedin: "linkedin.com/in/alexmorgan",
  summary:
    "Senior **Full-Stack Engineer** with **8+ years** building high-throughput TypeScript web applications, resilient APIs, and developer platforms. Focused on **latency reduction**, **design-system clarity**, and **pragmatic delivery** across fintech and SaaS teams.",
  skills: [
    { name: "Languages", items: "TypeScript, JavaScript, Python, SQL, Go" },
    { name: "Frontend", items: "React, Next.js, Material UI, Accessibility, WebSockets" },
    { name: "Backend & Data", items: "Node.js, PostgreSQL, Redis, GraphQL, REST APIs" },
    { name: "Infrastructure", items: "Docker, AWS, Terraform, GitHub Actions, OpenTelemetry" },
  ],
  experience: [
    {
      role: "Senior Software Engineer",
      company: "Northstar Payments",
      client: "Core Platform",
      dates: "Jan 2023 - Present",
      bulletPoints: [
        "Led architecture of **real-time merchant dashboard** in Next.js and TypeScript serving **42,000+ weekly users** with p95 load under **650ms**.",
        "Cut checkout API error rate by **64%** by introducing idempotency keys, structured tracing, and automated contract tests.",
        "Mentored **4 engineers** on modular component boundaries, strict typing, and zero-downtime schema migrations.",
      ],
    },
    {
      role: "Software Engineer",
      company: "Beacon Cloud",
      client: "Developer Tools",
      dates: "Mar 2019 - Dec 2022",
      bulletPoints: [
        "Built CLI and web telemetry console used by **1,800+ engineering teams** to inspect deployment pipelines.",
        "Migrated legacy monolith endpoints to typed Node.js services, reducing CI build duration from **18m to 4m**.",
      ],
    },
  ],
  education: [
    {
      degree: "BSc Computer Science",
      institution: "University of Manchester",
      location: "Manchester, UK",
      details: "First Class Honours",
    },
  ],
  certifications: [{ name: "AWS Certified Solutions Architect - Associate", date: "May 2024" }],
  coverLetter:
    "Dear Hiring Team,\n\nI am excited to apply for the **Staff Product Engineer** role at **Linear Systems**. Over the past **8+ years**, I have designed and shipped fast TypeScript applications, developer CLIs, and resilient backend services.\n\nAt **Northstar Payments**, I led our Next.js merchant workspace, maintaining **sub-650ms p95** render performance while cutting checkout errors by **64%**. I thrive in focused product teams that value craftsmanship and direct user impact.\n\nBest regards,\nAlex Morgan",
  templateId: "modern",
  themeId: "emerald",
};

export async function seedSampleWorkspace() {
  const profile = await createProfile({
    name: "Alex Morgan — Full-Stack",
    description: "Senior TypeScript / Next.js / Node.js engineering profile",
    email: SAMPLE_CV.email,
    originalCvText: "",
    parsedProfileJson: JSON.stringify(SAMPLE_CV),
  });

  const job = await createJob({
    userProfileId: profile.id,
    company: "Linear Systems",
    role: "Staff Product Engineer",
    status: "Interviewing",
    url: "https://example.com/jobs/staff-product-engineer",
    jobDescription:
      "We are looking for a Staff Product Engineer with deep TypeScript, React, Next.js, Node.js, and developer tooling experience. You will own real-time collaborative interfaces, performance budgets under 100ms interaction latency, and CLI workflows.",
    tweakedCvJson: JSON.stringify(SAMPLE_CV),
    notes: "Technical architecture round scheduled for next week.",
  });

  return { profile, job };
}
