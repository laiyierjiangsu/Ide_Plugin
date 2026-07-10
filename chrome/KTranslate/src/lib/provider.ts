import type { ProviderConfig } from './types';

export interface TranslateRequest {
  // System + user prompt are built by the caller (see translate.ts).
  system: string;
  user: string;
  // Streaming callback; invoked with incremental text chunks.
  onChunk?: (delta: string) => void;
  signal?: AbortSignal;
}

// Abstraction over a translation backend. The first version ships a single
// OpenAI-compatible implementation, but the UI only depends on this interface.
export interface TranslationProvider {
  translate(req: TranslateRequest): Promise<string>;
}

export class ProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProviderError';
  }
}

function joinUrl(baseUrl: string, path: string): string {
  const base = baseUrl.replace(/\/+$/, '');
  return `${base}${path}`;
}

// OpenAI-compatible Chat Completions provider. Works with OpenAI, DeepSeek,
// Ollama and any compatible endpoint. Streams via SSE, falls back to a
// single non-streaming response when the endpoint does not stream.
export class OpenAICompatibleProvider implements TranslationProvider {
  constructor(private readonly config: ProviderConfig) {}

  async translate(req: TranslateRequest): Promise<string> {
    const wantStream = typeof req.onChunk === 'function';
    const url = joinUrl(this.config.baseUrl, '/chat/completions');

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (this.config.apiKey.trim()) {
      headers['Authorization'] = `Bearer ${this.config.apiKey.trim()}`;
    }

    let res: Response;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers,
        signal: req.signal,
        body: JSON.stringify({
          model: this.config.model,
          stream: wantStream,
          messages: [
            { role: 'system', content: req.system },
            { role: 'user', content: req.user },
          ],
        }),
      });
    } catch (e) {
      throw new ProviderError(`无法连接到模型端点：${(e as Error).message}`);
    }

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new ProviderError(`模型返回错误 ${res.status}：${truncate(body, 300) || res.statusText}`);
    }

    if (wantStream && res.body && res.headers.get('content-type')?.includes('text/event-stream')) {
      return this.readStream(res, req.onChunk!);
    }

    // Non-streaming response (or endpoint ignored stream flag).
    const data = await res.json().catch(() => null);
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== 'string') {
      throw new ProviderError('模型返回了无法解析的响应。');
    }
    req.onChunk?.(content);
    return content;
  }

  private async readStream(res: Response, onChunk: (delta: string) => void): Promise<string> {
    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let full = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (payload === '[DONE]') continue;
        try {
          const json = JSON.parse(payload);
          const delta = json?.choices?.[0]?.delta?.content;
          if (typeof delta === 'string' && delta.length > 0) {
            full += delta;
            onChunk(delta);
          }
        } catch {
          // Ignore keep-alive / non-JSON lines.
        }
      }
    }
    return full;
  }
}

function truncate(s: string, n: number): string {
  return s.length > n ? `${s.slice(0, n)}…` : s;
}

export function createProvider(config: ProviderConfig): TranslationProvider {
  return new OpenAICompatibleProvider(config);
}
