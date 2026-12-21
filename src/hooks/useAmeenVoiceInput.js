// Optional browser dictation may be remote. The panel discloses this before use.
// The turn is dispatched EXACTLY ONCE. Browsers fire `end`, `result` and `error` in orders
// that are not consistent across engines; a turn id guards the dispatch so a completed
// question never needs a second click on Send.

import { delivery } from "@/lib/ameenDelivery";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

function getRecognition() {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export default function useAmeenVoiceInput({ lang = "ar", onFinal } = {}) {
  const Recognition = useMemo(() => getRecognition(), []);
  const supported = Boolean(Recognition);

  const [state, setState] = useState(supported ? "idle" : "unsupported");
  const [interim, setInterim] = useState("");

  const recognitionRef = useRef(null);
  const finalRef = useRef("");
  const interimRef = useRef("");
  const dispatchedRef = useRef(false);
  const onFinalRef = useRef(onFinal);
  onFinalRef.current = onFinal;

  const teardown = useCallback(() => {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    if (!recognition) return;
    try {
      recognition.onresult = null;
      recognition.onend = null;
      recognition.onerror = null;
      recognition.abort();
    } catch {
      /* already stopped */
    }
  }, []);

  const stop = useCallback(() => {
    teardown();
    interimRef.current = "";
    setInterim("");
    setState((prev) => (prev === "denied" ? prev : "idle"));
  }, [teardown]);

  const start = useCallback(() => {
    if (!Recognition) {
      setState("unsupported");
      return false;
    }
    if (recognitionRef.current) return true;

    finalRef.current = "";
    interimRef.current = "";
    dispatchedRef.current = false;
    setInterim("");

    const recognition = new Recognition();
    recognition.lang =
      lang === "ar"
        ? { egypt: "ar-EG", gulf: "ar-QA", formal: "ar-SA" }[delivery()] ||
          "ar-SA"
        : "en-US";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      let pending = "";
      finalRef.current = "";
      for (let i = 0; i < event.results.length; i += 1) {
        const result = event.results[i];
        const text = result[0]?.transcript || "";
        if (result.isFinal) {
          finalRef.current = `${finalRef.current} ${text}`.trim();
        } else {
          pending = `${pending} ${text}`.trim();
        }
      }
      interimRef.current = pending;
      setInterim(pending);
    };

    recognition.onerror = (event) => {
      const code = event?.error || "error";
      const denied = code === "not-allowed" || code === "service-not-allowed";
      // A failed turn never submits a fragment: some engines still fire `end` after `error`.
      dispatchedRef.current = true;
      teardown();
      interimRef.current = "";
      setInterim("");
      setState(denied ? "denied" : "error");
    };

    recognition.onend = () => {
      // The engine's final transcript, or the captured interim when it ended without one —
      // a complete spoken question is not thrown away because the engine closed early.
      const text = [finalRef.current, interimRef.current]
        .filter(Boolean)
        .join(" ")
        .trim();
      teardown();
      interimRef.current = "";
      setInterim("");
      setState((prev) =>
        prev === "denied" || prev === "error" ? prev : "idle",
      );
      if (!text || dispatchedRef.current) return;
      dispatchedRef.current = true;
      onFinalRef.current?.(text);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setState("listening");
      return true;
    } catch {
      teardown();
      setState("error");
      return false;
    }
  }, [Recognition, lang, teardown]);

  // A closed panel, a changed scope or a sign-out never leaves a live microphone behind.
  useEffect(() => {
    const hide = () => {
      if (document.hidden && recognitionRef.current) stop();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      teardown();
    };
  }, [stop, teardown]);

  return useMemo(
    () => ({
      supported,
      state,
      interim,
      start,
      stop,
      listening: state === "listening",
    }),
    [supported, state, interim, start, stop],
  );
}
