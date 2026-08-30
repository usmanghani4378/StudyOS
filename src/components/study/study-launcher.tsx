"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

import { StartSessionDialog, type SessionPrefill } from "@/components/study/start-session-dialog";

/**
 * One global "Start studying" dialog, mounted once in the app shell. Any
 * surface can open it with prefilled academic context — Today, a task, a
 * topic, a subject — and every path converges on the same engine.
 */

const LauncherContext = createContext<{ open: (prefill?: SessionPrefill) => void }>({
  open: () => {},
});

export function useStudyLauncher() {
  return useContext(LauncherContext);
}

export function StudyLauncherProvider({ children }: { children: ReactNode }) {
  const [prefill, setPrefill] = useState<SessionPrefill | null>(null);
  const [open, setOpen] = useState(false);

  const launcher = useMemo(
    () => ({
      open(next: SessionPrefill = {}) {
        setPrefill(next);
        setOpen(true);
      },
    }),
    [],
  );

  const handleOpenChange = useCallback((next: boolean) => {
    setOpen(next);
    if (!next) setPrefill(null);
  }, []);

  return (
    <LauncherContext.Provider value={launcher}>
      {children}
      <StartSessionDialog open={open} prefill={prefill} onOpenChange={handleOpenChange} />
    </LauncherContext.Provider>
  );
}
