import React from "react";
import { Document, Link, Page, Text, View } from "@react-pdf/renderer";
import { CVData, WorkExperience } from "@/lib/types";
import { COLORS, styles } from "@/app/cv/sakthi/_styles";
import {
  DEFAULT_COVER_LETTER,
  formatDisplayUrl,
  formatLinkUrl,
  formatMailtoUrl,
  formatTelUrl,
  getOrderedSectionIds,
  renderBulletHtml,
} from "./constants";

/* --------- Inline Text & Page Style --------- */

const rich = (text: string) => renderBulletHtml(text, styles.bold);
const pageWithFooterPadding = [styles.page, { paddingBottom: 28 }];

/* --------- Header --------- */

const Sep = () => <Text style={styles.contactSep}>|</Text>;

const DocumentHeader = ({ data }: { data: CVData }) => {
  const items: React.ReactNode[] = [];
  if (data.email?.trim()) {
    const mailto = formatMailtoUrl(data.email);
    items.push(
      mailto ? (
        <Link key="e" src={mailto} style={styles.contactText}>
          {data.email.trim()}
        </Link>
      ) : (
        <Text key="e" style={styles.contactText}>
          {data.email.trim()}
        </Text>
      ),
    );
  }
  if (data.phone?.trim()) {
    const tel = formatTelUrl(data.phone);
    items.push(
      tel ? (
        <Link key="p" src={tel} style={styles.contactText}>
          {data.phone.trim()}
        </Link>
      ) : (
        <Text key="p" style={styles.contactText}>
          {data.phone.trim()}
        </Text>
      ),
    );
  }
  if (data.location?.trim()) {
    items.push(
      <Text key="l" style={styles.contactText}>
        {data.location.trim()}
      </Text>,
    );
  }
  if (data.linkedin?.trim()) {
    const href = formatLinkUrl(data.linkedin);
    const label = formatDisplayUrl(data.linkedin);
    items.push(
      href ? (
        <Link key="i" src={href} style={styles.contactText}>
          {label}
        </Link>
      ) : (
        <Text key="i" style={styles.contactText}>
          {label}
        </Text>
      ),
    );
  }

  return (
    <View style={styles.header}>
      <View>
        <Text style={styles.name}>{data.name}</Text>
        {data.title ? <Text style={styles.title}>{data.title}</Text> : null}
      </View>
      <View style={styles.contactRow}>
        {items.map((item, i) => (
          <React.Fragment key={i}>
            {i > 0 && <Sep />}
            {item}
          </React.Fragment>
        ))}
      </View>
    </View>
  );
};

/* --------- Experience --------- */

const CompanyClient = ({ exp }: { exp: WorkExperience }) => (
  <View style={styles.companyClientRow}>
    <Text style={styles.companyName}>{exp.company}</Text>
    {exp.client ? (
      <>
        <Text style={styles.clientLabel}>for </Text>
        <Text style={styles.clientName}>{exp.client}</Text>
      </>
    ) : null}
  </View>
);

