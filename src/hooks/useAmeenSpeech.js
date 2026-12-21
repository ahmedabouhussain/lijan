import { spokenForm } from "@/lib/ameenSpoken";
import { activeSourceMode, sourceDisclosure } from "@/lib/ameenResponseContract";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

/** Markdown → speakable prose. Tables become "cell، cell"; markers disappear. */
export function toSpokenText(markdown, lang = "ar") {
  const cellSep = lang === "ar" ? "، " : ", ";
  let text = String(markdown ?? "");
  if (!text.trim()) return "";

  text = text.replace(/```[\s\S]*?```/g, " ");

  const lines = text
    .split(/\r?\n/)
    // Drop table separator rows: |---|---|
    .filter((line) => !/^\s*\|?[\s:|-]{3,}\|?\s*$/.test(line));

  text = lines
    .map((line) => {
      const trimmed = line.trim();
      if (/^\|.*\|$/.test(trimmed)) {
        return trimmed
          .replace(/^\||\|$/g, "")
          .split("|")
          .map((cell) => cell.trim())
          .filter(Boolean)
          .join(cellSep);
      }
      return trimmed;
    })
    .join("\n");

  text = text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_~`>#]+/g, " ")
    .replace(/^\s*[-•]\s+/gm, " ")
    .replace(/[ \t]+/g, " ")
    .trim();

  return spokenForm(text, lang);
}
export function rankedVoices(lang) {
  const male =
    /\b(Hamed|Hamdan|Salem|Moaz|Hassan|Naayf|Hamed|Shakir|Mazin|Abdullah|Taim|Omar|Tarik|Raed|Majed|Maged|David|Guy|Ryan|George|Daniel|Mark|James|Alex|Male)\b/i;
  const score = (v) =>
    Number(male.test(v.name)) * 100 +
    Number(/natural|neural|premium|enhanced/i.test(v.name)) * 20 +
    Number(/(qa|sa|ae|eg)$/i.test(v.lang)) * 8 +
    Number(v.default);
  return (window.speechSynthesis?.getVoices?.() || [])
    .filter(
      (v) =>
        v.lang?.toLowerCase().split(/[-_]/)[0] === lang &&
        v.localService !== false,
    )
    .sort((a, b) => score(b) - score(a));
}
export default function useAmeenSpeech() {
  const supported = typeof window !== "undefined" && !!window.speechSynthesis;
  const [speaking, setSpeaking] = useState(false),
    [paused, setPaused] = useState(false),
    [error, setError] = useState(false);
  const [voices, refresh] = useState([]),
    run = useRef(0),
    timer = useRef(),
    utter = useRef(null);
  const stop = useCallback(() => {
    run.current++;
    clearTimeout(timer.current);
    if (utter.current) {
      utter.current = null;
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
    setPaused(false);
    setError(false);
  }, []);
  // A real pause of the utterance in flight — not a restart dressed up as one. The queued
  // chunks simply wait, because `onend` never fires while the engine is paused.
  const pause = useCallback(() => {
    if (!supported) return false;
    window.speechSynthesis.pause();
    setPaused(true);
    return true;
  }, [supported]);
  const resume = useCallback(() => {
    if (!supported) return false;
    window.speechSynthesis.resume();
    setPaused(false);
    return true;
  }, [supported]);
  useEffect(() => {
    if (!supported) return;
    const sync = () => refresh([...rankedVoices("ar"), ...rankedVoices("en")]);
    sync();
    window.speechSynthesis.addEventListener?.("voiceschanged", sync);
    const hide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.speechSynthesis.removeEventListener?.("voiceschanged", sync);
      document.removeEventListener("visibilitychange", hide);
      stop();
    };
  }, [supported, stop]);
  const speak = useCallback(
    (text, lang = "ar", chosen = "") => {
      stop();
      if (!supported) return false;
      const id = run.current,
        spoken = toSpokenText(text, lang);
      if (!spoken) return false;
      // A standalone voice session carries the source disclosure BEFORE its figures — the badge
      // on screen is not visible to a listener, so the disclosure travels with the audio.
      const disclosure = toSpokenText(
        sourceDisclosure(activeSourceMode(), lang) || "",
        lang,
      );
      const body =
        disclosure && !spoken.includes(disclosure)
          ? `${disclosure}. ${spoken}`
          : spoken;
      const queue = [];
      for (const phrase of body.split(/[،,]+/)) {
        let line = "";
        for (const word of phrase.trim().split(/\s+/)) {
          if (line.length + word.length > 164) {
            queue.push(line);
            line = "";
          }
          line = (line + " " + word).trim();
        }
        if (line) queue.push(line);
      }
      const next = (retry = true) => {
        if (run.current !== id) return;
        if (!queue.length) {
          utter.current = null;
          setSpeaking(false);
          return;
        }
        const list = rankedVoices(lang),
          voice = list.find((v) => v.voiceURI === chosen) || list[0];
        if (!voice) {
          if (retry) {
            timer.current = setTimeout(() => next(false), 700);
            return;
          }
          setSpeaking(false);
          setError(true);
          return;
        }
        const part = queue.shift(),
          u = new SpeechSynthesisUtterance(part);
        utter.current = u;
        u.voice = voice;
        u.lang = voice.lang;
        u.rate = lang === "ar" ? 0.92 : 0.98;
        u.pitch = 1;
        u.onend = () => {
          if (id === run.current)
            timer.current = setTimeout(next, lang === "ar" ? 205 : 145);
        };
        u.onerror = () => {
          if (id === run.current) {
            setError(true);
            setSpeaking(false);
            utter.current = null;
          }
        };
        window.speechSynthesis.speak(u);
      };
      setSpeaking(true);
      next();
      return true;
    },
    [stop, supported],
  );
  return useMemo(
    () => ({ supported, speaking, paused, error, voices, stop, speak, pause, resume }),
    [supported, speaking, paused, error, voices, stop, speak, pause, resume],
  );
}