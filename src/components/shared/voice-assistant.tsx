"use client";

import { useEffect } from "react";
import Script from "next/script";

/**
 * Paravyoma Assistant: the ElevenLabs voice agents (Tara and Aarav) that answer visitors and
 * books discovery meetings (via the n8n booking workflow on the agent's side).
 *
 * The widget is a web component (<elevenlabs-convai>) that floats in the
 * bottom-right corner. We add the element once on the client and load the
 * official embed script lazily so it never slows the first paint.
 *
 * Note: the site's Permissions-Policy must allow microphone=(self), or the
 * browser blocks the visitor's mic and voice calls can't start.
 */
// Each visitor is given one of the two agents at random. The pick is kept
// in localStorage so the same visitor hears the same voice on every page.
const AGENTS = {
  tara: "agent_7201m9twsd44fej8szc6zadxg66k",
  aarav: "agent_1201m9v0qvv4ecfaep229epxtt5s",
} as const;
type AgentKey = keyof typeof AGENTS;
const STORAGE_KEY = "paravyoma-assistant";
const ELEMENT = "elevenlabs-convai";

function pickAgent(): AgentKey {
  const random: AgentKey = Math.random() < 0.5 ? "tara" : "aarav";
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "tara" || saved === "aarav") return saved;
    window.localStorage.setItem(STORAGE_KEY, random);
  } catch {
    // Storage blocked (private mode etc.): just use this page's pick.
  }
  return random;
}

export function VoiceAssistant() {
  useEffect(() => {
    if (document.querySelector(ELEMENT)) return;
    const el = document.createElement(ELEMENT);
    el.setAttribute("agent-id", AGENTS[pickAgent()]);
    document.body.appendChild(el);
  }, []);

  return (
    <Script
      src="https://unpkg.com/@elevenlabs/convai-widget-embed"
      strategy="lazyOnload"
    />
  );
}
