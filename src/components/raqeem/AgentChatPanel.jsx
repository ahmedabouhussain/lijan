import React, { useEffect, useState, useRef, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import {
  Send,
  Maximize2,
  Minimize2,
  ShieldCheck,
  Lock,
  ShieldAlert,
  RefreshCw,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  FileText,
  MessageSquare,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import LiveBar, { Seal } from "@/components/ameen/LiveBar";
import useAmeenLive from "@/hooks/useAmeenLive";
import AmeenEmblem from "@/components/ameen/AmeenEmblem";
import MessageBubble from "./copilot/MessageBubble";
import { cn } from "@/lib/utils";
import { AMEEN_AGENT_NAME } from "@/lib/ameenAgent";
import { AMEEN_SANDBOX_AGENT_NAME } from "@/lib/ameenContext.js";
import { nameOf } from "@/lib/l10n";
import { stripAmeenDirective, detectLanguage } from "@/lib/ameenLocale";
import useAmeenSpeech from "@/hooks/useAmeenSpeech";
import useAmeenVoiceInput from "@/hooks/useAmeenVoiceInput";
import { useAmeenOpen, takeAmeenListening } from "@/lib/ameenPanel";
import { classifyPlaybackCommand, spokenSummary } from "@/lib/ameenPlayback";
import { normalizeMessages } from "@/lib/ameenMessages";
import AmeenLivingEmblem from "@/components/ameen/AmeenLivingEmblem";
import LiveMinutesWorkspace from "@/components/ameen/LiveMinutesWorkspace";
import { sourceBadge, setActiveSourceMode } from "@/lib/ameenResponseContract";
import { ameenName } from "@/lib/ameenIdentity";
import { useAmeen } from "@/lib/AmeenContext.jsx";
import { useEffectiveActor } from "@/lib/EffectiveActorContext";

/**
 * AgentChatPanel — the single «أمين» chat surface.
 * One identity, one engine; the active context and role come from AmeenContext.
 */

/**
 * Every refusal gets its own sentence. ONE generic message for a lapsed session, a foreign
 * conversation and an engine fault alike leaves the reader with nothing to act on — and hid a
 * real server fault behind a sentence that named no cause.
 */
function refusalMessage(code, t) {
  switch (code) {
    case "unauthenticated":
      return t("سجّل الدخول لاستخدام «أمين».", "Sign in to consult AMEEN.");
    case "no_session":
    case "expired":
    case "revoked":
    case "unknown_persona":
      return t(
        "انتهت جلسة الاستكشاف أو أُبطلت — أعد الدخول إلى العرض التجريبي.",
        "The exploration session has ended or was revoked — re-enter the exploration experience.",
      );
    case "not_found":
      return t(
        "فتُح سياق جديد: هذه المحادثة مرتبطة بسياق لم تعد فيه.",
        "A new context is being opened: this conversation belongs to a context you are no longer in.",
      );
    case "conversation_not_available":
      return t(
        "لم تعد هذه المحادثة متاحة — يُفتح سياق جديد وتبقى رسالتك في الحقل.",
        "This conversation is no longer available — a new one is opening, and your message is kept in the box.",
      );
    case "engine_unavailable":
      return t(
        "تعذّر الوصول إلى محرك «أمين» الآن. أعد المحاولة بعد قليل.",
        "The AMEEN engine could not be reached. Please try again shortly.",
      );
    case "not_a_member":
    case "no_seat":
    case "showcase_scope":
      return t(
        "لا تملك عضوية فعّالة في هذا النطاق.",
        "You hold no active membership in this scope.",
      );
    default:
      return t(
        "تعذّر إرسال الطلب إلى أمين.",
        "The request to AMEEN could not be sent.",
      );
  }
}

export default function AgentChatPanel({
  variant = "inline",
  buttonClassName,
  collapsed = false,
  host = false,
}) {
  const {
    identity,
    context,
    contextKey,
    roleProfile,
    role,
    verifying,
    organization,
    committee,
    scopeKey,
    route,
    demoPersonaKey,
    openingMessage,
    contextPath,
    contextPathEn,
    lang,
    accessDenied,
    verified,
    verifyFailed,
    reverify,
    isDemo,
    isActive,
    pendingPrompt,
    askAmeen,
    consumeAmeenPrompt,
    t,
  } = useAmeen();

  // One identity, two data scopes: the exploration experience reads sandbox data only.
  const agentName = isDemo ? AMEEN_SANDBOX_AGENT_NAME : AMEEN_AGENT_NAME;

  // The source mode of this surface is the SERVER-VERIFIED one, so copy, export and speech attach
  // exactly the disclosure the badge shows — never a second, invented description.
  useEffect(() => {
    setActiveSourceMode(isDemo ? "explore" : "operational");
  }, [isDemo]);
  const { showcaseToken, isAuthenticated } = useEffectiveActor();
  const sendLock = useRef(false);
  const [sendError, setSendError] = useState(null);

  // One expanded surface for the whole app: every entry point shares this state.
  const [open, setOpen] = useAmeenOpen();
  const [expanded, setExpanded] = useState(false);
  // The live minutes paper opens beside the conversation for the committee being read.
  const [minutesOpen, setMinutesOpen] = useState(false);
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [scopeNotice, setScopeNotice] = useState(null);
  const scrollRef = useRef(null);
  const prevScopeRef = useRef(scopeKey);
  // Smart scrolling: the reader keeps their place. New text only pulls the view when they are
  // already at the latest message; otherwise it is offered, never forced.
  const atBottomRef = useRef(true);
  const lastCountRef = useRef(0);
  const [atBottom, setAtBottom] = useState(true);
  const [unread, setUnread] = useState(0);

  const onTranscriptScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    const near = distance < 80;
    atBottomRef.current = near;
    setAtBottom(near);
    if (near) setUnread(0);
  };

  const jumpToLatest = () => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    atBottomRef.current = true;
    setAtBottom(true);
    setUnread(0);
  };

  // ── Voice: «أمين» reads his own replies, in the language he wrote them in. ──
  const speech = useAmeenSpeech();
  const [voiceOn, setVoiceOn] = useState(() => {
    try {
      return localStorage.getItem("lijan_ameen_voice") !== "off";
    } catch {
      return true;
    }
  });
  const spokenRef = useRef("");
  const location = useLocation();
  const ready =
    host &&
    open &&
    isActive &&
    !accessDenied &&
    !verifyFailed &&
    (!route.orgRef ||
      (verified &&
        !verifying &&
        !!organization?.id &&
        (!route.committeeRef || !!committee?.id)));
  const live = useAmeenLive(
    JSON.stringify([scopeKey, lang, ready, location.pathname, showcaseToken]),
    {
      lang,
      role,
      organization_id: organization?.id || null,
      committee_id: committee?.id || null,
      entity_id: route.entityId,
      context: contextKey,
      demo: isDemo,
      showcase_token: isDemo ? showcaseToken : null,
    },
  );
  const [chosen, choose] = useState(() => {
    try {
      return localStorage.getItem("lj.ar.voice") || "";
    } catch {
      return "";
    }
  });
  const voiceKey = lang === "ar" ? chosen : "";
  const session = useRef(scopeKey);
  session.current = scopeKey;
  const [wantVoice, setWantVoice] = useState(false);
  const voiceInput = useAmeenVoiceInput({
    lang,
    onFinal: (text) => {
      if (ready && !live.on) send(text);
    },
  });
  const startLive = () => {
    if (!ready || live.on) return;
    voiceInput.stop();
    speech.stop();
    live.start();
  };
  const visibleRef = useRef(false);
  visibleRef.current = ready && !live.on;
  React.useLayoutEffect(() => {
    voiceInput.stop();
    speech.stop();
    setInput("");
    setSendError(null);
    sendLock.current = false;
    setSending(false);
    setLoading(false);
    spokenRef.current = "";
  }, [scopeKey]);
  useEffect(() => {
    if (!open || live.on) {
      voiceInput.stop();
      speech.stop();
    }
  }, [open, live.on]);
  useEffect(() => {
    if (!host || !open || !ready) return;
    const request = takeAmeenListening(location.pathname);
    if (request === "call") setWantVoice(true);
    if (request === "brief")
      askAmeen(
        lang === "ar"
          ? "أعدّ لي موجزًا قصيرًا وفق دوري في هذه اللجنة، مع ذكر مرجع وخطوة متابعة."
          : "Brief me for my role in this committee with a source and next step.",
      );
  }, [host, open, location.pathname, ready]);
  useEffect(() => {
    if (!open || accessDenied || verifyFailed) {
      if(host)takeAmeenListening(location.pathname);
      setWantVoice(false);
      return;
    }
    if (wantVoice && ready) {
      setWantVoice(false);
      startLive();
    }
  }, [wantVoice, open, ready, accessDenied, verifyFailed]);

  const name = ameenName(lang);
  const contextLabel = t(context.label.ar, context.label.en);
  const roleLabel = t(roleProfile.label.ar, roleProfile.label.en);
  // ONE language per page: the active language's own name only. The other language is
  // never substituted silently — a missing name falls back to the context label.
  const scopeName = committee
    ? nameOf(committee, lang, "name")
    : organization
      ? nameOf(organization, lang, "name")
      : null;

  // Locale changes continue the same scope-bound conversation; older messages stay intact.
  const metadata = useMemo(
    () => ({
      scope: scopeKey,
      context_key: contextKey,
      committee_id: committee?.id || null,
      organization_id: organization?.id || null,
    }),
    [scopeKey, contextKey, committee?.id, organization?.id],
  );
  const metadataKey = JSON.stringify(metadata);

  // Crossing into another context starts a clean, non-mixing thread.
  useEffect(() => {
    if (prevScopeRef.current === scopeKey) return;
    prevScopeRef.current = scopeKey;
    setConversation(null);
    setMessages([]);
    setScopeNotice(contextLabel);
  }, [scopeKey, contextLabel]);

  // The next request carries the current UI locale; changing it never clears history.

  useEffect(() => {
    // A scoped route opens its conversation only AFTER the server has stated the scope: the
    // conversation is bound to the verified ids, so one opened ahead of that verdict would be
    // bound to nothing while every question carried a committee — a refusal on a legitimate ask.
    // Only the host opens a thread: a trigger instance shares the state but owns no conversation,
    // so one reader never has two threads (and two voices) running.
    if (!host) return;
    const scopeReady = !route.orgRef || verified;
    if (
      !open ||
      !ready ||
      live.on ||
      conversation ||
      !isActive ||
      accessDenied ||
      !scopeReady
    )
      return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const list = await base44.agents.listConversations({
          agent_name: agentName,
        });
        const meta = JSON.parse(metadataKey);
        // A thread is reused only when it is bound to the SAME organization and committee — the
        // scope string alone could re-attach a thread to a scope it was not opened in.
        const existing = (list || []).find((c) => {
          if (!c.metadata) return false;
          return (
            c.metadata.scope === meta.scope &&
            c.metadata.context_key === meta.context_key &&
            (c.metadata.committee_id || null) === (meta.committee_id || null) &&
            (c.metadata.organization_id || null) ===
              (meta.organization_id || null)
          );
        });
        const conv = existing
          ? await base44.agents.getConversation(existing.id)
          : await base44.agents.createConversation({
              agent_name: agentName,
              metadata: {
                name: `${name} · ${scopeName || contextLabel}`,
                context:
                  lang === "ar"
                    ? `السياق: ${contextLabel} · الدور: ${roleLabel} · لغة الرد: لغة رسالة المستخدم — العربية مدعومة كاملة بأي لهجة، والإنجليزية عند الكتابة بها`
                    : `Context: ${contextLabel} · Role: ${roleLabel} · Reply language: the language of the user's message — Arabic is fully supported in any dialect, English when written in English.`,
                ...meta,
                ui_locale: lang,
                response_language: "auto",
              },
            });
        if (!cancelled) {
          spokenRef.current = stripAmeenDirective(
            [...(conv.messages || [])]
              .reverse()
              .find((m) => m.role === "assistant")?.content || "",
          );
          setConversation(conv);
          setMessages(conv.messages || []);
          setSendError(null);
        }
      } catch (error) {
        if (!cancelled) {
          // A refusal from the server names itself; anything else is a transport fault.
          const code = error?.response?.data?.code || "";
          setSendError(
            code
              ? refusalMessage(code, t)
              : t(
                  "تعذّر فتح محادثة أمين.",
                  "The AMEEN conversation could not be opened.",
                ),
          );
        }
      }
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [
    ready,
    live.on,
    open,
    conversation,
    metadataKey,
    isActive,
    accessDenied,
    verified,
    verifyFailed,
    route.orgRef,
    agentName,
    name,
    scopeName,
    contextLabel,
    roleLabel,
  ]);

  useEffect(() => {
    if (!ready || !conversation || conversation.metadata?.scope !== scopeKey)
      return;
    const unsub = base44.agents.subscribeToConversation(
      conversation.id,
      (data) => {
        if (data.metadata?.scope && data.metadata.scope !== scopeKey) return;
        setMessages(data.messages || []);
      },
    );
    return unsub;
  }, [ready, conversation, scopeKey]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const grew = messages.length > lastCountRef.current;
    lastCountRef.current = messages.length;
    // The reader's own turn always brings them back; a reply only when they are already there.
    if (sending || atBottomRef.current) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
      if (sending) setUnread(0);
      return;
    }
    if (grew) setUnread((count) => count + 1);
  }, [messages, sending]);

  // History is evidence: never regenerate or replace previous-language replies.
  // The server adds the active locale contract only to the next consultation.
  // ONE rendering layer: directives removed, engine turns dropped, empty items never presented,
  // duplicates collapsed, every item carrying a stable id (never an array index).
  const displayMessages = useMemo(() => normalizeMessages(messages), [messages]);

  // ── Voice: the newest reply is read once, in its own language. ──
  const lastReply = useMemo(() => {
    for (let i = displayMessages.length - 1; i >= 0; i -= 1) {
      if (displayMessages[i].role === "assistant") return displayMessages[i];
    }
    return null;
  }, [displayMessages]);
  const lastReplyText = lastReply?.content || "";

  useEffect(() => {
    if (!host || !lastReplyText || conversation?.metadata?.scope !== scopeKey)
      return;
    if (!ready || !voiceOn || live.on || voiceInput.listening) {
      spokenRef.current = lastReplyText;
      return;
    }
    if (
      spokenRef.current === lastReplyText ||
      sending ||
      loading ||
      displayMessages.at(-1)?.role !== "assistant" ||
      lastReply?.tool_calls?.some((x) =>
        ["pending", "running", "in_progress"].includes(x.status),
      )
    )
      return;
    const timer = setTimeout(() => {
      if (
        !visibleRef.current ||
        session.current !== scopeKey ||
        document.hidden
      )
        return;
      spokenRef.current = lastReplyText;
      speech.speak(
        lastReplyText,
        detectLanguage(lastReplyText) || lang,
        chosen,
      );
    }, 800);
    return () => clearTimeout(timer);
  }, [
    host,
    ready,
    voiceOn,
    live.on,
    voiceInput.listening,
    lastReplyText,
    lang,
    sending,
    loading,
    scopeKey,
    conversation,
    displayMessages,
    chosen,
  ]);
  // Local playback: acts on the audio already in hand, never on the server. A command that
  // arrives while nothing is being read is still not a search — it is acknowledged and dropped.
  const runPlayback = (action) => {
    const reply = lastReplyText;
    if (action === "stop") return speech.stop();
    if (action === "pause") return speech.pause();
    if (action === "resume") return speech.resume();
    if (!reply || !speech.supported) return;
    if (action === "repeat" || action === "full") speech.speak(reply, lang, chosen);
    else if (action === "summary") speech.speak(spokenSummary(reply), lang, chosen);
  };

  const send = async (text) => {
    const content = (text ?? input).trim();
    // A playback command is answered locally — before any guard, any thread and any server call.
    const playback = classifyPlaybackCommand(content);
    if (playback) {
      setInput("");
      runPlayback(playback.action);
      return;
    }
    if (
      !ready ||
      live.on ||
      !content ||
      !conversation ||
      verifyFailed ||
      conversation.metadata?.scope !== scopeKey ||
      sendLock.current
    )
      return;
    speech.stop();
    voiceInput.stop();
    sendLock.current = true;
    setSendError(null);
    setInput("");
    setSending(true);
    // Every consultation is recorded — «أمين» is never a silent channel.
    base44.functions
      .invoke("LogAmeenAction", {
        org_ref: route?.orgRef || null,
        committee_ref: route?.committeeRef || null,
        context_key: contextKey,
        question: "Consultation",
        demo_mode: isDemo,
        demo_persona_key: demoPersonaKey,
        language: lang,
        showcase_token: isDemo ? showcaseToken : null,
      })
      .catch(() => {});
    try {
      const res = await base44.functions.invoke("SendAmeenMessage", {
        conversation_id: conversation.id,
        language: lang,
        question: content,
        scope_key: scopeKey,
        context_key: contextKey,
        committee_id: committee?.id || null,
        organization_id: organization?.id || null,
        showcase_token: isDemo ? showcaseToken : null,
      });
      // The turn the server prepared is posted by THIS session — the conversation belongs to it.
      const prepared = res?.data?.content;
      if (!prepared) {
        const missing = new Error("empty_prepared_turn");
        missing.code = "failed";
        throw missing;
      }
      if (session.current !== scopeKey || !visibleRef.current) return;
      await base44.agents.addMessage(conversation, {
        role: "user",
        content: prepared,
      });
      const updated = await base44.agents.getConversation(conversation.id);
      if (session.current === scopeKey) setMessages(updated?.messages || []);
    } catch (error) {
      if (session.current !== scopeKey) return;
      const code = error?.response?.data?.code || error?.code || "";
      setSendError(refusalMessage(code, t));
      // A conversation that no longer belongs to this scope is not a dead end: it is dropped so a
      // fresh, correctly bound one opens — and the question is handed back into the box, not lost.
      if (code === "not_found" || code === "conversation_not_available") {
        setConversation(null);
        setMessages([]);
        setInput(content);
      }
    } finally {
      if (session.current === scopeKey) {
        sendLock.current = false;
        setSending(false);
      }
    }
  };

  // A contextual quick action asks «أمين» a question: open the surface and send it in the
  // CURRENT scope. The prompt is consumed once, so it can never re-fire on a later render.
  useEffect(() => {
    if (!host) return;
    if (!pendingPrompt || !isActive || accessDenied || verifyFailed) return;
    setOpen(true);
    setScopeNotice(null);
    if (
      !ready ||
      live.on ||
      !conversation ||
      loading ||
      conversation.metadata?.scope !== scopeKey ||
      sendLock.current
    )
      return;
    send(pendingPrompt);
    consumeAmeenPrompt();
  }, [
    pendingPrompt,
    conversation,
    loading,
    isActive,
    accessDenied,
    ready,
    sending,
    live.on,
  ]);

  const disabled =
    live.on ||
    !ready ||
    !isActive ||
    accessDenied ||
    verifyFailed ||
    sending ||
    loading ||
    !conversation ||
    conversation.metadata?.scope !== scopeKey;

  const panel = (children) => (
    <Sheet open={open} onOpenChange={setOpen}>
      {children}
      <SheetContent
        dir={lang === "ar" ? "rtl" : "ltr"}
        side={lang === "ar" ? "left" : "right"}
        className={cn(
          "w-full flex flex-col h-[100dvh] overflow-y-auto p-0 gap-0 transition-[max-width] duration-200",
          expanded ? "sm:max-w-2xl" : "sm:max-w-md",
        )}
      >
        {/* Identity header */}
        <div className="bg-sidebar text-sidebar-foreground pl-4 pr-12 py-3 flex items-center gap-3 border-b border-sidebar-border">
          <AmeenEmblem size={36} tone="inverse" />
          <div className="min-w-0 flex-1">
            <SheetTitle className="text-sm font-semibold tracking-wide leading-tight text-sidebar-foreground">
              {name}
            </SheetTitle>
            <p className="text-[11px] text-sidebar-foreground/60 leading-tight mt-0.5">
              {t(identity.title.ar, identity.title.en)}
            </p>
          </div>
          <button
            onClick={() =>
              setVoiceOn((v) => {
                const next = !v;
                try {
                  localStorage.setItem(
                    "lijan_ameen_voice",
                    next ? "on" : "off",
                  );
                } catch {
                  /* storage blocked */
                }
                if (!next) speech.stop();
                return next;
              })
            }
            disabled={live.on || !speech.supported}
            aria-pressed={voiceOn}
            aria-label={
              voiceOn
                ? t("إيقاف صوت أمين", "Turn AMEEN's voice off")
                : t("تشغيل صوت أمين", "Turn AMEEN's voice on")
            }
            title={
              voiceOn
                ? t("إيقاف صوت أمين", "Turn AMEEN's voice off")
                : t("تشغيل صوت أمين", "Turn AMEEN's voice on")
            }
            className="flex w-8 h-8 items-center justify-center rounded-md text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/20 transition-colors disabled:opacity-40"
          >
            {voiceOn ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>
          {committee?.id && (
            <button
              onClick={() => setMinutesOpen(true)}
              className="hidden sm:flex w-8 h-8 items-center justify-center rounded-md text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/20 transition-colors"
              aria-label={t("مسودة المحضر الحي", "Live minutes draft")}
              title={t("مسودة المحضر الحي", "Live minutes draft")}
            >
              <FileText className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => setExpanded((v) => !v)}
            className="hidden sm:flex w-8 h-8 items-center justify-center rounded-md text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/20 transition-colors"
            aria-label={
              expanded ? t("تصغير", "Collapse") : t("عرض كامل", "Expand")
            }
          >
            {expanded ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>

        {host && isActive && !accessDenied && !verifyFailed && (
          <LiveBar
            live={live}
            ready={ready && !sending}
            start={startLive}
            readAloud={speech.speaking}
          />
        )}
        {/* Live context strip */}
        <div
          className="px-4 py-2 bg-card border-b border-border space-y-1.5 max-h-[17dvh] overflow-y-auto shrink-0"
          dir="auto"
        >
          <div className="flex items-center gap-2 text-xs text-foreground">
            <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
            <span className="font-medium">
              {t("السياق الحالي", "Current context")}:{" "}
              {scopeName ? `${scopeName} · ` : ""}
              {contextLabel}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>
              {t("دورك", "Your role")}: {roleLabel}
            </span>
          </div>
          {(() => {
            const path =
              lang === "ar" ? contextPath : contextPathEn || contextPath;
            const parts = path?.parts || [];
            if (parts.length === 0) return null;
            return (
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                {parts.join(lang === "ar" ? " ← " : " → ")}
              </p>
            );
          })()}
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            {t(context.scopeNote.ar, context.scopeNote.en)}
          </p>
          {isDemo && (
            <p className="text-[11px] text-accent leading-relaxed">
              {sourceBadge("explore", lang)}
            </p>
          )}
        </div>

        {/* Phone: one surface, two tabs — the conversation and the live document. The thread stays
            mounted under the document, so each keeps its own reading position. */}
        {committee?.id && !live.on && (
          <div className="sm:hidden flex items-center gap-1 px-3 py-2 bg-card border-b border-border shrink-0">
            <span className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary/10 text-primary px-3 py-1.5 text-xs font-semibold">
              <MessageSquare className="w-3.5 h-3.5" />
              {t("المحادثة", "Conversation")}
            </span>
            <button
              type="button"
              onClick={() => setMinutesOpen(true)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground"
            >
              <FileText className="w-3.5 h-3.5" />
              {t("المستند", "Document")}
            </button>
          </div>
        )}

        {live.on ? (
          <div
            className="flex-1 min-h-24 overflow-auto p-4 space-y-3"
            dir="auto"
          >
            {live.userText && (
              <p className="text-sm text-muted-foreground">{live.userText}</p>
            )}
            <p className="text-base leading-relaxed">
              {live.caption ||
                t(
                  "اسألني عن دورك وما يحتاج متابعتك. يمكنك مقاطعتي أثناء الرد.",
                  "Ask about your role and next steps. You can interrupt me.",
                )}
            </p>
          </div>
        ) : (
          <>
            <div
              ref={scrollRef}
              onScroll={onTranscriptScroll}
              className="flex-1 min-h-24 overflow-y-auto p-4 space-y-3 bg-background"
              dir={lang === "ar" ? "rtl" : "ltr"}
            >
              {sendError && (
                <p role="alert" className="text-sm text-destructive">
                  {sendError}
                </p>
              )}
              {!isActive ? (
                <div className="text-center py-12 space-y-2">
                  <Lock className="w-7 h-7 text-muted-foreground/50 mx-auto" />
                  <p className="text-sm text-muted-foreground">
                    {t(
                      "«أمين» متاح للمستخدمين المسجّلين.",
                      "AMEEN is available to registered users.",
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t(
                      "سجّل الدخول لاستخدامه في هذا السياق.",
                      "Sign in to use AMEEN in this context.",
                    )}
                  </p>
                  <Button asChild size="sm" variant="outline" className="mt-1">
                    <Link to="/login">{t("تسجيل الدخول", "Sign in")}</Link>
                  </Button>
                </div>
              ) : accessDenied ? (
                <div className="text-center py-12 space-y-2">
                  <Lock className="w-7 h-7 text-muted-foreground/50 mx-auto" />
                  <p className="text-sm text-muted-foreground">
                    {t(
                      "لا تملك عضوية فعّالة في هذا النطاق.",
                      "You hold no active membership in this scope.",
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t(
                      "لا يمكن لـ«أمين» الوصول إلى محتوى لست طرفاً فيه.",
                      "AMEEN cannot reach content you are not party to.",
                    )}
                  </p>
                </div>
              ) : verifyFailed ? (
                <div className="text-center py-12 space-y-2">
                  <ShieldAlert className="w-7 h-7 text-muted-foreground/50 mx-auto" />
                  <p className="text-sm text-muted-foreground">
                    {t(
                      "تعذّر التحقق من سياقك الآن.",
                      "Your context could not be verified right now.",
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t(
                      "لا يسأل «أمين» ولا يجيب قبل أن يتحقق الخادم من سياقك ودورك.",
                      "AMEEN neither asks nor answers before the server verifies your context and role.",
                    )}
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={reverify}
                    className="mt-1"
                  >
                    <RefreshCw className="w-4 h-4" />
                    {t("إعادة المحاولة", "Try again")}
                  </Button>
                </div>
              ) : !ready || loading ? (
                <div className="flex flex-col items-center justify-center gap-3 py-12" role="status" aria-live="polite">
                  <AmeenLivingEmblem
                    variant="inline"
                    state="searching"
                    lang={lang}
                    label={t("أفتح سجل المحادثة…", "Opening the conversation…")}
                  />
                  <p className="text-xs text-muted-foreground">
                    {t("أفتح سجل المحادثة…", "Opening the conversation…")}
                  </p>
                </div>
              ) : (
                <>
                  {scopeNotice && displayMessages.length === 0 && (
                    <div className="rounded-lg border border-accent/30 bg-accent/5 px-3 py-2.5 text-xs text-foreground leading-relaxed">
                      {t("تم الانتقال إلى", "Switched to")} {scopeNotice}.{" "}
                      {t(
                        "لن تُستخدم معلومات السياق السابق هنا.",
                        "Information from the previous context will not be used here.",
                      )}
                    </div>
                  )}

                  {displayMessages.length === 0 ? (
                    <div className="py-8 space-y-5">
                      <div className="text-center space-y-1.5">
                        <AmeenEmblem
                          size={44}
                          tone="outline"
                          className="mx-auto"
                        />
                        <p className="text-sm font-medium text-foreground">
                          {t("مرحباً بك، معك «أمين»", "Welcome — AMEEN here")}
                        </p>
                        <p className="text-xs text-muted-foreground leading-relaxed px-2">
                          {openingMessage
                            ? t(openingMessage.ar, openingMessage.en)
                            : t(context.scopeNote.ar, context.scopeNote.en)}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2 justify-center">
                        {context.prompts.map((p) => {
                          const label = t(p.ar, p.en);
                          return (
                            <button
                              key={p.en}
                              onClick={() => send(label)}
                              className="text-xs px-3 py-1.5 rounded-full border border-border bg-card text-foreground hover:border-primary/40 hover:bg-primary/5 transition-colors"
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    displayMessages.map((m) => (
                      <MessageBubble
                        key={m.id}
                        message={m}
                        lang={lang}
                        speaking={speech.speaking && m === lastReply}
                        onSpeak={
                          speech.supported
                            ? (text) =>
                                speech.speaking
                                  ? speech.stop()
                                  : speech.speak(
                                      text,
                                      detectLanguage(text) || lang,
                                      chosen,
                                    )
                            : null
                        }
                      />
                    ))
                  )}
                </>
              )}
            </div>

            {/* Offered, never forced: the reader is somewhere above the latest message. */}
            {!atBottom && !live.on && (
              <div className="relative z-10 flex justify-center -mt-11 pointer-events-none">
                <button
                  type="button"
                  onClick={jumpToLatest}
                  className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-primary text-primary-foreground px-3 py-1.5 text-xs font-medium shadow-elevation-2 hover:bg-primary-dark transition-colors"
                >
                  {unread > 0
                    ? t(`${unread} جديد`, `${unread} new`)
                    : t("الأحدث", "Latest")}
                  <span aria-hidden="true">↓</span>
                </button>
              </div>
            )}

            {/* ONE activity indicator per turn: the living mark writing the reply. */}
            {sending && (
              <div
                className="px-3 py-2 border-t border-border/60 bg-card flex items-center gap-2.5"
                dir="auto"
                role="status"
                aria-live="polite"
              >
                <AmeenLivingEmblem
                  variant="compact"
                  state="writing"
                  lang={lang}
                  label={t("أكتب الرد الآن…", "Writing the reply now…")}
                />
                <span className="text-xs text-muted-foreground">
                  {t("أكتب الرد الآن…", "Writing the reply now…")}
                </span>
              </div>
            )}

            {isActive && !accessDenied && (
              <div
                className="p-3 border-t border-border bg-card space-y-2"
                dir="auto"
              >
                {speech.error && (
                  <p className="text-xs" role="alert">
                    {t(
                      "تعذّرت القراءة بالصوت المحلي. جرّب المحادثة المباشرة.",
                      "Local reading unavailable. Try a live call.",
                    )}
                  </p>
                )}
                {lang === "ar" &&
                  speech.voices.some((v) => /^ar/i.test(v.lang)) && (
                    <div className="flex items-center gap-2 text-xs">
                      <select
                        className="min-w-0 max-w-[68%] bg-background"
                        aria-label="صوت قراءة النص"
                        value={voiceKey}
                        onChange={(e) => {
                          choose(e.target.value);
                          speech.stop();
                          try {
                            localStorage.setItem("lj.ar.voice", e.target.value);
                          } catch {
                            /* optional */
                          }
                        }}
                      >
                        <option value="">صوت القراءة المحلي</option>
                        {speech.voices
                          .filter((v) => /^ar/i.test(v.lang))
                          .map((v) => (
                            <option key={v.voiceURI} value={v.voiceURI}>
                              {v.name}
                            </option>
                          ))}
                      </select>
                      <button
                        onClick={() =>
                          speech.speaking
                            ? speech.stop()
                            : speech.speak(
                                "أنا أمين، مساعدك في لجان. هل نراجع القرار رقم 01/2026؟",
                                "ar",
                                chosen,
                              )
                        }
                      >
                        {speech.speaking ? "إيقاف" : "جرّب الصوت"}
                      </button>
                    </div>
                  )}
                {voiceInput.supported && (
                  <p className="text-[11px] text-muted-foreground">
                    {t(
                      "الميكروفون الصغير للإملاء عبر المتصفح وقد يستخدم خدمة خارجية.",
                      "The small mic dictates via your browser and may use an external service.",
                    )}
                  </p>
                )}
                {voiceInput.state === "error" && (
                  <p role="alert" className="text-xs">
                    {t(
                      "تعذّر الإملاء. جرّب بدء محادثة صوتية.",
                      "Dictation failed. Try a live call.",
                    )}
                  </p>
                )}
                {voiceInput.listening && (
                  <p
                    className="text-xs text-muted-foreground leading-relaxed px-1"
                    role="status"
                    aria-live="polite"
                  >
                    {voiceInput.interim || t("أستمع إليك…", "Listening…")}
                  </p>
                )}
                {voiceInput.state === "denied" && (
                  <p className="text-xs text-destructive leading-relaxed px-1">
                    {t(
                      "لم يُسمح باستخدام الميكروفون. يمكنك الكتابة بدلًا منه.",
                      "Microphone access was refused. You can type instead.",
                    )}
                  </p>
                )}
                {!voiceInput.supported && (
                  <p className="text-[11px] text-muted-foreground leading-relaxed px-1">
                    {t(
                      "إملاء المتصفح غير متاح. استخدم المحادثة المباشرة أو الكتابة.",
                      "Browser dictation unavailable. Use live audio or type.",
                    )}
                  </p>
                )}
                <div className="flex gap-2">
                  <Button
                    size="icon"
                    variant={voiceInput.listening ? "default" : "outline"}
                    onClick={() => {
                      if (voiceInput.listening) {
                        voiceInput.stop();
                        return;
                      }
                      speech.stop();
                      voiceInput.start();
                    }}
                    disabled={disabled || !voiceInput.supported}
                    aria-pressed={voiceInput.listening}
                    aria-label={
                      voiceInput.listening
                        ? t("إيقاف الاستماع", "Stop listening")
                        : t("إملاء سؤال", "Dictate question")
                    }
                    title={
                      voiceInput.listening
                        ? t("إيقاف الاستماع", "Stop listening")
                        : t("إملاء سؤال", "Dictate question")
                    }
                    className="rounded-lg shrink-0"
                  >
                    {voiceInput.listening ? (
                      <MicOff className="w-4 h-4" />
                    ) : (
                      <Mic className="w-4 h-4" />
                    )}
                  </Button>
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === "Enter" &&
                      !e.shiftKey &&
                      (e.preventDefault(), send())
                    }
                    placeholder={t("اكتب رسالتك…", "Type your message…")}
                    className="flex-1 min-w-0 px-3.5 py-2.5 text-sm border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring focus:border-primary/30 transition-colors"
                    disabled={disabled}
                  />
                  <Button
                    size="icon"
                    onClick={() => send()}
                    disabled={disabled || !input.trim()}
                    className="rounded-lg shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}

        {/* The live minutes paper — a draft beside the conversation, never inside it. */}
        {minutesOpen && committee?.id && (
          <LiveMinutesWorkspace
            committeeId={committee.id}
            committeeName={committee.name_ar || committee.name || null}
            isDemo={isDemo}
            onClose={() => setMinutesOpen(false)}
            onRead={speech.supported ? (text) => speech.speak(text, lang, chosen) : null}
          />
        )}
      </SheetContent>
    </Sheet>
  );

  // ── ONE expanded surface, many entry points. ──
  // The host renders the panel; every other entry point is a trigger into the same shared
  // state, so the sidebar row and the corner orb can never open two panels, two microphones
  // or two voices for one reader.
  if (!host) {
    if (variant === "nav") {
      return (
        <button
          type="button"
          onClick={() => setOpen(true)}
          title={collapsed ? name : undefined}
          aria-label={name}
          className={cn(
            "flex items-center w-full min-h-[46px] rounded-md bg-white/10 text-sidebar-foreground transition-colors",
            "hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70",
            collapsed ? "justify-center px-0" : "gap-3 px-2.5",
          )}
        >
          <AmeenEmblem size={20} tone="inverse" />
          {!collapsed && (
            <span className="text-[15px] font-medium truncate">{name}</span>
          )}
        </button>
      );
    }

    if (variant === "floating") {
      return (
        <button
          onClick={() => setOpen(true)}
          className={cn(
            "flex items-center gap-2 pl-2.5 pr-3.5 py-2 rounded-full bg-primary text-primary-foreground shadow-elevation-3 hover:bg-primary-dark transition-all duration-200 ease-sovereign hover:scale-105",
            buttonClassName,
          )}
          aria-label={name}
        >
          <AmeenEmblem size={22} tone="inverse" />
          <span className="text-xs font-semibold whitespace-nowrap">
            {name}
          </span>
        </button>
      );
    }

    return (
      <Button
        size="sm"
        variant="outline"
        className={buttonClassName}
        onClick={() => setOpen(true)}
      >
        <AmeenEmblem size={16} tone="outline" />
        {name}
      </Button>
    );
  }

  return panel(
    <button
      className="lj-dock"
      aria-label={name}
      title={name}
      onClick={() => setOpen(true)}
    >
      <Seal small />
    </button>,
  );
}