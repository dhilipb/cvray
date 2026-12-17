import React from "react";
import { Document, Page, Text, View, StyleSheet, Link } from "@react-pdf/renderer";
import { CVData } from "@/lib/types";
import {
  renderBulletHtml,
  formatDisplayUrl,
  formatLinkUrl,
  SECTION_LABELS,
  DEFAULT_COVER_LETTER,
  getOrderedSectionIds,
} from "./constants";
import { ColorPalette, COLOR_THEMES, DEFAULT_THEME } from "./themes";

const baseStyles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: "Inter",
    fontSize: 10,
    color: "#2d3748",
    lineHeight: 1.5,
  },
  header: {
    marginBottom: 12,
  },
  name: {
    // Merriweather (embedded) instead of built-in Times-Bold, which can't render non-Latin-1 names.
    fontFamily: "Merriweather",
    fontWeight: 700,
    fontSize: 24,
    color: "#1a1a2e",
    marginBottom: 4,
    lineHeight: 1,
    letterSpacing: -0.5,
  },
  title: {
    fontSize: 12,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 8,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginBottom: 6,
  },
  contactRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    fontSize: 9,
    color: "#718096",
    maxWidth: "55%",
  },
  contactItem: {
    marginLeft: 10,
    color: "#718096",
    textDecoration: "underline",
  },
  contactPlain: {
    marginLeft: 10,
  },
  divider: {
    borderBottomWidth: 1.5,
    width: "100%",
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    marginBottom: 10,
    marginTop: 16,
  },
  summaryContainer: {
    borderLeftWidth: 3,
    paddingLeft: 10,
    marginBottom: 16,
    marginTop: 10,
  },
  summaryText: {
    fontSize: 10,
    color: "#2d3748",
    lineHeight: 1.6,
  },
  skillsContainer: {
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
    marginTop: 4,
  },
  skillRow: {
    flexDirection: "row",
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  skillName: {
    width: "25%",
    fontWeight: 700,
    fontSize: 9,
    paddingRight: 10,
  },
  skillItems: {
    width: "75%",
    color: "#2d3748",
    fontSize: 9,
  },
  expBlock: {
    marginBottom: 14,
  },
  expHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 2,
  },
  expRole: {
    fontWeight: 700,
    color: "#1a1a2e",
    fontSize: 11,
    flex: 1,
    paddingRight: 8,
  },
  expDates: {
    color: "#a0aec0",
    fontSize: 9,
  },
  expCompany: {
    color: "#718096",
    fontWeight: 700,
    fontSize: 10,
    marginBottom: 6,
  },
  expClient: {
    fontWeight: 700,
  },
  expClientLabel: {
    fontStyle: "italic",
    fontWeight: 400,
    color: "#718096",
  },
  bulletRow: {
    flexDirection: "row",
    marginBottom: 4,
    alignItems: "flex-start",
  },
  bulletPoint: {
    fontWeight: 700,
    marginRight: 6,
    fontSize: 12,
    lineHeight: 1,
  },
  bulletText: {
    flex: 1,
    fontSize: 9.5,
    color: "#2d3748",
    lineHeight: 1.5,
  },
  boldText: {
    fontWeight: 700,
  },
  eduBlock: {
    marginBottom: 8,
  },
  eduDegree: {
    fontWeight: 700,
    color: "#1a1a2e",
    fontSize: 10,
    marginBottom: 2,
  },
  eduInst: {
    color: "#555555",
    fontWeight: 600,
    fontSize: 9,
  },
  eduDetails: {
    color: "#718096",
    fontSize: 9,
    marginTop: 2,
  },
  certRow: {
    flexDirection: "row",
    marginBottom: 4,
    alignItems: "flex-start",
  },
  certName: {
    fontWeight: 600,
  },
});

/* --------- Document Header --------- */

const DocumentHeader = ({ data, colors }: { data: CVData; colors: ColorPalette }) => (
  <View style={baseStyles.header}>
    <View style={baseStyles.headerRow}>
      <Text style={baseStyles.name}>{data.name}</Text>
      <View style={baseStyles.contactRow}>
        {data.email && <Text style={baseStyles.contactItem}>{data.email}</Text>}
        {data.phone && <Text style={baseStyles.contactItem}>{data.phone}</Text>}
        {data.location && <Text style={baseStyles.contactPlain}>{data.location}</Text>}
        {data.linkedin && (
          <Link style={baseStyles.contactItem} src={formatLinkUrl(data.linkedin)}>
            {formatDisplayUrl(data.linkedin)}
          </Link>
        )}
      </View>
    </View>
    <View style={[baseStyles.divider, { borderBottomColor: colors.primary }]} />
  </View>
);

