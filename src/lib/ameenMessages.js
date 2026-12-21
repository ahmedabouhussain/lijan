// LIJAN™ — the ONE conversational rendering layer.
//
// The transcript that arrives from the engine is not the transcript a reader may see: it
// carries governing directives, engine re-instruction turns and tool-call messages that have
// no words in them. Rendered as-is, those become the empty bubbles this layer exists to
// prevent.
//
// Rules enforced here (never in CSS):
//  - an item is presented only when it has visible text, an attachment or genuine live work;
//  - governing directives are removed from anything the reader sees;
//  - the engine's reload turn never appears;
//  - every presented item carries a STABLE identifier (never an array index);
//  - a repeated delivery of the same item (subscription update) is presented once;
//  - the stored records themselves are untouched — this is presentation only.

import { isAmeenReloadMessage, stripAmeenDirective } from "@/lib/ameenLocale";
import { stripAutoDisclosure } from "@/lib/ameenResponseContract";

const ACTIVE_TOOL_STATUSES = ["pending", "running", "in_progress"];

function activeToolsOf(message) {
  const calls = Array.isArray(message.tool_calls) ? message.tool_calls : [];
  return calls.filter((call) => ACTIVE_TOOL_STATUSES.includes(call?.status));
}

/** Is there anything here a reader could actually see? */
export function hasVisibleContent(message) {
  if (!message) return false;
  const text = stripAutoDisclosure(stripAmeenDirective(String(message.content ?? ""))).trim();
  const attachments = Array.isArray(message.attachments) ? message.attachments : [];
  return Boolean(text) || attachments.length > 0 || activeToolsOf(message).length > 0;
}

/**
 * @returns {Array} the items to present, each with a stable `id` and cleaned `content`.
 */
export function normalizeMessages(messages) {
  const presented = [];
  const seen = new Set();

  for (const raw of Array.isArray(messages) ? messages : []) {
    if (!raw || typeof raw !== "object") continue;

    const original = String(raw.content ?? "");
    if (isAmeenReloadMessage(original)) continue;

    // A legacy turn may still open with the old verbatim disclosure line: the interface shows
    // the source badge itself, so that line is removed from presentation, never from storage.
    const content = stripAutoDisclosure(stripAmeenDirective(original)).trim();
    const attachments = Array.isArray(raw.attachments) ? raw.attachments : [];
    const toolCalls = Array.isArray(raw.tool_calls) ? raw.tool_calls : [];

    // Nothing to show — no words, no attachment, no live work. Never a bubble.
    if (!content && attachments.length === 0 && activeToolsOf(raw).length === 0) continue;

    // A stable identity: the stored id when there is one, otherwise the record's own facts —
    // never the position in the array, which shifts as older messages load.
    const id =
      raw.id ||
      `${raw.role || "assistant"}:${raw.created_date || raw.created_at || ""}:${content.slice(0, 120)}`;

    if (seen.has(id)) continue;
    seen.add(id);

    presented.push({ ...raw, id, content, attachments, tool_calls: toolCalls });
  }

  return presented;
}