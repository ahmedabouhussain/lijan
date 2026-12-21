// LIJAN™ — the ONE assistant panel.
//
// «أمين» has several entry points (the sidebar row, the corner orb, a contextual prompt) but
// exactly ONE expanded surface and one audio owner. Every entry point writes to this store;
// only the single host renders the panel. Two copies of the panel would mean two microphones,
// two voices and two threads for one reader.

import { useSyncExternalStore } from "react";

let open = false;
const listeners = new Set();

function emit() {
  listeners.forEach((listener) => listener(open));
}

export function getAmeenOpen() {
  return open;
}

export function setAmeenOpen(next) {
  const value = typeof next === "function" ? next(open) : next;
  if (value === open) return;
  open = Boolean(value);
  emit();
}

export function subscribeAmeenOpen(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAmeenOpen() {
  const value = useSyncExternalStore(subscribeAmeenOpen, getAmeenOpen, () => false);
  return [value, setAmeenOpen];
}

// ── A spoken invitation ──────────────────────────────────────────────────────────────────
// "تحدّث مع أمين" is a single gesture: the reader pressed the microphone's intent, so the
// panel starts listening on that same chain instead of asking for a second press. The request
// is consumed exactly once — never replayed on a later open.
let listenRequest = false;

export function requestAmeenListening() {
  listenRequest = true;
  setAmeenOpen(true);
}

export function takeAmeenListening() {
  if (!listenRequest) return false;
  listenRequest = false;
  return true;
}