import React, { useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  Mic,
  Volume2,
  X,
  ArrowLeft,
  Gavel,
  ListChecks,
  CalendarDays,
} from "lucide-react";
import { Seal, DeliveryPicker } from "./LiveBar";
import AmeenCapabilities from "@/components/ameen/AmeenCapabilities";
import { Button } from "@/components/ui/button";
import { useAmeen } from "@/lib/AmeenContext.jsx";
import { useLanguage } from "@/lib/LanguageContext";
import { ameenName } from "@/lib/ameenIdentity";
import { requestAmeenListening, setAmeenOpen } from "@/lib/ameenPanel";
import { cn } from "@/lib/utils";

const WELCOME_KEY = "lijan_ameen_welcomed";
// Doha is the institutional clock: the greeting and the time are always the institution's own.
const DOHA = "Asia/Qatar";

/**
 * AmeenWelcome — the first minute.
 *
 * «أمين» meets the reader once per session, before any queue: who they are, in what capacity,
 * for which committee, and one useful next step. He never opens the microphone on his own, and
 * he never reveals anything the server has not already authorized for this reader.
 *
 * On an action the emblem itself travels from here to the docked corner (one identity, one
 * transform, no ghost), and the SAME conversation opens — the sidebar row and the corner orb
 * lead to that same thread.
 */
