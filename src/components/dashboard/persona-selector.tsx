"use client";

import React, { useState } from "react";
import { ArrowLeft, Check, Eye, Loader2, UserCheck } from "lucide-react";
import { PERSONA_LIST, PERSONA_PROFILES } from "@/lib/ape/personas";
import type { PersonaKey } from "@/lib/ape/types";
import type { BharatLang } from "@/lib/i18n/bharat";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PersonaSelectorProps {
  activePersonaKey: PersonaKey;
  lang: BharatLang;
  isPersonaPreview: boolean;
  onSelectPersona: (key: Exclude<PersonaKey, "custom">) => void;
}

export const PersonaSelector = React.memo(function PersonaSelector({
  activePersonaKey,
  lang,
  isPersonaPreview,
  onSelectPersona,
}: PersonaSelectorProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2DDD0] bg-[#FBF9F4] px-4 py-2.5">
      <div className="flex items-center gap-2 text-xs font-semibold text-[#071914]">
        <UserCheck className="w-4 h-4 text-[#9C7D36]" />
        <span>{lang === "hi" ? "प्रोफ़ाइल:" : "Persona:"}</span>
        {isPersonaPreview && (
          <span className="rounded-full bg-[#FDF6E7] border border-[#E7D5A5] px-2 py-0.5 text-[10px] font-mono font-semibold text-[#8A6A1E]">
            {lang === "hi" ? "प्रीव्यू" : "Preview"}
          </span>
        )}
      </div>
      <div
        className="flex flex-wrap gap-1.5"
        role="group"
        aria-label="Fictional customer personas"
      >
        {PERSONA_LIST.map((p) => {
          const active = activePersonaKey === p.key;
          return (
            <button
              key={p.key}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectPersona(p.key)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer",
                active
                  ? "bg-[#071914] text-[#D6B975]"
                  : "bg-[#F5F2E9] text-[#52615B] hover:bg-[#EAE5D9] hover:text-[#071914]"
              )}
            >
              {lang === "hi" ? p.nameHi.split(" ")[0] : p.name.split(" ")[0]}
            </button>
          );
        })}
      </div>
    </div>
  );
});

interface PreviewModeBannerProps {
  personaKey: PersonaKey;
  previewKind: "persona" | "scenario" | null;
  lang: BharatLang;
  isApplying: boolean;
  onReturnToMyWorkspace: () => void;
  onApplyToCloud: () => Promise<{ ok: boolean; message: string }>;
}

export const PreviewModeBanner = React.memo(function PreviewModeBanner({
  personaKey,
  previewKind,
  lang,
  isApplying,
  onReturnToMyWorkspace,
  onApplyToCloud,
}: PreviewModeBannerProps) {
  const [confirming, setConfirming] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const persona =
    personaKey in PERSONA_PROFILES
      ? PERSONA_PROFILES[personaKey as keyof typeof PERSONA_PROFILES]
      : PERSONA_PROFILES.rahul;

  const hi = lang === "hi";
  const label =
    previewKind === "scenario"
      ? hi
        ? "काल्पनिक परिदृश्य प्रीव्यू"
        : "Fictional Scenario Preview"
      : hi
      ? `काल्पनिक प्रोफ़ाइल प्रीव्यू · ${persona.nameHi}`
      : `Fictional Persona Preview · ${persona.name} (${persona.role})`;

  async function handleConfirmApply() {
    const res = await onApplyToCloud();
    setConfirming(false);
    if (!res.ok) {
      setStatusMsg(res.message);
    }
  }

  return (
    <div
      role="status"
      className="rounded-2xl border border-[#E7D5A5] bg-[#FDF6E7] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#5E4713]"
    >
      <div className="flex items-start gap-2.5">
        <Eye className="w-4 h-4 shrink-0 mt-0.5 text-[#9C7D36]" />
        <div>
          <strong className="block font-semibold text-[#071914]">
            {label}
          </strong>
          <span>
            {hi
              ? "आपका सहेजा गया क्लाउड डेटा पूरी तरह सुरक्षित है। कोई डेटाबेस बदलाव नहीं हुआ है।"
              : "Your saved cloud workspace is safely preserved. Exploring personas creates zero database changes."}
          </span>
          {statusMsg && (
            <span className="block mt-1 text-[#9F3C28] font-medium">
              {statusMsg}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {!confirming ? (
          <>
            <Button
              type="button"
              size="sm"
              onClick={onReturnToMyWorkspace}
              className="bg-[#071914] hover:bg-[#103D30] text-[#F5F2E9]"
            >
              <ArrowLeft className="w-3.5 h-3.5 mr-1.5 text-[#D6B975]" />
              {hi ? "मेरे कार्यक्षेत्र पर लौटें" : "Return to My Workspace"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setConfirming(true)}
              className="border-[#D6B975] bg-white text-[#071914] hover:bg-[#FBF9F4]"
            >
              {hi ? "क्लाउड पर लागू करें" : "Apply template to my workspace"}
            </Button>
          </>
        ) : (
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-white border border-[#E7D5A5] px-3 py-1.5">
            <span className="font-medium text-[#071914]">
              {hi
                ? "अपना सक्रिय क्लाउड चक्र बदलें?"
                : "Replace your active saved cycle?"}
            </span>
            <Button
              type="button"
              size="sm"
              disabled={isApplying}
              onClick={() => void handleConfirmApply()}
              className="bg-[#103D30] hover:bg-[#071914] text-white h-7 px-2.5 text-[11px]"
            >
              {isApplying ? (
                <Loader2 className="w-3 h-3 animate-spin mr-1" />
              ) : (
                <Check className="w-3 h-3 mr-1" />
              )}
              {hi ? "हां, लागू करें" : "Yes, apply"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isApplying}
              onClick={() => setConfirming(false)}
              className="h-7 px-2.5 text-[11px]"
            >
              {hi ? "रद्द करें" : "Cancel"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
});
