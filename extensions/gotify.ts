import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getAgentDir, type ExtensionAPI, type ExtensionContext } from "@earendil-works/pi-coding-agent";

function readConfig() {
  try {
    const settings = JSON.parse(readFileSync(join(getAgentDir(), "settings.json"), "utf8"));
    const { url, appToken } = settings?.piGotify ?? {};
    if (typeof url !== "string" || typeof appToken !== "string" || !appToken.trim()) return;

    const endpoint = new URL(url);
    if (endpoint.protocol !== "https:" && endpoint.protocol !== "http:") return;
    if (endpoint.username || endpoint.password || endpoint.search || endpoint.hash) return;
    endpoint.pathname = endpoint.pathname.replace(/\/+$/, "") + "/message";
    return { endpoint, appToken: appToken.trim() };
  } catch {
    // Missing or invalid global settings disable notifications.
  }
}

export default function (pi: ExtensionAPI) {
  const config = readConfig();
  if (!config) return;

  async function send(ctx: ExtensionContext, title: string, message: string) {
    try {
      const response = await fetch(config.endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Gotify-Key": config.appToken,
        },
        body: JSON.stringify({ title, message, priority: 6 }),
        redirect: "error",
        signal: AbortSignal.timeout(5_000),
      });
      await response.body?.cancel();
      if (response.ok) return;
    } catch {
      // Do not surface transport errors that might contain sensitive details.
    }
    if (ctx.hasUI) ctx.ui.notify("Could not send the Gotify notification.", "warning");
  }

  pi.on("agent_settled", (_event, ctx) => {
    void send(ctx, "Pi has an update", "Open Pi to see the latest status.");
  });

  pi.on("tool_call", (event, ctx) => {
    if (ctx.hasUI && event.toolName === "ask_user_question") {
      void send(ctx, "Pi needs an answer", "Open Pi to answer the question.");
    }
  });
}
