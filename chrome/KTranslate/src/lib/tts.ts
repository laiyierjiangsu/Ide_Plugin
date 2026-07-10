import type { Lang } from './types';
import { speechLang } from './lang';

// Speak text using the browser's built-in Web Speech API. Free, local, and
// offline-capable. Picks a voice matching the language, falling back to the
// default voice when none is available.
export function speak(text: string, lang: Lang): void {
  if (!('speechSynthesis' in window) || !text.trim()) {
    return;
  }
  window.speechSynthesis.cancel();

  const utter = new SpeechSynthesisUtterance(text);
  const tag = speechLang(lang);
  utter.lang = tag;

  const voices = window.speechSynthesis.getVoices();
  const match = voices.find((v) => v.lang === tag) ?? voices.find((v) => v.lang.startsWith(lang));
  if (match) {
    utter.voice = match;
  }
  window.speechSynthesis.speak(utter);
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}
