// LIJAN™ — AmeenContextProvider
// One context engine for the single assistant «أمين».
// The client resolves WHERE the user is; the server (ResolveAmeenContext) verifies
// WHO they are there — organization, committee, role, permissions and data scope.

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
} from "react";
import { useLocation } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useLanguage } from "@/lib/LanguageContext";
import { useEffectiveActor } from "@/lib/EffectiveActorContext";
import {
  AMEEN_IDENTITY,
  getAmeenContext,
  getAmeenRoleProfile,
} from "@/lib/ameenAgent";
import { resolveAmeenRoute } from "@/lib/ameenContext.js";

const AmeenContext = createContext(null);

export function AmeenProvider({ children }) {
  const location = useLocation();
  const { lang, t } = useLanguage();
  const { effectiveActor, isDemoMode, isAuthenticated, showcaseToken } =
    useEffectiveActor();

  const route = useMemo(
    () => resolveAmeenRoute(location.pathname),
    [location.pathname],
  );

  const [confirmation, setVerified] = useState(null);
  const [verifying, setVerifying] = useState(false);
  // A verification that FAILED is not the same fact as a context that was never requested:
  // the surface must not accept a question it already knows cannot be answered.
  const [verifyFailed, setVerifyFailed] = useState(false);
  const [verifyNonce, setVerifyNonce] = useState(0);
  // A quick action on a page hands «أمين» a prompt; the chat surface opens and consumes it once.
  const [pendingPrompt, setPendingPrompt] = useState(null);

  const actorId = effectiveActor?.id || null;
  const active = isAuthenticated || isDemoMode;
  // Sandbox sessions carry the demo persona key — the server verifies it and
  // resolves scope against sandbox-flagged records only, never the founder's.
  const demoPersonaKey = isDemoMode
    ? effectiveActor?.data?.demo_persona_key || null
    : null;

  const key = JSON.stringify([
    actorId,
    isDemoMode,
    demoPersonaKey,
    route.orgRef,
    route.committeeRef,
    route.contextKey,
    route.entityId,
    lang,
    verifyNonce,
  ]);
  const verified =
    active && confirmation?.key === key && confirmation?.token === showcaseToken
      ? confirmation.result
      : null;
  useEffect(() => {
    if ((!isAuthenticated && !isDemoMode) || !route.orgRef) {
      setVerified(null);
      setVerifying(false);
      setVerifyFailed(false);
      return;
    }
    let cancelled = false;
    setVerifying(true);
    setVerifyFailed(false);
    (async () => {
      try {
        const res = await base44.functions.invoke("ResolveAmeenContext", {
          org_ref: route.orgRef,
          committee_ref: route.committeeRef,
          context_key: route.contextKey,
          entity_type: route.entityType,
          entity_id: route.entityId,
          demo_mode: isDemoMode,
          demo_persona_key: demoPersonaKey,
          showcase_token: showcaseToken,
          language: lang,
        });
        if (!cancelled) {
          const result = res?.data || res;
          if (
            !result?.verified ||
            (!result.access_denied &&
              (!result.organization?.id ||
                (route.committeeRef &&
                  (!result.committee?.id ||
                    result.committee.organization_id !==
                      result.organization.id))))
          )
            throw Error("unverified");
          setVerified({ key, token: showcaseToken, result });
        }
      } catch {
        if (!cancelled) {
          setVerified(null);
          setVerifyFailed(true);
        }
      } finally {
        if (!cancelled) setVerifying(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    isAuthenticated,
    actorId,
    isDemoMode,
    demoPersonaKey,
    showcaseToken,
    lang,
    route.orgRef,
    route.committeeRef,
    route.contextKey,
    route.entityType,
    route.entityId,
    verifyNonce,
  ]);

  const context = getAmeenContext(route.contextKey);
  const role = verified?.role || null;
  const roleProfile = getAmeenRoleProfile(role);

  // Isolation key — conversations never cross actor, organization, committee or context.
  // A work-group scope is keyed by the GROUP, so two groups in one committee never share a thread.
  const scopeKey = [
    isDemoMode ? "demo" : "live",
    actorId || "anonymous",
    route.orgRef || "-",
    route.committeeRef || "-",
    route.contextKey,
    route.entityId || "-",
    role || "-",
  ].join("::");

  const value = {
    identity: AMEEN_IDENTITY,
    route,
    context,
    contextKey: route.contextKey,
    role,
    roleProfile,
    organization: verified?.organization || null,
    committee: verified?.committee || null,
    capabilities: verified?.capabilities || null,
    allowedSources: verified?.allowed_sources || [],
    classificationCeiling: verified?.classification_ceiling || null,
    accessDenied: verified?.access_denied === true,
    verified: verified?.verified === true,
    verifying,
    verifyFailed,
    reverify: () => setVerifyNonce((n) => n + 1),
    isDemo: isDemoMode,
    isActive: active,
    actorId,
    demoPersonaKey,
    // «أمين» opens with the current committee's own role statement — never the previous one.
    openingMessage:
      verified?.ameen_message_ar || verified?.ameen_message_en
        ? { ar: verified.ameen_message_ar, en: verified.ameen_message_en }
        : null,
    contextPath: verified?.context_path || null,
    contextPathEn: verified?.context_path_en || null,
    authorityContext: verified?.authority_context || null,
    persona: verified?.persona || null,
    scopeKey,
    pendingPrompt:
      pendingPrompt?.scope === scopeKey ? pendingPrompt.question : null,
    askAmeen: (question) => setPendingPrompt({ scope: scopeKey, question }),
    consumeAmeenPrompt: () => setPendingPrompt(null),
    lang,
    t,
  };

  return (
    <AmeenContext.Provider value={value}>{children}</AmeenContext.Provider>
  );
}

export function useAmeen() {
  const ctx = useContext(AmeenContext);
  if (!ctx) throw new Error("useAmeen must be used within AmeenProvider");
  return ctx;
}

export function useAmeenSafe() {
  return useContext(AmeenContext);
}
