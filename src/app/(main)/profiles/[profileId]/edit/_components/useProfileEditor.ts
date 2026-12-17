"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CVData } from "@/lib/types";
import { parseCv } from "@/lib/cv/mutations";
import { useDataSync } from "@/lib/hooks/useDataSync";
import type { WizardData } from "@/components/cv/CVWizard";
import type { ToastState } from "@/components/cv/Toast";

/* --------- Defaults --------- */

const DIRTY_DEBOUNCE_MS = 250;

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
  const lastFetchedSig = useRef<string | null>(null);
  const dirtyRef = useRef(false);
  dirtyRef.current = dirty;
  const fetchAbortRef = useRef<AbortController | null>(null);
  const changeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchProfile = useCallback(
    async (silent = false) => {
      fetchAbortRef.current?.abort();
      const controller = new AbortController();
      fetchAbortRef.current = controller;

      try {
        if (!silent) {
          setLoading(true);
          setLoadError(null);
        }
        const res = await fetch(`/api/profiles/${profileId}`, { signal: controller.signal });
        const data = await res.json().catch(() => ({}));
        if (controller.signal.aborted) return;

        if (res.ok && data.success && data.profile) {
          if (silent && dirtyRef.current) return;

          const profile = data.profile;
          let cvData: CVData = { ...EMPTY_CV };
          if (profile.parsedProfileJson) {
            const parsed = parseCv(profile.parsedProfileJson);
            if (parsed) {
              cvData = parsed;
            } else {
              try {
                cvData = {
                  ...EMPTY_CV,
                  ...(JSON.parse(profile.parsedProfileJson) as Partial<CVData>),
                };
              } catch {
                if (!silent) {
                  setLoadError("This Base CV's saved data is corrupted and cannot be edited.");
                }
                return;
              }
            }
          }
          const next: WizardData = {
            ...cvData,
            profileName: profile.name,
            profileDescription: profile.description || "",
          };
          const sig = JSON.stringify(next);
          // Skip remounting CVWizard on SSE self-echo right after our own save.
          if (silent && (sig === lastFetchedSig.current || sig === savedJson.current)) {
            return;
          }
          lastFetchedSig.current = sig;
          savedJson.current = sig;
          setWizardData(next);
          setCurrent(next);
          setDirty(false);
          setVersion((v) => v + 1);
        } else if (!silent) {
          setLoadError(data.error || "Failed to fetch Base CV");
        }
      } catch {
        if (!controller.signal.aborted && !silent) {
          setLoadError("An error occurred while loading the Base CV");
        }
      } finally {
        if (!controller.signal.aborted && !silent) setLoading(false);
      }
    },
    [profileId],
  );

  useEffect(() => {
    lastFetchedSig.current = null;
    savedJson.current = null;
    latestJson.current = null;
    void fetchProfile(false);
    return () => {
      fetchAbortRef.current?.abort();
      if (changeTimerRef.current) {
        clearTimeout(changeTimerRef.current);
        changeTimerRef.current = null;
      }
    };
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
    if (changeTimerRef.current) clearTimeout(changeTimerRef.current);
    changeTimerRef.current = setTimeout(() => {
      changeTimerRef.current = null;
      const json = JSON.stringify(d);
      latestJson.current = json;
      setCurrent(d);
      if (savedJson.current === null) savedJson.current = json;
      setDirty(json !== savedJson.current);
    }, DIRTY_DEBOUNCE_MS);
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
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        const serialized = JSON.stringify(updatedData);
        savedJson.current = serialized;
        lastFetchedSig.current = serialized;
        setCurrent(updatedData);
        setDirty(latestJson.current !== null && latestJson.current !== serialized);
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
    refetch: () => void fetchProfile(false),
    handleChange,
    handleSave,
  };
}