const Experience = ({
  exp,
  prev,
  isFirst,
}: {
  exp: WorkExperience;
  prev?: WorkExperience;
  isFirst: boolean;
}) => {
  const grouped = !!prev && prev.company === exp.company && (!exp.role || prev.role === exp.role);
  const bullets = (exp.bulletPoints || []).filter((bp) => bp && bp.trim().length > 0);
  return (
    <View style={styles.experienceItem} wrap={true} break={isFirst ? false : exp.break}>
      {exp.sectionHeader ? <Text style={styles.sectionHeader}>{exp.sectionHeader}</Text> : null}
      {grouped ? (
        <View style={styles.roleRow}>
          <CompanyClient exp={exp} />
          <Text style={styles.dates}>{exp.dates}</Text>
        </View>
      ) : (
        <>
          <View style={styles.roleRow}>
            <Text style={styles.role}>{exp.role}</Text>
            <Text style={styles.dates}>{exp.dates}</Text>
          </View>
          <CompanyClient exp={exp} />
        </>
      )}
      {bullets.length > 0 ? (
        <View style={{ marginTop: 2 }}>
          {bullets.map((bp, i) => (
            <View key={i} style={styles.bulletPoint}>
              <Text style={styles.bullet}>›</Text>
              <Text style={styles.bulletContent}>{rich(bp)}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
};

/* --------- Education & Certifications Blocks --------- */

const CertificationsBlock = ({
  certifications,
  label,
}: {
  certifications: CVData["certifications"];
  label: string;
}) => (
  <View style={{ flex: 1 }}>
    <Text style={styles.sectionHeader}>{label}</Text>
    {certifications.map((c, i) => (
      <View key={i} style={styles.certificationItem} wrap={false}>
        <Text style={styles.bullet}>›</Text>
        <Text style={styles.bulletContent}>
          <Text style={styles.bold}>{c.name}</Text>
          {c.date?.trim() ? (
            <Text style={[styles.italic, { color: COLORS.muted }]}> · {c.date.trim()}</Text>
          ) : null}
        </Text>
      </View>
    ))}
  </View>
);

/* --------- Modern CV --------- */

export const ModernCV = ({ data }: { data: CVData }) => {
  const labels = data.sectionLabels || {};
  const orderedIds = getOrderedSectionIds(data);
  const showCertsBesideEdu =
    orderedIds.includes("education") &&
    Boolean(data.education?.length) &&
    orderedIds.includes("certifications") &&
    Boolean(data.certifications?.length);
  const head = (text: string) => <Text style={styles.sectionHeader}>{text}</Text>;

  const renderSection = (id: string) => {
    switch (id) {
      case "summary":
        if (!data.summary?.trim()) return null;
        return (
          <View key={id} style={styles.summary}>
            <Text style={styles.summaryText}>{rich(data.summary)}</Text>
          </View>
        );
      case "skills":
        if (!data.skills?.length) return null;
        return (
          <View key={id}>
            {head(labels.skills || "Core Competencies")}
            <View style={styles.skillsTable}>
              {data.skills.map((s, i) => (
                <View
                  key={i}
                  style={[
                    styles.skillsRow,
                    i % 2 === 0 ? styles.skillsRowEven : {},
                    i === data.skills.length - 1 ? { borderBottomWidth: 0 } : {},
                  ]}
                  wrap={false}
                >
                  <Text style={styles.skillsLabel}>{s.name}</Text>
                  <Text style={styles.skillsContent}>{rich(s.items)}</Text>
                </View>
              ))}
            </View>
          </View>
        );
      case "experience":
        if (!data.experience?.length) return null;
        return (
          <View key={id}>
            {head(labels.experience || "Professional Experience")}
            {data.experience.map((e, i) => (
              <Experience key={i} exp={e} prev={data.experience[i - 1]} isFirst={i === 0} />
            ))}
          </View>
        );
      case "education":
        if (!data.education?.length) return null;
        return (
          <View key={id} style={{ flexDirection: "row", gap: 24, marginTop: 6 }}>
            <View style={{ flex: 1 }}>
              {head(labels.education || "Education")}
              {data.education.map((edu, i) => {
                const subline = [edu.institution, edu.location]
                  .map((v) => (v || "").trim())
                  .filter(Boolean)
                  .join(", ");
                return (
                  <View key={i} style={styles.educationItem} wrap={false}>
                    <Text style={styles.bold}>{edu.degree}</Text>
                    {subline ? (
                      <Text style={{ fontSize: 9, color: COLORS.body, lineHeight: 1.4 }}>
                        {subline}
                      </Text>
                    ) : null}
                    {edu.details ? (
                      <Text style={[styles.italic, styles.small]}>{edu.details}</Text>
                    ) : null}
                  </View>
                );
              })}
            </View>
            {showCertsBesideEdu ? (
              <CertificationsBlock
                certifications={data.certifications}
                label={labels.certifications || "Certifications"}
              />
            ) : null}
          </View>
        );
      case "certifications":
        if (showCertsBesideEdu || !data.certifications?.length) return null;
        return (
          <View key={id} style={{ marginTop: 6 }}>
            <CertificationsBlock
              certifications={data.certifications}
              label={labels.certifications || "Certifications"}
            />
          </View>
        );
      case "other": {
        const otherLabel = (labels.other || data.other?.label || "").trim();
        const otherValue = (data.other?.value || "").trim();
        if (!otherLabel && !otherValue) return null;
        return (
          <View key={id} style={{ marginTop: 8 }}>
            <Text style={{ fontSize: 9, fontFamily: "Inter" }}>
              {otherLabel ? <Text style={styles.bold}>{otherLabel}</Text> : null}
              {otherLabel && otherValue ? ": " : ""}
              {otherValue ? rich(otherValue) : null}
            </Text>
          </View>
        );
      }
      default: {
        const sec = data.customSections?.find((s) => s.id === id);
        if (!sec) return null;
        const secBullets = (sec.bulletPoints || []).filter((bp) => bp && bp.trim().length > 0);
        return (
          <View key={id}>
            {head(sec.title)}
            {sec.content ? <Text style={styles.summaryText}>{rich(sec.content)}</Text> : null}
            {secBullets.map((bp, i) => (
              <View key={i} style={styles.bulletPoint}>
                <Text style={styles.bullet}>›</Text>
                <Text style={styles.bulletContent}>{rich(bp)}</Text>
              </View>
            ))}
          </View>
        );
      }
    }
  };

  return (
    <Document title={`${data.name || "CV"} - CV`} author={data.name}>
      <Page size="A4" style={pageWithFooterPadding}>
        <DocumentHeader data={data} />
        {orderedIds.map(renderSection)}
        <Text
          style={{
            position: "absolute",
            bottom: 10,
            left: 42,
            right: 42,
            textAlign: "center",
            fontSize: 7.5,
            color: COLORS.light,
          }}
          render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
          fixed
        />
      </Page>
    </Document>
  );
};

/* --------- Modern Cover Letter --------- */

export const ModernCoverLetter = ({ content, data }: { content?: string; data: CVData }) => (
  <Document title={`${data.name || "Cover"} - Cover Letter`} author={data.name}>
    <Page size="A4" style={pageWithFooterPadding}>
      <DocumentHeader data={data} />
      <View style={{ marginTop: 24 }}>
        <Text style={{ fontSize: 10, lineHeight: 1.8 }}>
          {rich(content || DEFAULT_COVER_LETTER(data.name))}
        </Text>
      </View>
    </Page>
  </Document>
);
