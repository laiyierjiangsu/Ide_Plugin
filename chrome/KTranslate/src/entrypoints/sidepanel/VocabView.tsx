import { useEffect, useState } from 'preact/hooks';
import { getVocabSyncFileConfig, watchVocabSyncFileConfig } from '@/lib/config';
import { speak } from '@/lib/tts';
import { renderVocabMarkdown, vocabRepository } from '@/lib/vocab';
import {
  ensureVocabSyncWritePermission,
  getVocabSyncFileHandle,
  writeVocabSyncFile,
} from '@/lib/vocab-sync-file';
import type { VocabEntry } from '@/lib/types';

export function VocabView() {
  const [entries, setEntries] = useState<VocabEntry[]>([]);
  const [syncFileName, setSyncFileName] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<{ kind: 'ok' | 'err'; message: string } | null>(null);

  useEffect(() => {
    vocabRepository.list().then(setEntries);
    return vocabRepository.watch(() => vocabRepository.list().then(setEntries));
  }, []);

  useEffect(() => {
    getVocabSyncFileConfig().then((config) => setSyncFileName(config?.fileName ?? ''));
    return watchVocabSyncFileConfig((config) => setSyncFileName(config?.fileName ?? ''));
  }, []);

  async function remove(word: string) {
    await vocabRepository.remove(word);
  }

  async function syncMarkdown() {
    setSyncMsg(null);
    setSyncing(true);
    try {
      const handle = await getVocabSyncFileHandle();
      if (!handle) {
        throw new Error('未找到同步文件，请先到设置页重新选择 Markdown 文件。');
      }
      const granted = await ensureVocabSyncWritePermission(handle);
      if (!granted) {
        throw new Error('没有获得文件写入权限。');
      }
      await writeVocabSyncFile(handle, renderVocabMarkdown(entries));
      setSyncMsg({ kind: 'ok', message: '已同步到 Markdown。' });
    } catch (e) {
      setSyncMsg({ kind: 'err', message: (e as Error).message });
    } finally {
      setSyncing(false);
    }
  }

  function readEnglish(entry: VocabEntry) {
    const text = entry.sourceLang === 'en' ? entry.word : entry.translation;
    speak(text, 'en');
  }

  return (
    <div>
      <div class="row spread" style="margin-bottom:8px">
        <span class="muted">{entries.length} 个生词</span>
        <button class="primary-btn" disabled={!syncFileName || syncing} onClick={syncMarkdown}>
          {syncing ? '同步中…' : '同步到 Markdown'}
        </button>
      </div>
      <div class="muted" style="margin-bottom:8px">
        {syncFileName ? `当前同步文件：${syncFileName}` : '未配置同步文件，请先到设置页选择 Markdown 文件。'}
      </div>
      {syncMsg && <div class={syncMsg.kind === 'ok' ? 'success' : 'error'}>{syncMsg.message}</div>}
      {entries.length === 0 && <div class="empty">还没有保存的生词。<br />翻译后点击“☆ 保存生词”即可收藏。</div>}
      {entries.map((e) => (
        <div class="vocab-item" key={e.word}>
          <div class="row spread">
            <span class="word">{e.word}</span>
            <div class="row">
              <button class="icon-btn" title="朗读英文" onClick={() => readEnglish(e)}>
                🔊
              </button>
              <button class="icon-btn" title="删除" onClick={() => remove(e.word)}>
                ✕
              </button>
            </div>
          </div>
          <div class="tr">{e.translation}</div>
          {e.context && <div class="ctx">{e.context}</div>}
        </div>
      ))}
    </div>
  );
}
