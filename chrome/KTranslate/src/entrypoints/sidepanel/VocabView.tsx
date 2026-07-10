import { useEffect, useState } from 'preact/hooks';
import { vocabRepository } from '@/lib/vocab';
import type { VocabEntry } from '@/lib/types';

export function VocabView() {
  const [entries, setEntries] = useState<VocabEntry[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    vocabRepository.list().then(setEntries);
    return vocabRepository.watch(() => vocabRepository.list().then(setEntries));
  }, []);

  async function remove(word: string) {
    await vocabRepository.remove(word);
  }

  async function exportMarkdown() {
    const md = await vocabRepository.exportMarkdown();
    if (!md) return;
    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard may be unavailable; ignore.
    }
  }

  if (entries.length === 0) {
    return <div class="empty">还没有保存的生词。<br />翻译后点击“☆ 保存生词”即可收藏。</div>;
  }

  return (
    <div>
      <div class="row spread" style="margin-bottom:8px">
        <span class="muted">{entries.length} 个生词</span>
        <button class="primary-btn" onClick={exportMarkdown}>
          {copied ? '已复制 ✓' : '导出 Markdown'}
        </button>
      </div>
      {entries.map((e) => (
        <div class="vocab-item" key={e.word}>
          <div class="row spread">
            <span class="word">{e.word}</span>
            <button class="icon-btn" title="删除" onClick={() => remove(e.word)}>
              ✕
            </button>
          </div>
          <div class="tr">{e.translation}</div>
          {e.context && <div class="ctx">{e.context}</div>}
        </div>
      ))}
    </div>
  );
}
