// LIJAN™ — «أمين» playback commands.
//
// These are LOCAL commands on audio already in hand: "اقرأ الخلاصة بس"، "وقف"، "كمّل"،
// "اقرأ الرد كله". They are classified before dispatch and never reach the server, so a
// playback request can never be mistaken for a new search, a new query or a new action.
//
// The classifier is deliberately strict: an utterance is a command only when the WHOLE of it
// is the command (short, no question words). "وقف الاجتماع امتى؟" is a question, not "stop".

const MAX_COMMAND_LENGTH = 48;

const PREFIXES = /^(?:لو سمحت|من فضلك|please|يا أمين|يا أمين|ameen|أمين)\s+/;

const ARABIC = {
  stop: /^(?:وقف|اسكت|بس|توقف|خلاص)(?:\s+(?:القراءة|الكلام|الصوت|خلاص))?$/,
  pause: /^(?:وقف\s+مؤقت|استنى|انتظر|لحظة)(?:\s+(?:شوية|لحظة))?$/,
  resume: /^(?:كمّل|كمل|اكمل|تابع)(?:\s+(?:القراءة|الكلام|من\s+حيث\s+وقفت))?$/,
  repeat: /^(?:أعد|اعد|كرر|تاني|قوله\s+تاني|إعادة)(?:\s+(?:القراءة|الرد))?$/,
  summary: /^(?:اقرأ\s+)?(?:الخلاصة|الملخص)\s*(?:بس|فقط)?$/,
  full: /^(?:اقرأ\s+)?(?:الرد|النص|الكلام)\s*(?:كله|كامل|بالكامل)?$/,
};

const ENGLISH = {
  stop: /^(?:stop|enough|quiet|stop reading)$/,
  pause: /^(?:pause|hold on|wait)$/,
  resume: /^(?:continue|resume|go on|keep going)$/,
  repeat: /^(?:repeat|again|say that again)$/,
  summary: /^(?:summary only|just the summary|read the summary)$/,
  full: /^(?:read it all|read the full reply|full reply|the whole reply)$/,
};

function normalize(value) {
  return String(value ?? "")
    .normalize("NFC")
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "") // diacritics + tatweel
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[؟?.,،؛;:!…"'«»]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * @returns {{ action: "stop"|"pause"|"resume"|"repeat"|"summary"|"full", language: "ar"|"en" } | null}
 */
export function classifyPlaybackCommand(text) {
  const raw = normalize(text);
  if (!raw || raw.length > MAX_COMMAND_LENGTH) return null;

  const body = raw.replace(PREFIXES, "");
  for (const [action, pattern] of Object.entries(ARABIC)) {
    if (pattern.test(body)) return { action, language: "ar" };
  }
  const lower = body.toLowerCase();
  for (const [action, pattern] of Object.entries(ENGLISH)) {
    if (pattern.test(lower)) return { action, language: "en" };
  }
  return null;
}

/**
 * The spoken summary: the opening of the reply, cut at a clause boundary — never a rewritten
 * answer, never a second model call. The reader hears the same words, just fewer of them.
 */
export function spokenSummary(text, limit = 320) {
  const body = String(text ?? "").replace(/\s+/g, " ").trim();
  if (body.length <= limit) return body;
  const slice = body.slice(0, limit);
  const cut = Math.max(slice.lastIndexOf("."), slice.lastIndexOf("؟"), slice.lastIndexOf("!"), slice.lastIndexOf("،"));
  return (cut > limit * 0.5 ? slice.slice(0, cut + 1) : slice.replace(/\s+\S*$/, "")) + " …";
}