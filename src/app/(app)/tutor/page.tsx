import type { Metadata } from "next";

import { PageHeader } from "@/components/shell/page-header";
import { TutorPanel } from "@/components/tutor/tutor-panel";
import { tutorNav } from "@/lib/navigation";
import { isTutorConfigured, tutorModel } from "@/lib/tutor";

export const metadata: Metadata = {
  title: tutorNav.label,
};

/**
 * The tutor route. One question, one streaming answer, nothing stored.
 * Without GEMINI_API_KEY the page renders setup steps instead of a
 * composer — the surface ships inert rather than broken (ADR-023).
 */
export default function TutorPage() {
  const configured = isTutorConfigured();

  return (
    <div className="mx-auto w-full max-w-[720px] px-5 py-10 sm:px-8">
      <PageHeader item={tutorNav} />

      {configured ? (
        <TutorPanel />
      ) : (
        <div className="border-rule border-t pt-8">
          <p className="text-ink-700 max-w-[60ch] text-sm leading-6">
            The tutor is off. It answers physics derivations, mathematics limits, and Python
            questions by streaming from Google&apos;s Gemini API under your own key — StudyOS sends
            it exactly what you type and stores nothing.
          </p>
          <ol className="mt-6 space-y-3.5">
            <li className="border-rule bg-paper-raised rounded-xs border px-3.5 py-2.5 text-[13px] leading-6">
              <span className="num text-ink-500 mr-2">1</span>
              <span className="text-ink-800">
                Create a key at{" "}
                <span className="num text-accent-700 text-xs">aistudio.google.com/apikey</span> —
                the free tier is enough for study use.
              </span>
            </li>
            <li className="border-rule bg-paper-raised rounded-xs border px-3.5 py-2.5 text-[13px] leading-6">
              <span className="num text-ink-500 mr-2">2</span>
              <span className="text-ink-800">
                Put it in <span className="num text-ink-900 text-xs">.env</span> as{" "}
                <span className="num text-ink-900 text-xs">GEMINI_API_KEY=...</span> — the shape is
                shown in <span className="num text-ink-900 text-xs">.env.example</span>.
              </span>
            </li>
            <li className="border-rule bg-paper-raised rounded-xs border px-3.5 py-2.5 text-[13px] leading-6">
              <span className="num text-ink-500 mr-2">3</span>
              <span className="text-ink-800">Restart the app and come back to this page.</span>
            </li>
          </ol>
        </div>
      )}

      <p className="text-ink-500 border-rule mt-8 border-t pt-4 text-xs leading-5">
        {configured
          ? "Questions and answers travel to Google's Gemini API under your key; conversations live only in this tab. Everything else in StudyOS stays on this machine."
          : "Everything in StudyOS stays in one local SQLite file. The tutor is the single exception, and only once you turn it on."}
        {configured && ` Model: ${tutorModel()}.`}
      </p>
    </div>
  );
}
