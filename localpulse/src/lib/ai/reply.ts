import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { buildSystemPrompt, buildUserMessage, type ReplyContext } from "@/lib/ai/prompt";

export class AiError extends Error {
  constructor(public code: "not_configured" | "refused" | "rate_limited" | "upstream" | "empty") {
    super(code);
  }
}

let client: Anthropic | null = null;
function getClient() {
  if (!process.env.ANTHROPIC_API_KEY) throw new AiError("not_configured");
  if (!client) client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: 60_000, maxRetries: 2 });
  return client;
}

export async function generateReviewReply(ctx: ReplyContext): Promise<string> {
  const anthropic = getClient();
  try {
    const response = await anthropic.beta.messages.create({
      model: process.env.ANTHROPIC_MODEL || "claude-opus-5-5",
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system: buildSystemPrompt(ctx),
      messages: [{ role: "user", content: buildUserMessage(ctx) }],
    });
    if (response.stop_reason === "refusal") throw new AiError("refused");
    const text = response.content
      .map((b) => (b.type === "text" ? b.text : ""))
      .join("")
      .trim();
    if (!text) throw new AiError("empty");
    return text.slice(0, 4000);
  } catch (e) {
    if (e instanceof AiError) throw e;
    if (e instanceof Anthropic.RateLimitError) throw new AiError("rate_limited");
    if (e instanceof Anthropic.APIError) {
      console.error("[ai] API error", e.status);
      throw new AiError("upstream");
    }
    console.error("[ai] unexpected error", (e as Error).message);
    throw new AiError("upstream");
  }
}
