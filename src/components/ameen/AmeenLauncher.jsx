import React from "react";
import { useLocation } from "react-router-dom";
import AgentChatPanel from "@/components/raqeem/AgentChatPanel";

const HIDDEN_ROUTES = ["/login", "/register", "/forgot-password", "/reset-password", "/oauth-consent"];
// Token-scoped surfaces reached by an EXTERNAL party — a guest invitation, one obligation's
// extract: the capability link is the whole of that visitor's authority, and the institution's
// own assistant is not offered there.
const EXTERNAL_TOKEN_ROUTES = ["/guest/", "/extract/"];

/**
 * AmeenLauncher — the ONE host of the ONE assistant.
 *
 * Mounted once for the whole app, and it is the only place the panel is rendered. The sidebar
 * row and every other entry point are triggers into the same shared state, so «أمين» stays
 * present with the sidebar open or closed without ever opening a second surface.
 *
 * Placement is on the inline-END edge — opposite the sidebar, which sits on the inline start
 * and borders it with `border-e`. That holds in both directions: right in Arabic, left in
 * English, clear of the navigation column either way.
 */
export default function AmeenLauncher() {
  const location = useLocation();

  if (HIDDEN_ROUTES.some((p) => location.pathname.startsWith(p))) return null;
  if (EXTERNAL_TOKEN_ROUTES.some((p) => location.pathname.startsWith(p))) return null;

  return (
    <div data-ameen-dock className="fixed bottom-20 lg:bottom-5 end-3 lg:end-5 z-40 print:hidden">
      <AgentChatPanel variant="floating" host />
    </div>
  );
}