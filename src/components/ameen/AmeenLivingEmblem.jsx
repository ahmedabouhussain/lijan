import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import AmeenEmblem from "@/components/ameen/AmeenEmblem";
import { cn } from "@/lib/utils";

/**
 * AmeenLivingEmblem — the living institutional mark.
 *
 * One identity, driven only by REAL state: nothing here animates a process that is not
 * actually happening. `level` is the measured audio level (0–1) when one is available; when
 * it is not, the speaking indicator is a state, never a fabricated waveform.
 *
 * The signature state is `writing`: a golden pen emerges over a small ivory document and
 * travels along its lines — right-to-left in Arabic, left-to-right in English — leaving the
 * stroke behind it. It is drawn in vectors and honours reduced-motion preferences.
 */

const SIZES = { compact: 40, inline: 64, expanded: 150 };

const WRITING = ["writing", "drafting_minutes", "preparing_report"];
const BUSY = [
  "understanding", "thinking", "searching", "retrieving",
  "reading_document", "comparing_records", "analysing",
];

export default function AmeenLivingEmblem({
  state = "idle",
  variant = "inline",
  level = 0,
  lang = "ar",
  className,
  label,
}) {
  const reduce = useReducedMotion();
  const size = SIZES[variant] || SIZES.inline;
  const writing = WRITING.includes(state);
  const busy = BUSY.includes(state);
  const listening = state === "listening";
  const speaking = state === "speaking";
  const rtl = lang === "ar";
  const amplitude = Math.max(0, Math.min(1, Number(level) || 0));

  const spin = reduce ? 0 : busy ? 5 : writing ? 14 : 26;
  const breathe = reduce || busy || writing ? 1 : [1, 1.035, 1];

  // The document's lines, and the pen's travel across them (start → end per line).
  const lines = variant === "compact" ? [42, 56, 70] : [40, 52, 64, 76];
  const startX = rtl ? 70 : 30;
  const endX = rtl ? 30 : 70;

  const penTimes = [];
  const penX = [];
  const penY = [];
  lines.forEach((y, i) => {
    const from = i / lines.length;
    penTimes.push(from, from + 0.42 / lines.length);
    penX.push(startX, endX);
    penY.push(y, y);
  });
  penTimes.push(1);
  penX.push(startX);
  penY.push(lines[0]);

  const bars = [0.45, 0.8, 0.6, 0.95, 0.5];

  return (
    <div
      className={cn("relative inline-flex items-center justify-center shrink-0", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={label || state}
    >
      {/* Orbital instrument — one slow turn, faster only while he is actually working. */}
      <motion.svg
        viewBox="0 0 100 100"
        className="absolute inset-0 w-full h-full"
        aria-hidden="true"
        animate={spin ? { rotate: 360 } : { rotate: 0 }}
        transition={spin ? { duration: spin, repeat: Infinity, ease: "linear" } : { duration: 0 }}
      >
        <ellipse cx="50" cy="50" rx="47" ry="30" fill="none" strokeWidth="0.7" className="stroke-accent opacity-40" />
        <ellipse cx="50" cy="50" rx="30" ry="47" fill="none" strokeWidth="0.7" className="stroke-accent opacity-25" />
        <circle cx="50" cy="4" r="1.5" className="fill-accent opacity-70" />
      </motion.svg>

      {/* Completion flash — once, then idle. */}
      {state === "completed" && !reduce && (
        <motion.span
          aria-hidden="true"
          className="absolute inset-0 rounded-full border-2 border-accent/50"
          initial={{ scale: 0.7, opacity: 0.8 }}
          animate={{ scale: 1.25, opacity: 0 }}
          transition={{ duration: 0.9, ease: "easeOut" }}
        />
      )}

      {/* The mark itself. */}
      <motion.div
        animate={reduce ? undefined : { scale: breathe }}
        transition={Array.isArray(breathe) ? { duration: 4, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }}
        className={cn("relative z-10", writing && "opacity-40")}
      >
        <AmeenEmblem size={Math.round(size * 0.62)} tone="solid" />
      </motion.div>

      {/* ── Signature writing: pen over an ivory document, RTL in Arabic. ── */}
      {writing && (
        <motion.svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full z-20"
          aria-hidden="true"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
        >
          <rect x="24" y="26" width="52" height="60" rx="2.5" fill="currentColor" className="text-card" />
          <rect x="24" y="26" width="52" height="60" rx="2.5" fill="none" strokeWidth="0.6" className="stroke-border" />
          {lines.map((y, i) => (
            <motion.path
              key={y}
              d={`M ${startX} ${y} L ${endX} ${y}`}
              fill="none"
              strokeWidth="1"
              strokeLinecap="round"
              className="stroke-accent"
              initial={{ pathLength: reduce ? 1 : 0, opacity: 0.9 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: reduce ? 0 : 0.25 + i * 0.55, duration: reduce ? 0 : 0.45, ease: "easeInOut" }}
            />
          ))}
          {!reduce && (
            <motion.g
              initial={{ x: startX, y: lines[0], rotate: rtl ? 18 : -18 }}
              animate={{ x: penX, y: penY }}
              transition={{ duration: lines.length * 0.55, times: penTimes, ease: "easeInOut" }}
            >
              {/* A fine golden pen, nib at the origin. */}
              <path d="M0 0 L2.4 2.4 L-7 13 L-9.4 10.6 Z" className="fill-accent" />
              <circle cx="0" cy="0" r="0.9" className="fill-primary" />
            </motion.g>
          )}
        </motion.svg>
      )}

      {/* Measured audio — input or output. Never a decorative wave. */}
      {(listening || speaking) && (
        <div className="absolute inset-0 flex items-center justify-center gap-[3px] z-20" aria-hidden="true">
          {bars.map((b, i) => (
            <motion.span
              key={i}
              className={cn("w-[2px] rounded-full", speaking ? "bg-accent" : "bg-primary/70")}
              animate={
                reduce
                  ? { height: size * 0.12 }
                  : { height: [size * 0.08, size * (0.1 + b * amplitude * 0.32), size * 0.08] }
              }
              transition={{ duration: 0.55 + i * 0.07, repeat: Infinity, ease: "easeInOut" }}
            />
          ))}
        </div>
      )}

      {/* Error: a calm, honest ring — never a broken identity. */}
      {state === "error" && (
        <span aria-hidden="true" className="absolute inset-0 rounded-full border border-destructive/40" />
      )}
    </div>
  );
}