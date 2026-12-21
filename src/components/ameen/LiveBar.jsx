import React, { useState } from "react";
import {
  Mic,
  MicOff,
  PhoneOff,
  Volume2,
  VolumeX,
  AudioLines,
} from "lucide-react";
import { useAmeen } from "@/lib/AmeenContext.jsx";
import AmeenEmblem from "./AmeenEmblem";
import "./live.css";
import { delivery, saveDelivery } from "@/lib/ameenDelivery";
export function DeliveryPicker() {
  const [value, set] = useState(delivery);
  React.useEffect(() => {
    const sync = () => set(delivery());
    window.addEventListener("lj-delivery", sync);
    return () => window.removeEventListener("lj-delivery", sync);
  }, []);
  return (
    <label className="flex flex-wrap items-center gap-2 text-xs" dir="rtl">
      أسلوب الحديث
      <select
        className="rounded-lg border border-border bg-background px-2 py-1.5 text-foreground text-sm"
        value={value}
        onChange={(e) => saveDelivery(e.target.value)}
      >
        <option value="formal">فصحى ميسّرة</option>
        <option value="gulf">خليجي هادئ</option>
        <option value="egypt">مصري طبيعي</option>
      </select>
    </label>
  );
}
export function Seal({ power = 0, mode = "astro", small = false }) {
  const { lang } = useAmeen();
  return (
    <span
      aria-hidden="true"
      className={"lj-seal " + mode + (small ? " tiny" : "")}
      style={{ "--glow": 1 + power * 0.12 }}
    >
      <span className="lj-gold" />
      <span className="lj-inner">
        <AmeenEmblem tone="inverse" size={small ? 18 : 27} />
        <b>{lang === "ar" ? "أمين" : "AMEEN"}</b>
      </span>
    </span>
  );
}
function reason(k, t) {
  switch (k) {
    case "permission":
      return t(
        "اسمح بالميكروفون من إعدادات الموقع. إن كنت في المعاينة، افتحها في تبويب مستقل.",
        "Allow the microphone in site settings. Open the preview in its own tab if needed.",
      );
    case "device":
      return t(
        "تحقق من توصيل الميكروفون وأنه متاح.",
        "Connect a microphone and check that it is available.",
      );
    case "private_only":
      return t(
        "هذا النطاق مقيّد. استخدم الكتابة حفاظًا على السرية.",
        "This scope is restricted. Please type privately.",
      );
    case "scope_changed":
      return t(
        "أعد فتح اللجنة للتحقق من صلاحياتك الحالية.",
        "Reopen this committee to verify current access.",
      );
    case "insufficient_credits":
    case "billing_user_unavailable":
      return t(
        "راجع رصيد الصوت مع مسؤول المنصة.",
        "Check voice credits with your administrator.",
      );
    case "model_disabled_by_workspace":
      return t(
        "الصوت غير مفعّل في مساحة العمل.",
        "Voice is disabled in this workspace.",
      );
    case "sign_in":
      return t(
        "المكالمة المباشرة تتطلب تسجيل الدخول.",
        "Sign in to start a live call.",
      );
    case "hidden":
    case "expired":
      return t(
        "توقّفت المكالمة. يمكنك بدء جلسة جديدة.",
        "Call ended. You can start a new session.",
      );
    case "unsupported":
      return t(
        "افتح لجان في متصفح حديث مع السماح بالميكروفون.",
        "Use a current browser and allow the microphone.",
      );
    default:
      return t(
        "تعذّر استمرار الاتصال الصوتي. حاول مجددًا أو استخدم الكتابة.",
        "Voice connection unavailable. Try again or use text.",
      );
  }
}
export default function LiveBar({ live, start, ready, readAloud }) {
  const { t, lang } = useAmeen();
  const [mode, setMode] = useState(() => {
    try {
      return localStorage.getItem("lj.ameen.design") || "astro";
    } catch {
      return "astro";
    }
  });
  const level = Math.max(live.input, live.output, readAloud ? 0.36 : 0);
  const state =
    live.phase === "connecting"
      ? t("جارٍ الاتصال…", "Connecting…")
      : live.on
        ? live.blocked
          ? t("فعّل السماعة", "Enable speaker")
          : live.talking
            ? t("أمين يتحدّث", "Speaking")
            : live.muted
              ? t("الميكروفون مغلق", "Mic muted")
              : t("أستمع إليك", "Listening")
        : readAloud
          ? t("أقرأ لك", "Reading")
          : t("صوت مباشر", "Live audio");
  return (
    <section className="lj-live" dir={lang === "ar" ? "rtl" : "ltr"}>
      <div className="lj-wave">
        <span role="status">{state}</span>
        <select
          aria-label={t("شكل أمين", "Appearance")}
          value={mode}
          onChange={(e) => {
            setMode(e.target.value);
            try {
              localStorage.setItem("lj.ameen.design", e.target.value);
            } catch {
              /* optional */
            }
          }}
        >
          <option value="astro">{t("الأسطرلاب الحي", "Astrolabe")}</option>
          <option value="pulse">{t("الحلقة النبضية", "Pulse ring")}</option>
          <option value="liquid">{t("الخط السائل", "Liquid line")}</option>
        </select>
        <svg
          className="lj-signal"
          aria-hidden="true"
          viewBox="0 0 400 80"
          preserveAspectRatio="none"
        >
          {[1, 2, 3].map((j) => (
            <path
              key={j}
              stroke={j === 1 ? "#ffda92" : "#e7a58d77"}
              fill="none"
              strokeWidth="1.4"
              d={Array.from({ length: 141 }, (_, i) => {
                const x = i / 140,
                  y =
                    40 +
                    Math.sin(x * 3.142) *
                      (4 + level * 32) *
                      Math.sin(28 * x + j * 0.5 + level * 7) *
                      Math.cos((mode === "liquid" ? 7 : 52) * x + j * 0.2);
                return (i ? "L" : "M") + x * 400 + " " + y;
              }).join(" ")}
            />
          ))}
        </svg>
        <Seal mode={mode} power={level} />
      </div>
      {live.on ? (
        <>
          <div className="lj-controls">
            <button onClick={() => live.stop()} className="lj-end">
              <PhoneOff />
              {t("إنهاء", "End")}
            </button>
            {live.phase === "active" && (
              <>
                <button onClick={live.mute}>
                  {live.muted ? <MicOff /> : <Mic />}
                  {live.muted ? t("تفعيل", "Unmute") : t("كتم", "Mute")}
                </button>
                <button onClick={live.toggleOutput}>
                  {live.quiet || live.blocked ? <VolumeX /> : <Volume2 />}
                  {live.blocked ? t("تشغيل", "Play") : t("السماعة", "Speaker")}
                </button>
              </>
            )}
          </div>
          <div className="lj-levels">
            {t("أنت", "You")}
            <meter min="0" max="1" value={live.input} />
            {t("أمين", "Ameen")}
            <meter min="0" max="1" value={live.output} />
          </div>
          {live.asOf && (
            <p>
              {t(
                "موجز عند بدء المكالمة، أعد الاتصال لتحديثه.",
                "Snapshot at call start. Reconnect for fresh records.",
              )}
            </p>
          )}
        </>
      ) : (
        <>
          <div className="lj-controls">
            {lang === "ar" && <DeliveryPicker />}
            <button onClick={start} disabled={!ready} className="lj-go">
              <AudioLines />
              {t("بدء محادثة صوتية", "Start live call")}
            </button>
          </div>
          <p>
            {t(
              "بالبدء تسمح بمعالجة الصوت وموجز نطاقك عبر خدمة Base44 باستخدام رصيد المنصة. اكتب المعلومات الحساسة.",
              "Starting uses Base44 credits and sends audio and a scoped brief for processing. Type sensitive matters.",
            )}
          </p>
        </>
      )}
      {live.error && <p role="alert">{reason(live.error, t)}</p>}
    </section>
  );
}
