"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CVData } from "@/lib/types";
import { parseCv } from "@/lib/cv/mutations";
import { useDataSync } from "@/lib/hooks/useDataSync";
import type { WizardData } from "@/components/cv/CVWizard";
import type { ToastState } from "@/components/cv/Toast";

/* --------- Defaults --------- */

const EMPTY_CV: CVData = {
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

/* --------- Hook: Base CV Profile Editor --------- */

export function useProfileEditor(profileId: string) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [dirty, setDirty] = useState(false);
  const [version, setVersion] = useState(0);
  const [current, setCurrent] = useState<WizardData | null>(null);
  const [wizardData, setWizardData] = useState<WizardData>({
    ...EMPTY_CV,
    profileName: "",
    profileDescription: "",
  });

  const savedJson = useRef<string | null>(null);
  const latestJson = useRef<string | null>(null);
  const dirtyRef = useRef(false);
  dirtyRef.current = dirty;

  const fetchProfile = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setLoading(true);
        const res = await fetch(`/api/profiles/${profileId}`);
        const data = await res.json();
        if (res.ok && data.success && data.profile) {
          const profile = data.profile;
          let cvData: CVData = { ...EMPTY_CV };
          if (profile.parsedProfileJson) {
            try {
              cvData = parseCv(profile.parsedProfileJson) ?? {
                ...EMPTY_CV,
                ...(JSON.parse(profile.parsedProfileJson) as Partial<CVData>),
              };
            } catch {
              setLoadError("This Base CV's saved data is corrupted and cannot be edited.");
              return;
            }
          }
          const next: WizardData = {
            ...cvData,
            profileName: profile.name,
            profileDescription: profile.description || "",
          };
          setWizardData(next);
          setCurrent(next);
          savedJson.current = null;
          setDirty(false);
          setVersion((v) => v + 1);
        } else {
          setLoadError(data.error || "Failed to fetch Base CV");
        }
      } catch {
        setLoadError("An error occurred while loading the Base CV");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [profileId],
  );

  useEffect(() => {
    void fetchProfile(false);
  }, [fetchProfile]);

  useDataSync(() => {
    if (!dirtyRef.current) void fetchProfile(true);
  });

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const handleChange = useCallback((d: WizardData) => {
    const json = JSON.stringify(d);
    latestJson.current = json;
    setCurrent(d);
    if (savedJson.current === null) savedJson.current = json;
    setDirty(json !== savedJson.current);
  }, []);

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
        setToast({ message: "Base CV saved", severity: "success" });
      } else {
        setToast({ message: data.error || "Failed to save Base CV", severity: "error" });
      }
    } catch {
      setToast({ message: "An error occurred during save", severity: "error" });
    } finally {
      setSaving(false);
    }
  };

  return {
    loading,
    saving,
    loadError,
    toast,
    setToast,
    dirty,
    version,
    current,
    wizardData,
    handleChange,
    handleSave,
  };
}
