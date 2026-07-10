import { storage } from 'wxt/utils/storage';
import type { VocabEntry } from './types';

const vocabItem = storage.defineItem<VocabEntry[]>('local:vocab', {
  fallback: [],
});

function normalizeKey(word: string): string {
  return word.trim().toLowerCase();
}

// Storage-agnostic interface for vocabulary access. The UI depends only on
// this; the first version ships LocalVocabRepository, leaving room for a
// future remote-sync implementation.
export interface VocabRepository {
  list(): Promise<VocabEntry[]>;
  add(entry: VocabEntry): Promise<void>;
  remove(word: string): Promise<void>;
  clear(): Promise<void>;
  exportMarkdown(): Promise<string>;
  watch(cb: (entries: VocabEntry[]) => void): () => void;
}

// chrome.storage.local backed implementation.
export class LocalVocabRepository implements VocabRepository {
  async list(): Promise<VocabEntry[]> {
    const entries = await vocabItem.getValue();
    return [...entries].sort((a, b) => b.createdAt - a.createdAt);
  }

  async add(entry: VocabEntry): Promise<void> {
    const entries = await vocabItem.getValue();
    const key = normalizeKey(entry.word);
    const idx = entries.findIndex((e) => normalizeKey(e.word) === key);
    if (idx >= 0) {
      // Update existing entry instead of inserting a duplicate.
      entries[idx] = { ...entries[idx], ...entry };
    } else {
      entries.push(entry);
    }
    await vocabItem.setValue(entries);
  }

  async remove(word: string): Promise<void> {
    const entries = await vocabItem.getValue();
    const key = normalizeKey(word);
    await vocabItem.setValue(entries.filter((e) => normalizeKey(e.word) !== key));
  }

  async clear(): Promise<void> {
    await vocabItem.setValue([]);
  }

  async exportMarkdown(): Promise<string> {
    const entries = await this.list();
    if (entries.length === 0) {
      return '';
    }
    const lines = ['# KTranslate 生词本', '', '| 生词 | 译文 | 上下文 |', '| --- | --- | --- |'];
    for (const e of entries) {
      const ctx = (e.context ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
      const word = e.word.replace(/\|/g, '\\|');
      const tr = e.translation.replace(/\|/g, '\\|').replace(/\n/g, ' ');
      lines.push(`| ${word} | ${tr} | ${ctx} |`);
    }
    return lines.join('\n');
  }

  watch(cb: (entries: VocabEntry[]) => void): () => void {
    return vocabItem.watch(cb);
  }
}

export const vocabRepository: VocabRepository = new LocalVocabRepository();
