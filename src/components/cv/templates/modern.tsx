import React from "react";
import { Document, Link, Page, Text, View } from "@react-pdf/renderer";
import { CVData, WorkExperience } from "@/lib/types";
import { COLORS, styles } from "@/app/cv/sakthi/_styles";
import { renderBulletHtml, DEFAULT_COVER_LETTER, getOrderedSectionIds } from "./constants";
import { ColorPalette } from "./themes";

/* --------- Inline text (**bold** / <strong>) --------- */

const rich = (text: string) =>
  renderBulletHtml((text || "").replace(/<\/?strong>/gi, "**"), styles.bold);

/* --------- Header --------- */

const Sep = () => <Text style={styles.contactSep}>|</Text>;

const DocumentHeader = ({ data }: { data: CVData }) => {
  const items: React.ReactNode[] = [];
  if (data.email)
    items.push(
      <Link key="e" src={`mailto:${data.email}`} style={styles.contactText}>
        {data.email}
      </Link>,
    );
  if (data.phone)
    items.push(
      <Link key="p" src={`tel:${data.phone}`} style={styles.contactText}>
        {data.phone}
      </Link>,
    );
  if (data.location)
    items.push(
      <Text key="l" style={styles.contactText}>
        {data.location}
      </Text>,
    );
  if (data.linkedin)
    items.push(
      <Link
        key="i"
        src={`https://${data.linkedin.replace(/^https?:\/\//, "")}`}
        style={styles.contactText}
      >
        {data.linkedin}
      </Link>,
    );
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

const Experience = ({ exp, prev }: { exp: WorkExperience; prev?: WorkExperience }) => {
  const grouped = !!prev && (!exp.role || prev.role === exp.role);
  return (
    <View style={styles.experienceItem} wrap={true} break={exp.break}>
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
      <View style={{ marginTop: 2 }}>
        {exp.bulletPoints.map((bp, i) => (
          <View key={i} style={styles.bulletPoint}>
            <Text style={styles.bullet}>›</Text>
            <Text style={styles.bulletContent}>{rich(bp)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

/* --------- Modern CV --------- */

export const ModernCV = ({ data }: { data: CVData; colors?: ColorPalette }) => {
  const labels = data.sectionLabels || {};
  const head = (text: string) => <Text style={styles.sectionHeader}>{text}</Text>;

  const renderSection = (id: string) => {
    switch (id) {
      case "summary":
        if (!data.summary) return null;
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
              <Experience key={i} exp={e} prev={data.experience[i - 1]} />
            ))}
          </View>
        );
      case "education":
        if (!data.education?.length) return null;
        return (
          <View key={id} style={{ flexDirection: "row", gap: 24, marginTop: 6 }}>
            <View style={{ flex: 1 }} wrap={false}>
              {head(labels.education || "Education")}
              {data.education.map((edu, i) => (
                <View key={i} style={styles.educationItem}>
                  <Text style={styles.bold}>{edu.degree}</Text>
                  <Text style={{ fontSize: 9, color: COLORS.body, lineHeight: 1.4 }}>
                    {edu.institution}, {edu.location}
                  </Text>
                  {edu.details && <Text style={[styles.italic, styles.small]}>{edu.details}</Text>}
                </View>
              ))}
            </View>
            {data.certifications?.length ? (
              <View style={{ flex: 1 }} wrap={false}>
                {head(labels.certifications || "Certifications")}
                {data.certifications.map((c, i) => (
                  <View key={i} style={styles.certificationItem}>
                    <Text style={styles.bullet}>›</Text>
                    <Text style={styles.bulletContent}>
                      <Text style={styles.bold}>{c.name}</Text>
                      <Text style={[styles.italic, { color: COLORS.muted }]}> · {c.date}</Text>
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        );
      case "certifications":
        return null; // rendered beside education
      case "other":
        if (!data.other) return null;
        return (
          <View key={id} style={{ marginTop: 8 }}>
            <Text style={{ fontSize: 9, fontFamily: "Inter" }}>
              <Text style={styles.bold}>{labels.other || data.other.label}</Text>:{" "}
              {rich(data.other.value)}
            </Text>
          </View>
        );
      default: {
        const sec = data.customSections?.find((s) => s.id === id);
        if (!sec) return null;
        return (
          <View key={id}>
            {head(sec.title)}
            {sec.content ? <Text style={styles.summaryText}>{rich(sec.content)}</Text> : null}
            {sec.bulletPoints?.map((bp, i) => (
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
      <Page size="A4" style={styles.page}>
        <DocumentHeader data={data} />
        {getOrderedSectionIds(data).map(renderSection)}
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

export const ModernCoverLetter = ({
  content,
  data,
}: {
  content?: string;
  data: CVData;
  colors?: ColorPalette;
}) => (
  <Document title={`${data.name || "Cover"} - Cover Letter`} author={data.name}>
    <Page size="A4" style={styles.page}>
      <DocumentHeader data={data} />
      <View style={{ marginTop: 24 }}>
        <Text style={{ fontSize: 10, lineHeight: 1.8 }}>
          {content || DEFAULT_COVER_LETTER(data.name)}
        </Text>
      </View>
    </Page>
  </Document>
);
