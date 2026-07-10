import type { Direction, Lang, ResolvedDirection } from './types';

const CJK_REGEX = /[\u4e00-\u9fff\u3400-\u4dbf]/g;
const LATIN_REGEX = /[A-Za-z]/g;

function count(text: string, re: RegExp): number {
  const m = text.match(re);
  return m ? m.length : 0;
}

// Heuristic classification limited to the first-version scope (zh/en).
// Returns the dominant language, or null when the text is neither
// predominantly Chinese nor English (e.g. other scripts) and should be ignored.
export function detectLang(text: string): Lang | null {
  const cjk = count(text, CJK_REGEX);
  const latin = count(text, LATIN_REGEX);

  if (cjk === 0 && latin === 0) {
    return null;
  }
  if (cjk > 0) {
    return 'zh';
  }
  // Only Latin letters and no CJK: treat as English.
  if (latin > 0) {
    return 'en';
  }
  return null;
}

// Resolve the effective translation direction for the given text.
// Returns null when the direction is 'auto' but the text cannot be classified.
export function resolveDirection(text: string, direction: Direction): ResolvedDirection | null {
  if (direction === 'zh2en') {
    return { source: 'zh', target: 'en' };
  }
  if (direction === 'en2zh') {
    return { source: 'en', target: 'zh' };
  }
  const lang = detectLang(text);
  if (lang === 'zh') {
    return { source: 'zh', target: 'en' };
  }
  if (lang === 'en') {
    return { source: 'en', target: 'zh' };
  }
  return null;
}

export function langName(lang: Lang): string {
  return lang === 'zh' ? '中文' : 'English';
}

// BCP-47 tag used for speech synthesis voice selection.
export function speechLang(lang: Lang): string {
  return lang === 'zh' ? 'zh-CN' : 'en-US';
}
