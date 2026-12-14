"use client";

import { useEffect } from "react";
import Script from "next/script";

/**
 * Paravyoma Assistant: the ElevenLabs voice agent that answers visitors and
 * books discovery meetings (via the n8n booking workflow on the agent's side).
 *
 * The widget is a web component (<elevenlabs-convai>) that floats in the
 * bottom-right corner. We add the element once on the client and load the
 * official embed script lazily so it never slows the first paint.
 *
 * Note: the site's Permissions-Policy must allow microphone=(self), or the
 * browser blocks the visitor's mic and voice calls can't start.
 */
const AGENT_ID = "agent_7201m9twsd44fej8szc6zadxg66k";
const ELEMENT = "elevenlabs-convai";

export function VoiceAssistant() {
  useEffect(() => {
    if (document.querySelector(ELEMENT)) return;
    const el = document.createElement(ELEMENT);
    el.setAttribute("agent-id", AGENT_ID);
    document.body.appendChild(el);
  }, []);

  return (
    <Script
      src="https://unpkg.com/@elevenlabs/convai-widget-embed"
      strategy="lazyOnload"
    />
  );
}
