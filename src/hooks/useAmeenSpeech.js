// LIJAN™ — «أمين» speaks.
//
// The voice is the browser's own speech engine: immediate, free, and it works without a
// network call, so a committee room with no internet still hears him. The reply is cleaned
// of markdown first — a table read aloud as pipes and asterisks is noise, not a briefing.
//
// The language comes from the text itself, so an Arabic reply is spoken in Arabic even on an
// English interface. If the device has no Arabic voice, the engine falls back to its default
// rather than staying silent, and the panel still shows the full written reply.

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
    .replace(/\s+/g, " ")
    .trim();

  return text;
}

/** Sentence-sized pieces: long text is queued, so it can be interrupted mid-reply. */
function chunk(text, max = 220) {
  const parts = text.split(/(?<=[.!?؟؛:])\s+/);
  const out = [];
  let current = "";
  for (const part of parts) {
    if (current && (current.length + part.length + 1) > max) {
      out.push(current);
      current = part;
    } else {
      current = current ? `${current} ${part}` : part;
    }
  }
  if (current) out.push(current);
  return out.filter(Boolean);
}

/** Prefer a Gulf Arabic voice, then any Arabic voice, then any English voice. */
function pickVoice(lang) {
  const list = window.speechSynthesis?.getVoices?.() || [];
  if (!list.length) return null;
  if (lang === "ar") {
    return (
      list.find((v) => /^ar(-|_)?qa/i.test(v.lang || "")) ||
      list.find((v) => /^ar(-|_)?sa/i.test(v.lang || "")) ||
      list.find((v) => /^ar/i.test(v.lang || "")) ||
      null
    );
  }
  return (
    list.find((v) => /^en(-|_)?gb/i.test(v.lang || "")) ||
    list.find((v) => /^en/i.test(v.lang || "")) ||
    null
  );
}

export default function useAmeenSpeech() {
  const supported = useMemo(
    () => typeof window !== "undefined" && typeof window.speechSynthesis !== "undefined",
    []
  );
  const [speaking, setSpeaking] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (supported) window.speechSynthesis.cancel();
    };
  }, [supported]);

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [supported]);

  const speak = useCallback(
    (text, lang = "ar") => {
      if (!supported) return false;
      const body = toSpokenText(text, lang);
      if (!body) return false;

      // One voice at a time: a new reply replaces the one being read.
      window.speechSynthesis.cancel();

      const voice = pickVoice(lang);
      const pieces = chunk(body);
      const done = () => {
        if (mountedRef.current) setSpeaking(false);
      };

      pieces.forEach((piece, index) => {
        const utterance = new SpeechSynthesisUtterance(piece);
        utterance.lang = voice?.lang || (lang === "ar" ? "ar-SA" : "en-US");
        if (voice) utterance.voice = voice;
        utterance.rate = lang === "ar" ? 0.95 : 1;
        utterance.pitch = 1;
        if (index === pieces.length - 1) {
          utterance.onend = done;
          utterance.onerror = done;
        }
        window.speechSynthesis.speak(utterance);
      });

      setSpeaking(true);
      return true;
    },
    [supported]
  );

  return useMemo(() => ({ supported, speaking, speak, stop }), [supported, speaking, speak, stop]);
}