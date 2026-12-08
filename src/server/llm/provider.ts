/** Server-only adapter. A successful response is a candidate, not a validated answer. */
export type ProviderMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type ProviderConfig = {
  baseUrl: string;
  apiKey: string;
  model: string;
  timeoutMs?: number;
  maxOutputTokens?: number;
  nvidiaDisableThinking?: boolean;
};

export class ProviderError extends Error {
  constructor(
    public readonly code: "CONFIG" | "TIMEOUT" | "UNAVAILABLE" | "INVALID_RESPONSE",
    public readonly retryable: boolean,
  ) {
    super(`LLM provider error: ${code}`);
    this.name = "ProviderError";
  }
}

export function providerConfigFromEnv(env: Record<string, string | undefined> = process.env): ProviderConfig {
  const baseUrl = env.LLM_BASE_URL?.trim();
  const apiKey = env.LLM_API_KEY?.trim();
  const model = env.LLM_MODEL?.trim();
  const disableThinking = env.LLM_NVIDIA_DISABLE_THINKING;
  if (!baseUrl || !apiKey || !model) throw new ProviderError("CONFIG", false);
  if (disableThinking !== undefined && disableThinking !== "" && disableThinking !== "0" && disableThinking !== "1") throw new ProviderError("CONFIG", false);
  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new ProviderError("CONFIG", false);
  }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if ((url.protocol !== "https:" && !(local && url.protocol === "http:")) || url.username || url.password || url.search || url.hash) {
    throw new ProviderError("CONFIG", false);
  }
  if (disableThinking === "1" && (url.protocol !== "https:" || url.hostname !== "integrate.api.nvidia.com")) throw new ProviderError("CONFIG", false);
  return { baseUrl: url.toString().replace(/\/$/, ""), apiKey, model, ...(disableThinking === "1" ? { nvidiaDisableThinking: true } : {}) };
}

export async function generateCandidate(
  messages: ProviderMessage[],
  config: ProviderConfig = providerConfigFromEnv(),
  fetcher: typeof fetch = fetch,
) {
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 50 || messages.some((m) => !["system", "user", "assistant"].includes(m.role) || typeof m.content !== "string" || !m.content.trim() || m.content.length > 20_000)) {
    throw new ProviderError("CONFIG", false);
  }
  // Validate even caller-supplied config to prevent sending credentials to insecure URLs.
  if (config.nvidiaDisableThinking !== undefined && typeof config.nvidiaDisableThinking !== "boolean") throw new ProviderError("CONFIG", false);
  const checked = providerConfigFromEnv({ LLM_BASE_URL: config.baseUrl, LLM_API_KEY: config.apiKey, LLM_MODEL: config.model, LLM_NVIDIA_DISABLE_THINKING: config.nvidiaDisableThinking ? "1" : "0" });
  const timeoutMs = config.timeoutMs ?? 20_000;
  if (!Number.isInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 60_000) throw new ProviderError("CONFIG", false);
  if (config.maxOutputTokens !== undefined && (!Number.isInteger(config.maxOutputTokens) || config.maxOutputTokens < 1 || config.maxOutputTokens > 1024)) throw new ProviderError("CONFIG", false);
  const start = performance.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetcher(`${checked.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${checked.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: checked.model, messages, stream: false, ...(config.maxOutputTokens === undefined ? {} : { max_tokens: config.maxOutputTokens }), ...(checked.nvidiaDisableThinking ? { chat_template_kwargs: { enable_thinking: false } } : {}) }),
      signal: controller.signal,
      redirect: "error",
      cache: "no-store",
    });
    if (!response.ok) throw new ProviderError("UNAVAILABLE", response.status === 429 || response.status >= 500);
    let body: unknown;
    try {
      const reader = response.body?.getReader();
      if (!reader) throw new Error("Missing response body");
      const decoder = new TextDecoder();
      let text = "";
      let bytes = 0;
      while (true) {
        const part = await reader.read();
        if (part.done) break;
        bytes += part.value.byteLength;
        if (bytes > 1_000_000) {
          await reader.cancel();
          throw new Error("Response too large");
        }
        text += decoder.decode(part.value, { stream: true });
      }
      text += decoder.decode();
      body = JSON.parse(text);
    } catch {
      throw new ProviderError("INVALID_RESPONSE", false);
    }
    const data = body as { choices?: { message?: { content?: unknown } }[]; usage?: { prompt_tokens?: unknown; completion_tokens?: unknown } } | null;
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content.trim() || content.length > 100_000) throw new ProviderError("INVALID_RESPONSE", false);
    const tokenCount = (value: unknown) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
    return {
      content,
      model: checked.model,
      latencyMs: Math.round(performance.now() - start),
      usage: { promptTokens: tokenCount(data?.usage?.prompt_tokens), completionTokens: tokenCount(data?.usage?.completion_tokens) },
    };
  } catch (error) {
    if (controller.signal.aborted) throw new ProviderError("TIMEOUT", true);
    if (error instanceof ProviderError) throw error;
    throw new ProviderError("UNAVAILABLE", true);
  } finally {
    clearTimeout(timer);
  }
}