export default function AmeenWelcome({
  name,
  capacity,
  organization,
  appointments = [],
}) {
  const navigate = useNavigate();
  const { t, lang } = useLanguage();
  const { actorId } = useAmeen();
  const location = useLocation();
  const storageKey = WELCOME_KEY + actorId;
  const reduceMotion = useReducedMotion();

  const emblemRef = useRef(null);
  const afterTravelRef = useRef(null);
  const [travel, setTravel] = useState(null);
  const [hidden, setHidden] = useState(() => {
    try {
      return sessionStorage.getItem(storageKey) === "1";
    } catch {
      return false;
    }
  });
  const [selectedId, setSelectedId] = useState(appointments[0]?.id ?? null);
  const selected =
    appointments.find((a) => a.id === selectedId) || appointments[0] || null;

  const { greeting, dohaTime } = useMemo(() => {
    let hour = 9;
    let time = "";
    try {
      hour = Number(
        new Intl.DateTimeFormat("en-GB", {
          timeZone: DOHA,
          hour: "2-digit",
          hour12: false,
        }).format(new Date()),
      );
      time = new Intl.DateTimeFormat(lang === "ar" ? "ar-QA" : "en-GB", {
        timeZone: DOHA,
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date());
    } catch {
      /* an engine without a time zone table simply shows no clock */
    }
    return {
      greeting:
        hour < 12
          ? t("صباح الخير", "Good morning")
          : t("مساء الخير", "Good evening"),
      dohaTime: time,
    };
  }, [lang, t]);

  if (hidden) return null;

  const dismiss = () => {
    try {
      sessionStorage.setItem(storageKey, "1");
    } catch {
      /* private modes may refuse storage: the card simply returns next visit */
    }
    setHidden(true);
  };

  // One identity travelling to its docked corner: measure both ends, move one element, then
  // hand off to the same conversation. Reduced motion opens immediately, without travel.
  const runTravel = (after) => {
    const src = emblemRef.current?.getBoundingClientRect();
    const dock = document
      .querySelector("[data-ameen-dock]")
      ?.getBoundingClientRect();
    if (reduceMotion || !src || !dock) {
      after();
      return;
    }
    const size = 60;
    afterTravelRef.current = after;
    setTravel({
      from: {
        left: src.left,
        top: src.top,
        width: src.width,
        height: src.height,
      },
      to: {
        left: dock.left + dock.width / 2 - size / 2,
        top: dock.top + dock.height / 2 - size / 2,
        width: size,
        height: size,
        scale: 1,
      },
    });
  };

  const finishTravel = () => {
    setTravel(null);
    const after = afterTravelRef.current;
    afterTravelRef.current = null;
    after?.();
  };

  const begin = (kind) =>
    runTravel(() => {
      const target = selected?.href || location.pathname;
      dismiss();
      requestAmeenListening(target, kind);
      if (selected) navigate(target);
      setAmeenOpen(true);
    });
  const talk = () => begin("call"),
    listen = () => begin("brief");
  return (
    <section
      className="raqeem-card overflow-hidden"
      dir={lang === "ar" ? "rtl" : "ltr"}
      aria-labelledby="ameen-welcome-title"
    >
      <div className="flex flex-col md:flex-row">
        {/* The welcoming face — the same mark that docks in the corner, at full presence. */}
        <div className="lj-welcome md:w-[30%] shrink-0">
          <div ref={emblemRef} className={cn("flex", travel && "invisible")}>
            <Seal />
          </div>
        </div>

        <div className="flex-1 min-w-0 p-5 md:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="ameen-welcome-title" className="ui-title text-foreground">
                {greeting}
                {name ? `، ${name}` : ""}
              </h2>
              <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                {t("أنا", "I am")}{" "}
                <span className="font-semibold text-foreground">
                  {ameenName(lang)}
                </span>
                {t(
                  " — أعمل من سجلات لجان™ التي تملك صلاحية الوصول إليها فقط.",
                  " — I work only from LIJAN™ records you are authorized to reach.",
                )}
              </p>
              <p className="ui-meta text-muted-foreground mt-1.5">
                {[capacity, organization].filter(Boolean).join(" — ") ||
                  t("بصفتك عضوًا في المنصة", "As a platform member")}
                {dohaTime && (
                  <>
                    <span className="mx-1.5 text-border">·</span>
                    {t("الدوحة", "Doha")} {dohaTime}
                  </>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => runTravel(dismiss)}
              aria-label={t("إخفاء الترحيب", "Dismiss welcome")}
              className="shrink-0 w-8 h-8 -mt-1 -me-1 rounded-control flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors sovereign-focus"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* The capacity is a choice, not an assumption: each appointment is a real committee
              the server returned for this reader, with its own institution and role. */}
          {appointments.length > 0 ? (
            <div className="space-y-2">
              <p className="ui-section text-foreground">
                {t("ما يستحق انتباهك الآن", "What deserves your attention now")}
              </p>
              <p className="text-xs text-muted-foreground">
                {t(
                  `اللجان المعروضة في حسابك ${appointments.length} — اختر اللجنة وسأعمل في سياقها.`,
                  `Your workspace lists ${appointments.length} committees — choose the committee and I will work in its scope.`,
                )}
              </p>
              <div className="flex flex-wrap gap-2 pt-0.5">
                {appointments.map((a) => {
                  const active = selected?.id === a.id;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => setSelectedId(a.id)}
                      aria-pressed={active}
                      className={cn(
                        "inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs border transition-colors sovereign-focus max-w-full",
                        active
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-card text-foreground border-border hover:border-primary/30",
                      )}
                    >
                      <Gavel className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{a.label}</span>
                      <span
                        className={cn(
                          "shrink-0",
                          active ? "opacity-80" : "text-muted-foreground",
                        )}
                      >
                        · {a.role}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground leading-relaxed">
              {t(
                "لم أجد تعيينًا نافذًا لك في لجنة بعد. يمكنني أن أشرح لك بواباتك، أو كيف تُنشئ بوابة منظمتك.",
                "I found no active committee appointment for you yet. I can explain your portals, or how to create your organization's portal.",
              )}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {lang === "ar" && <DeliveryPicker />}
            <Button onClick={talk} className="gap-2">
              <Mic className="w-4 h-4" />
              {t("تحدّث مع أمين", "Talk to Ameen")}
            </Button>
            <Button onClick={listen} variant="outline" className="gap-2">
              <Volume2 className="w-4 h-4" />
              {t("اطلب موجزي", "Request my brief")}
            </Button>
            {selected && (
              <>
                <Button
                  variant="ghost"
                  className="gap-1.5 text-primary"
                  onClick={() => navigate(`${selected.href}/actions`)}
                >
                  <ListChecks className="w-4 h-4" />
                  {t("المهام المفتوحة", "Open actions")}
                </Button>
                <Button
                  variant="ghost"
                  className="gap-1.5"
                  onClick={() => navigate(`${selected.href}/meetings`)}
                >
                  <CalendarDays className="w-4 h-4" />
                  {t("الاجتماعات", "Meetings")}
                  <ArrowLeft
                    className={cn(
                      "w-3.5 h-3.5",
                      lang === "ar" ? "" : "rotate-180",
                    )}
                  />
                </Button>
              </>
            )}
          </div>

          <p className="text-[11px] text-muted-foreground leading-relaxed">
            {t(
              "باختيار «تحدّث مع أمين» تسمح بمعالجة الصوت وموجز اللجنة عبر خدمة Base44 باستخدام رصيد المنصة. استخدم الكتابة للمعلومات الحساسة.",
              "Talk to Ameen starts a Base44 call using workspace credits and processes your audio and scoped brief. Type sensitive matters.",
            )}
          </p>

          {/* What he can actually do — every card opens a surface that exists. */}
          <div className="pt-1 border-t border-border/70">
            <AmeenCapabilities baseHref={selected?.href} className="pt-3" />
          </div>
        </div>
      </div>

      {travel && (
        <motion.div
          aria-hidden="true"
          className="fixed z-[70] pointer-events-none"
          initial={{
            ...travel.from,
            width: 60,
            height: 60,
            scale: 2,
            left: travel.from.left + 30,
            top: travel.from.top + 30,
          }}
          animate={travel.to}
          transition={{ duration: 0.7, ease: [0.32, 0.72, 0, 1] }}
          onAnimationComplete={finishTravel}
        >
          <Seal small />
        </motion.div>
      )}
    </section>
  );
}