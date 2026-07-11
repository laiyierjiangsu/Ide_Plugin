import { storage } from 'wxt/utils/storage';
import type { ProviderConfig, VocabSyncFileConfig } from './types';

// Provider config is stored in chrome.storage.local. API key never leaves the
// device except in requests to the user-configured baseUrl.
const providerItem = storage.defineItem<ProviderConfig>('local:providerConfig', {
  // Default provider config (DeepSeek). The API key is intentionally empty so
  // no secret is shipped in source; the user fills it in the settings page.
  fallback: {
    baseUrl: 'https://api.deepseek.com',
    apiKey: '',
    model: 'deepseek-chat',
  },
});

// Whether selected text on a page is translated automatically.
const autoTranslateItem = storage.defineItem<boolean>('local:autoTranslate', {
  fallback: true,
});

const vocabSyncFileItem = storage.defineItem<VocabSyncFileConfig | null>('local:vocabSyncFile', {
  fallback: null,
});

// Last text selected on a page. Written by the content script and watched by
// the side panel. Using storage (rather than runtime messages) makes delivery
// reliable regardless of whether the panel was listening at that moment.
export interface LastSelection {
  text: string;
  ts: number;
}

const lastSelectionItem = storage.defineItem<LastSelection | null>('local:lastSelection', {
  fallback: null,
});

export function setLastSelection(value: LastSelection): Promise<void> {
  return lastSelectionItem.setValue(value);
}

export function watchLastSelection(cb: (value: LastSelection | null) => void): () => void {
  return lastSelectionItem.watch(cb);
}

export async function getProviderConfig(): Promise<ProviderConfig> {
  return providerItem.getValue();
}

export async function setProviderConfig(config: ProviderConfig): Promise<void> {
  await providerItem.setValue(config);
}

export function watchProviderConfig(cb: (config: ProviderConfig) => void): () => void {
  return providerItem.watch(cb);
}

export async function getAutoTranslate(): Promise<boolean> {
  return autoTranslateItem.getValue();
}

export async function setAutoTranslate(value: boolean): Promise<void> {
  await autoTranslateItem.setValue(value);
}

export function watchAutoTranslate(cb: (value: boolean) => void): () => void {
  return autoTranslateItem.watch(cb);
}

export async function getVocabSyncFileConfig(): Promise<VocabSyncFileConfig | null> {
  return vocabSyncFileItem.getValue();
}

export async function setVocabSyncFileConfig(config: VocabSyncFileConfig | null): Promise<void> {
  await vocabSyncFileItem.setValue(config);
}

export function watchVocabSyncFileConfig(cb: (config: VocabSyncFileConfig | null) => void): () => void {
  return vocabSyncFileItem.watch(cb);
}

function isLocalEndpoint(baseUrl: string): boolean {
  return /localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]/i.test(baseUrl);
}

// A config is usable when baseUrl and model are present. Remote endpoints also
// require an API key; local endpoints (e.g. Ollama) may omit it.
export function isConfigReady(config: ProviderConfig): boolean {
  const base = config.baseUrl.trim();
  const model = config.model.trim();
  if (!base || !model) return false;
  if (!config.apiKey.trim() && !isLocalEndpoint(base)) return false;
  return true;
}
