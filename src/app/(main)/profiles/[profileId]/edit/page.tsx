"use client";

import React, { useState, useEffect, use, useCallback, useRef } from "react";
import {
  Box,
  Typography,
  Alert,
  Stack,
  IconButton,
  Skeleton,
  Button,
  ToggleButton,
  ToggleButtonGroup,
} from "@mui/material";
import dynamic from "next/dynamic";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useRouter } from "next/navigation";
import { CVData } from "@/lib/types";
import { parseCv } from "@/lib/cv/mutations";
import CVWizard, { WizardData } from "@/components/cv/CVWizard";
import { Toast, ToastState } from "@/components/cv/Toast";
import { AIChatAssistant } from "../jobs/[jobId]/cv/_components/AIChatAssistant";

// react-pdf is browser-only
const PreviewStep = dynamic(() => import("@/components/cv/wizard/PreviewStep"), {
  ssr: false,
  loading: () => <Skeleton variant="rounded" height={480} />,
});

/* --------- Page Component --------- */

export default function ProfileEditPage({ params }: { params: Promise<{ profileId: string }> }) {
  const router = useRouter();
  const { profileId } = use(params);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [dirty, setDirty] = useState(false);
  const [view, setView] = useState<"preview" | "edit">("preview");
  // Bumped when the AI rewrites the CV, to remount the wizard with the new data
  const [version, setVersion] = useState(0);
  const [current, setCurrent] = useState<WizardData | null>(null);
  // JSON of the last saved data; the wizard's first onChange (normalized initial data) seeds it
  const savedJson = useRef<string | null>(null);
  // JSON of the wizard's current data, so a save finishing mid-typing does not clear newer edits
  const latestJson = useRef<string | null>(null);

  const [wizardData, setWizardData] = useState<WizardData>({
    name: "",
    title: "",
    email: "",
    phone: "",
    summary: "",
    skills: [],
    experience: [],
    education: [],
    certifications: [],
    profileName: "",
    profileDescription: "",
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/profiles/${profileId}`);
        const data = await res.json();
        if (res.ok && data.success) {
          const profile = data.profile;
          let cvData: CVData = {
            name: "",
            title: "",
            email: "",
            phone: "",
            summary: "",
            skills: [],
            experience: [],
            education: [],
            certifications: [],
          };

          if (profile.parsedProfileJson) {
            try {
              // parseCv fills missing/null sections the wizard would crash on; fall back to raw
              // JSON over the defaults for legacy data the strict schema rejects
              cvData = parseCv(profile.parsedProfileJson) ?? {
                ...cvData,
                ...JSON.parse(profile.parsedProfileJson),
              };
            } catch (e) {
              console.error("Failed to parse profile JSON", e);
              setLoadError("This profile's saved data is corrupted and cannot be edited.");
              return;
            }
          }

          setWizardData({
            ...cvData,
            profileName: profile.name,
            profileDescription: profile.description || "",
          });
        } else {
          setLoadError(data.error || "Failed to fetch profile");
        }
      } catch (err) {
        setLoadError("An error occurred while loading the profile");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [profileId]);

  const handleChange = useCallback((d: WizardData) => {
    const json = JSON.stringify(d);
    latestJson.current = json;
    setCurrent(d);
    if (savedJson.current === null) savedJson.current = json;
    setDirty(json !== savedJson.current);
  }, []);

  // Warn before leaving the page with unsaved edits: tab close/reload, and in-app links
  // (client-side navigation skips beforeunload, e.g. the AppBar logo)
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    const guardLinks = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href]");
      if (link && !window.confirm("You have unsaved changes. Leave anyway?")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", guardLinks, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", guardLinks, true);
    };
  }, [dirty]);

  const handleSave = async (updatedData: WizardData) => {
    try {
      setSaving(true);

      const { profileName, profileDescription, ...cvData } = updatedData;

      const res = await fetch(`/api/profiles/${profileId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profileName,
          description: profileDescription,
          parsedProfileJson: cvData,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        savedJson.current = JSON.stringify(updatedData);
        setDirty(latestJson.current !== null && latestJson.current !== savedJson.current);
        setToast({ message: "Profile saved", severity: "success" });
      } else {
        setToast({ message: data.error || "Failed to save profile", severity: "error" });
      }
    } catch (err) {
      setToast({ message: "An error occurred during save", severity: "error" });
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  // The AI already saved this CV server-side: replace local state and reset the dirty baseline
  const handleAiCvUpdate = useCallback((cv: CVData) => {
    setWizardData((prev) => ({ ...prev, ...cv }));
    savedJson.current = null;
    setDirty(false);
    setVersion((v) => v + 1);
  }, []);

  // Persist unsaved manual edits so the server-side assistant sees the latest CV
  const flushSave = useCallback(async () => {
    if (!dirty || !latestJson.current) return;
    await handleSave(JSON.parse(latestJson.current) as WizardData);
  }, [dirty]); // eslint-disable-line react-hooks/exhaustive-deps

  const goBack = () => {
    if (dirty && !window.confirm("You have unsaved changes. Leave anyway?")) return;
    router.push(`/profiles/${profileId}/jobs`);
  };

  return (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column", minHeight: 0 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <IconButton
            onClick={goBack}
            aria-label="Back to applications"
            sx={{ color: "text.secondary", p: 0.5 }}
          >
            <ArrowBackIcon fontSize="small" />
          </IconButton>
          <Typography variant="h6" component="h1" sx={{ fontWeight: 800, color: "text.primary" }}>
            Edit CV
            {wizardData.profileName && (
              <Box component="span" sx={{ color: "text.secondary", fontWeight: 400 }}>
                {" "}
                · {wizardData.profileName}
              </Box>
            )}
          </Typography>
          {dirty && (
            <Typography variant="caption" color="warning.main">
              Unsaved changes
            </Typography>
          )}
        </Stack>
      </Box>

      {loading ? (
        <Stack spacing={2}>
          <Skeleton variant="rounded" height={56} />
          <Skeleton variant="rounded" height={360} />
        </Stack>
      ) : loadError ? (
        // Never render the wizard on load failure: saving blank data would overwrite the profile
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => router.push("/profiles")}>
              Back
            </Button>
          }
        >
          {loadError}
        </Alert>
      ) : (
        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", md: "row" },
            gap: 2,
            flex: 1,
            minHeight: 0,
            overflowY: { xs: "auto", md: "visible" }, // stacked panes on mobile scroll as one
          }}
        >
          <Box
            sx={{
              width: { md: 380 },
              flexShrink: 0,
              height: { xs: 520, md: "100%" },
              display: "flex",
              flexDirection: "column",
            }}
          >
            <AIChatAssistant
              profileId={profileId}
              onCvUpdate={handleAiCvUpdate}
              beforeSend={flushSave}
            />
          </Box>
          <Box
            sx={{
              flex: 1,
              minWidth: 0,
              display: "flex",
              flexDirection: "column",
              minHeight: { xs: 600, md: 0 },
            }}
          >
            <ToggleButtonGroup
              exclusive
              size="small"
              value={view}
              onChange={(_, v) => v && setView(v)}
              sx={{ mb: 2 }}
            >
              <ToggleButton value="preview">Preview</ToggleButton>
              <ToggleButton value="edit">Edit form</ToggleButton>
            </ToggleButtonGroup>
            <Box sx={{ display: view === "edit" ? "block" : "none", overflowY: "auto", flex: 1 }}>
              <CVWizard
                key={`${profileId}-${version}`}
                initialData={wizardData}
                onSave={handleSave}
                onChange={handleChange}
                saving={saving}
                showMetadataStep={true}
                title=""
              />
            </Box>
            {view === "preview" && (
              <Box sx={{ flex: 1, minHeight: 0 }}>
                <PreviewStep key={version} data={current ?? wizardData} fill />
              </Box>
            )}
          </Box>
        </Box>
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </Box>
  );
}
