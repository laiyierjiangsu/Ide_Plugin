// Shared domain types for KTranslate.

// Supported languages for the first version: Chinese and English only.
export type Lang = 'zh' | 'en';

// Translation direction. 'auto' lets the app infer from the source text.
export type Direction = 'auto' | 'zh2en' | 'en2zh';

// OpenAI-compatible provider configuration. Stored locally only.
export interface ProviderConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
}

// Metadata for the optional markdown sync target. The real file handle is
// persisted in IndexedDB because chrome.storage.local cannot hold it.
export interface VocabSyncFileConfig {
  fileName: string;
}

// A single saved vocabulary entry.
export interface VocabEntry {
  // Normalized word/phrase acts as the dedupe key (see vocab.ts).
  word: string;
  translation: string;
  // The sentence/context the word was selected from (optional).
  context?: string;
  sourceLang: Lang;
  createdAt: number;
}

// Result of resolving a translation direction for some input text.
export interface ResolvedDirection {
  source: Lang;
  target: Lang;
}