/* --------- Experience Header --------- */

const isGrouped = (data: CVData, idx: number) =>
  idx > 0 && data.experience[idx - 1].role === data.experience[idx].role;

const ExpHeader = ({
  exp,
  grouped,
  color,
}: {
  exp: CVData["experience"][number];
  grouped: boolean;
  color: string;
}) => (
  <>
    {!grouped && (
      <View style={baseStyles.expHeaderRow}>
        <Text style={baseStyles.expRole}>{exp.role}</Text>
        <Text style={baseStyles.expDates}>{exp.dates}</Text>
      </View>
    )}
    <View style={baseStyles.expHeaderRow}>
      <Text style={baseStyles.expCompany}>
        {exp.company}
        {exp.client ? (
          <>
            <Text style={baseStyles.expClientLabel}> for </Text>
            <Text style={[baseStyles.expClient, { color }]}>{exp.client}</Text>
          </>
        ) : null}
      </Text>
      {grouped && <Text style={baseStyles.expDates}>{exp.dates}</Text>}
    </View>
  </>
);

/* --------- Modern CV --------- */

export const ModernCV = ({ data, colors }: { data: CVData; colors?: ColorPalette }) => {
  const c = colors || COLOR_THEMES[DEFAULT_THEME];

  const orderedSectionIds = getOrderedSectionIds(data);

  const renderSection = (sectionId: string) => {
    switch (sectionId) {
      case "summary":
        if (!data.summary) return null;
        return (
          <View key="summary" style={[baseStyles.summaryContainer, { borderLeftColor: c.primary }]}>
            <Text style={baseStyles.summaryText}>
              {renderBulletHtml(data.summary, baseStyles.boldText)}
            </Text>
          </View>
        );
      case "skills":
        if (!data.skills || data.skills.length === 0) return null;
        const skillsLabel = data.sectionLabels?.skills || SECTION_LABELS.CORE_COMPETENCIES;
        return (
          <View key="skills">
            <Text style={[baseStyles.sectionTitle, { color: c.primary }]}>{skillsLabel}</Text>
            <View style={baseStyles.skillsContainer}>
              {data.skills.map((skill, idx) => (
                <View
                  key={idx}
                  style={[
                    baseStyles.skillRow,
                    idx === data.skills!.length - 1 ? { borderBottomWidth: 0 } : {},
                    { backgroundColor: idx % 2 === 0 ? "#f7fafc" : c.accentBg },
                  ]}
                >
                  <Text style={[baseStyles.skillName, { color: c.primary }]}>{skill.name}</Text>
                  <Text style={baseStyles.skillItems}>{skill.items}</Text>
                </View>
              ))}
            </View>
          </View>
        );
      case "experience":
        if (!data.experience || data.experience.length === 0) return null;
        const expLabel = data.sectionLabels?.experience || SECTION_LABELS.PROFESSIONAL_EXPERIENCE;
        return (
          <View key="experience">
            <Text style={[baseStyles.sectionTitle, { color: c.primary }]}>{expLabel}</Text>
            {data.experience.map((exp, idx) => (
              <View key={idx} style={baseStyles.expBlock} break={idx === 0 ? false : exp.break}>
                {exp.bulletPoints && exp.bulletPoints.length > 0 ? (
                  <>
                    <View wrap={false}>
                      <ExpHeader exp={exp} grouped={isGrouped(data, idx)} color={c.primary} />
                      <View style={baseStyles.bulletRow}>
                        <Text style={[baseStyles.bulletPoint, { color: c.primary }]}>›</Text>
                        <Text style={baseStyles.bulletText}>
                          {renderBulletHtml(exp.bulletPoints[0], baseStyles.boldText)}
                        </Text>
                      </View>
                    </View>
                    {exp.bulletPoints.slice(1).map((bp, bidx) => (
                      <View key={bidx + 1} style={baseStyles.bulletRow}>
                        <Text style={[baseStyles.bulletPoint, { color: c.primary }]}>›</Text>
                        <Text style={baseStyles.bulletText}>
                          {renderBulletHtml(bp, baseStyles.boldText)}
                        </Text>
                      </View>
                    ))}
                  </>
                ) : (
                  <View wrap={false}>
                    <ExpHeader exp={exp} grouped={isGrouped(data, idx)} color={c.primary} />
                  </View>
                )}
              </View>
            ))}
          </View>
        );
      case "education":
        if (!data.education || data.education.length === 0) return null;
        const eduLabel = data.sectionLabels?.education || SECTION_LABELS.EDUCATION;
        return (
          <View key="education">
            <Text style={[baseStyles.sectionTitle, { color: c.primary }]}>{eduLabel}</Text>
            {data.education.map((edu, idx) => (
              <View key={idx} style={baseStyles.eduBlock} wrap={false}>
                <Text style={baseStyles.eduDegree}>{edu.degree}</Text>
                <Text style={baseStyles.eduInst}>
                  {edu.institution}
                  {edu.location ? ` | ${edu.location}` : ""}
                </Text>
                {edu.details && <Text style={baseStyles.eduDetails}>{edu.details}</Text>}
              </View>
            ))}
          </View>
        );
      case "certifications":
        if (!data.certifications || data.certifications.length === 0) return null;
        const certLabel = data.sectionLabels?.certifications || SECTION_LABELS.CERTIFICATIONS;
        return (
          <View key="certifications">
            <Text style={[baseStyles.sectionTitle, { color: c.primary }]}>{certLabel}</Text>
            {data.certifications.map((cert, idx) => (
              <View key={idx} style={baseStyles.certRow} wrap={false}>
                <Text style={[baseStyles.bulletPoint, { color: c.primary }]}>›</Text>
                <Text style={baseStyles.bulletText}>
                  <Text style={baseStyles.certName}>{cert.name}</Text>
                  {cert.date ? ` · ${cert.date}` : ""}
                </Text>
              </View>
            ))}
          </View>
        );
      case "other":
        if (!data.other) return null;
        const otherLabel = data.sectionLabels?.other || data.other.label;
        return (
          <View key="other" wrap={false}>
            <Text style={[baseStyles.sectionTitle, { color: c.primary }]}>{otherLabel}</Text>
            <Text style={baseStyles.summaryText}>
              {renderBulletHtml(data.other.value, baseStyles.boldText)}
            </Text>
          </View>
        );
      default:
        // Render custom sections
        const customSec = data.customSections?.find((s) => s.id === sectionId);
        if (customSec) {
          if (
            !customSec.content &&
            (!customSec.bulletPoints || customSec.bulletPoints.length === 0)
          )
            return null;
          return (
            <View key={customSec.id}>
              <Text style={[baseStyles.sectionTitle, { color: c.primary }]}>{customSec.title}</Text>
              {customSec.content && (
                <View style={[baseStyles.summaryContainer, { borderLeftColor: c.primary }]}>
                  <Text style={baseStyles.summaryText}>
                    {renderBulletHtml(customSec.content, baseStyles.boldText)}
                  </Text>
                </View>
              )}
              {customSec.bulletPoints && customSec.bulletPoints.length > 0 && (
                <View style={{ marginTop: 4 }}>
                  {customSec.bulletPoints.map((bp, bidx) => (
                    <View key={bidx} style={baseStyles.bulletRow}>
                      <Text style={[baseStyles.bulletPoint, { color: c.primary }]}>›</Text>
                      <Text style={baseStyles.bulletText}>
                        {renderBulletHtml(bp, baseStyles.boldText)}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          );
        }
        return null;
    }
  };

  return (
    <Document title={`${data.name || "CV"} - CV`} author={data.name}>
      <Page size="A4" style={baseStyles.page}>
        <DocumentHeader data={data} colors={c} />
        {orderedSectionIds.map((sectionId) => renderSection(sectionId))}
      </Page>
    </Document>
  );
};

/* --------- Modern Cover Letter --------- */

export const ModernCoverLetter = ({
  content,
  data,
  colors,
}: {
  content?: string;
  data: CVData;
  colors?: ColorPalette;
}) => {
  const c = colors || COLOR_THEMES[DEFAULT_THEME];
  return (
    <Document title={`${data.name || "Cover"} - Cover Letter`} author={data.name}>
      <Page size="A4" style={baseStyles.page}>
        <DocumentHeader data={data} colors={c} />
        <View style={{ marginTop: 24 }}>
          <Text style={{ fontSize: 11, lineHeight: 1.8, color: "#2d3748" }}>
            {content || DEFAULT_COVER_LETTER(data.name)}
          </Text>
        </View>
      </Page>
    </Document>
  );
};
