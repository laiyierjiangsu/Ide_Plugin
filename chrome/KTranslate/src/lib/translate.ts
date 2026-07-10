import { getProviderConfig, isConfigReady } from './config';
import { resolveDirection } from './lang';
import { createProvider, ProviderError } from './provider';
import type { Direction, ResolvedDirection } from './types';
import { langName } from './lang';

export interface TranslateResult {
  text: string;
  resolved: ResolvedDirection;
}

// Reason the input was ignored without being an error.
export type SkipReason = 'unsupported-language' | 'empty';

export class SkippedError extends Error {
  constructor(public readonly reason: SkipReason) {
    super(reason);
    this.name = 'SkippedError';
  }
}

function isSingleEnglishWord(text: string, resolved: ResolvedDirection): boolean {
  if (resolved.source !== 'en' || resolved.target !== 'zh') {
    return false;
  }
  return /^[A-Za-z]+(?:[-'][A-Za-z]+)*$/.test(text);
}

function buildPrompt(text: string, resolved: ResolvedDirection): string {
  if (isSingleEnglishWord(text, resolved)) {
    return [
      `You are an English-Chinese dictionary. The user input is a single English word.`,
      'List the common Chinese meanings of that word like a dictionary entry.',
      'Output ONLY the Chinese meanings.',
      'Put each meaning on its own line and number them with 1., 2., 3., ...',
      'Do not include English explanations, examples, part-of-speech labels, quotes, or any extra commentary.',
      'Cover the major common senses, and avoid collapsing multiple distinct meanings into only one item.',
    ].join(' ');
  }

  return [
    `You are a translation engine. Translate the user's text from ${langName(resolved.source)} to ${langName(resolved.target)}.`,
    'Only translate between Chinese and English.',
    'Output ONLY the translated text, with no explanations, quotes, or extra commentary.',
  ].join(' ');
}

// Translate text, resolving direction first. Throws SkippedError when the
// input is empty or not Chinese/English (caller decides to ignore silently).
// Throws ProviderError when the model/network fails (caller shows the message).
export async function translateText(
  rawText: string,
  direction: Direction,
  onChunk?: (delta: string) => void,
  signal?: AbortSignal,
): Promise<TranslateResult> {
  const text = rawText.trim();
  if (!text) {
    throw new SkippedError('empty');
  }

  const resolved = resolveDirection(text, direction);
  if (!resolved) {
    throw new SkippedError('unsupported-language');
  }

  const config = await getProviderConfig();
  if (!isConfigReady(config)) {
    throw new ProviderError('尚未配置模型 API，请点击右上角设置，填写 API Key（以及 Base URL 和模型）。');
  }

  const provider = createProvider(config);
  const out = await provider.translate({
    system: buildPrompt(text, resolved),
    user: text,
    onChunk,
    signal,
  });

  return { text: out.trim(), resolved };
}
