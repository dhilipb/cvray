import React from "react";
import { Text, type TextProps } from "@react-pdf/renderer";

type PdfTextStyle = TextProps["style"];

/* --------- Shared Constants --------- */

export const DEFAULT_COVER_LETTER = (name: string) =>
  `Dear Hiring Manager,\n\nI am writing to express my interest in the position at your company. With my background in software engineering, I am confident that I would be a valuable asset to your team.\n\nBest regards,\n${name}`;

export const SECTION_LABELS = {
  EXPERIENCE: "Experience",
  SKILLS: "Skills",
  EDUCATION: "Education",
  CERTIFICATIONS: "Certifications",
  SUMMARY: "Summary",
  PROFILE: "Profile",
  PROFESSIONAL_EXPERIENCE: "Professional Experience",
  CORE_COMPETENCIES: "Core Competencies",
};

export { DEFAULT_SECTIONS_ORDER, getOrderedSectionIds } from "@/lib/cv/sections";

/* --------- Shared Utilities --------- */

/**
 * Renders inline markdown (**bold**, *italic*) and <strong> tags as styled PDF Text nodes.
 */
export const renderBulletHtml = (text: string, boldStyle: PdfTextStyle) => {
  const normalized = (text || "").replace(/<\/?strong>/gi, "**");
  const parts = normalized.split(/(\*\*[\s\S]+?\*\*|\*[^*\s][^*]*\*)/g);
  return parts.map((part, index) => {
    if (part.length > 4 && part.startsWith("**") && part.endsWith("**")) {
      return (
        <Text key={index} style={boldStyle}>
          {part.substring(2, part.length - 2)}
        </Text>
      );
    }
    if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) {
      return (
        <Text key={index} style={{ fontStyle: "italic" }}>
          {part.substring(1, part.length - 1)}
        </Text>
      );
    }
    return <Text key={index}>{part}</Text>;
  });
};

/** Cleans up a URL for display (removes http:// or https://). */
export const formatDisplayUrl = (url: string) => url.trim().replace(/^https?:\/\//i, "");

/** Ensures a URL is a valid http/https URL for PDF Link components, or returns null. */
export const formatLinkUrl = (url: string): string | null => {
  const trimmed = url.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.href;
  } catch {
    return null;
  }
};

/** Sanitizes an email address for mailto: links (strips whitespace and query delimiters). */
export const formatMailtoUrl = (email: string): string | null => {
  const clean = email.trim().replace(/[\s?#]/g, "");
  return clean.includes("@") ? `mailto:${clean}` : null;
};

/** Sanitizes a phone string for tel: links. */
export const formatTelUrl = (phone: string): string | null => {
  const clean = phone.trim().replace(/[^0-9+().-]/g, "");
  return clean ? `tel:${clean}` : null;
};
