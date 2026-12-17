/* --------- Supported CV Mutation Tools Reference --------- */

export interface CvToolSpec {
  name: string;
  description: string;
  argsShape: string;
}

export const CV_MUTATION_TOOLS: readonly CvToolSpec[] = [
  {
    name: "updatePersonalInfo",
    description: "Update header contact fields",
    argsShape: "{ name?, title?, email?, phone?, location?, linkedin? }",
  },
  {
    name: "updateSummary",
    description: "Replace professional summary text",
    argsShape: "{ summary: string }",
  },
  {
    name: "addWorkExperience",
    description: "Append a work experience entry",
    argsShape: "{ experience: { role, company, client?, dates, bulletPoints: string[] } }",
  },
  {
    name: "updateWorkExperience",
    description: "Patch an experience item by 0-based index",
    argsShape: "{ index: number, experience: Partial<WorkExperience> }",
  },
  {
    name: "deleteWorkExperience",
    description: "Remove an experience item by 0-based index",
    argsShape: "{ index: number }",
  },
  {
    name: "updateSkills",
    description: "Replace full list of skill categories",
    argsShape: "{ skills: [{ name: string, items: string }] }",
  },
  {
    name: "addEducation",
    description: "Append an education entry",
    argsShape: "{ education: { degree, institution, location, details? } }",
  },
  {
    name: "updateEducation",
    description: "Patch an education entry by 0-based index",
    argsShape: "{ index: number, education: Partial<Education> }",
  },
  {
    name: "deleteEducation",
    description: "Remove an education entry by 0-based index",
    argsShape: "{ index: number }",
  },
  {
    name: "addCertification",
    description: "Append a certification",
    argsShape: "{ certification: { name: string, date: string } }",
  },
  {
    name: "deleteCertification",
    description: "Remove a certification by 0-based index",
    argsShape: "{ index: number }",
  },
  {
    name: "togglePageBreak",
    description: "Insert or remove PDF page break before an experience item",
    argsShape: "{ index: number, break: boolean }",
  },
  {
    name: "updateSectionLabels",
    description: "Rename standard section headings",
    argsShape:
      "{ sectionLabels: { summary?, skills?, experience?, education?, certifications?, other? } }",
  },
  {
    name: "reorderSections",
    description: "Set display order of section IDs",
    argsShape: "{ sectionsOrder: string[] }",
  },
  {
    name: "setSectionVisibility",
    description: "Hide or show a built-in or custom section",
    argsShape: "{ sectionId: string, hidden: boolean }",
  },
  {
    name: "updateCustomSection",
    description: "Create, update, or delete a custom section",
    argsShape: "{ id: string, title?, content?, bulletPoints?, delete?: boolean }",
  },
  {
    name: "updateOtherSection",
    description: "Set or delete the 'other' footer section",
    argsShape: "{ label?: string, value?: string, delete?: boolean }",
  },
  {
    name: "updateCoverLetter",
    description: "Set cover letter text",
    argsShape: "{ content: string }",
  },
  {
    name: "updateTemplateOrTheme",
    description: "Change PDF template and/or color theme",
    argsShape:
      "{ templateId?: modern|minimalist|professional|creative, themeId?: emerald|blue|violet|amber|rose|slate }",
  },
  {
    name: "updateCV",
    description: "Merge full or partial CVData fields",
    argsShape: "{ cvData?: CVData } | Partial<CVData>",
  },
];

export function isKnownMutationTool(name: string): boolean {
  for (let i = 0; i < CV_MUTATION_TOOLS.length; i += 1) {
    if (CV_MUTATION_TOOLS[i].name === name) return true;
  }
  return false;
}
