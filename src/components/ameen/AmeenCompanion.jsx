import React from "react";
import { Mic, MessageSquare } from "lucide-react";
import AmeenLivingEmblem from "@/components/ameen/AmeenLivingEmblem";
import { Button } from "@/components/ui/button";
import { useAmeen } from "@/lib/AmeenContext";
import { useLanguage } from "@/lib/LanguageContext";
import { ameenName } from "@/lib/ameenIdentity";
import { useAmeenOpen, requestAmeenListening } from "@/lib/ameenPanel";
import { sourceBadge } from "@/lib/ameenResponseContract";
import { cn } from "@/lib/utils";

/**
 * AmeenCompanion — the compact in-workspace presence.
 *
 * A single slim row inside the committee workspace: the same mark, the same name, the scope he
 * is reading in right now, and two ways to reach the SAME conversation that the corner orb and
 * the sidebar row open. It is a trigger only — it never mounts a panel, a microphone or a voice
 * of its own, so one reader can never end up with two assistants.
 */
export default function AmeenCompanion({ className }) {
  const { t, lang } = useLanguage();
  const { contextPath, contextPathEn, isDemo } = useAmeen();
  const [, setOpen] = useAmeenOpen();
  const name = ameenName(lang);
  // The server states the context path as an object ({parts, role_label, …}), never as a
  // string: it is joined here, exactly as the panel does, and never rendered as a child.
  const path = (lang === "ar" ? contextPath : contextPathEn) || contextPath;
  const scope = (path?.parts || []).join(lang === "ar" ? " ← " : " → ");

  return (
    <div
      className={cn(
        "flex items-center gap-2.5 rounded-full border border-border bg-card px-2.5 py-1.5 shadow-elevation-1",
        className
      )}
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      <AmeenLivingEmblem variant="compact" state="idle" lang={lang} />
      <div className="min-w-0 hidden sm:block">
        <p className="text-xs font-semibold text-foreground leading-tight">{name}</p>
        <p className="text-[11px] text-muted-foreground leading-tight truncate max-w-[220px]">
          {scope || t("يرافقك في هذه اللجنة", "With you in this committee")}
        </p>
      </div>

      {/* The source badge is permanent, never a hint: illustrative content is named where the
          assistant is named. */}
      {isDemo && (
        <span className="shrink-0 rounded-full bg-accent/15 text-accent px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap">
          {sourceBadge("explore", lang)}
        </span>
      )}

      <Button
        size="sm"
        variant="ghost"
        className="gap-1.5 shrink-0"
        onClick={() => setOpen(true)}
        title={t(`اسأل ${name}`, `Ask ${name}`)}
      >
        <MessageSquare className="w-4 h-4" />
        <span className="hidden sm:inline">{t("اسأل", "Ask")}</span>
      </Button>

      <Button
        size="sm"
        variant="outline"
        className="gap-1.5 shrink-0"
        onClick={() => requestAmeenListening()}
        title={t(`تحدّث مع ${name}`, `Talk to ${name}`)}
        aria-label={t(`تحدّث مع ${name}`, `Talk to ${name}`)}
      >
        <Mic className="w-4 h-4" />
        <span className="hidden md:inline">{t("تحدّث", "Talk")}</span>
      </Button>
    </div>
  );
}