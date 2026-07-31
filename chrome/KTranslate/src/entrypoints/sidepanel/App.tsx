import { useEffect, useState } from 'preact/hooks';
import {
  getAutoTranslate,
  setAutoTranslate,
  watchAutoTranslate,
  watchLastSelection,
} from '@/lib/config';
import { TranslateView, type IncomingText } from './TranslateView';
import { VocabView } from './VocabView';

type Tab = 'translate' | 'vocab';

export function App() {
  const [tab, setTab] = useState<Tab>('translate');
  const [autoTranslate, setAuto] = useState(true);
  const [incoming, setIncoming] = useState<IncomingText | null>(null);
  const version = browser.runtime.getManifest().version;

  // Keep a live port to the background so it can detect open/close (toggle)
  // and ask us to close ourselves.
  useEffect(() => {
    let port: ReturnType<typeof browser.runtime.connect> | undefined;
    browser.windows.getCurrent().then((w) => {
      port = browser.runtime.connect({ name: 'sidepanel' });
      port.postMessage({ type: 'hello', windowId: w.id });
      port.onMessage.addListener((m: any) => {
        if (m?.type === 'close') window.close();
      });
    });
    return () => port?.disconnect();
  }, []);

  // Load and watch the auto-translate preference.
  useEffect(() => {
    getAutoTranslate().then(setAuto);
    return watchAutoTranslate(setAuto);
  }, []);

  // Watch the page selection written by the content script (live selection
  // while the panel is open). Requires the page to have the content script,
  // i.e. pages loaded after the extension was installed/updated.
  useEffect(() => {
    return watchLastSelection((v) => {
      if (v?.text) {
        setTab('translate');
        setIncoming({ text: v.text, ts: v.ts });
      }
    });
  }, []);

  // Fallback on open: read whatever is already selected in the active tab,
  // independent of the content script. Covers "select first, then open panel".
  useEffect(() => {
    browser.tabs
      .query({ active: true, currentWindow: true })
      .then(async ([tab]) => {
        if (!tab?.id) return;
        const results = await browser.scripting.executeScript({
          target: { tabId: tab.id },
          func: () => window.getSelection()?.toString() ?? '',
        });
        const text = String(results?.[0]?.result ?? '').trim();
        if (text) {
          setTab('translate');
          setIncoming({ text, ts: Date.now() });
        }
      })
      .catch(() => {});
  }, []);

  async function toggleAuto() {
    const next = !autoTranslate;
    setAuto(next);
    await setAutoTranslate(next);
  }

  return (
    <div class="app">
      <header class="header">
        <h1>KTranslate <span class="version">v{version}</span></h1>
        <div class="row">
          <button class="icon-btn" title="设置" onClick={() => browser.runtime.openOptionsPage()}>
            ⚙︎
          </button>
          <button class="icon-btn" title="关闭面板" onClick={() => window.close()}>
            ✕
          </button>
        </div>
      </header>

      <div class="tabs">
        <button class={`tab ${tab === 'translate' ? 'active' : ''}`} onClick={() => setTab('translate')}>
          翻译
        </button>
        <button class={`tab ${tab === 'vocab' ? 'active' : ''}`} onClick={() => setTab('vocab')}>
          生词本
        </button>
      </div>

      <div class="content">
        {tab === 'translate' ? (
          <>
            <label class="toggle">
              <input type="checkbox" checked={autoTranslate} onChange={toggleAuto} />
              选中文本后自动翻译
            </label>
            <TranslateView autoTranslate={autoTranslate} incoming={incoming} />
          </>
        ) : (
          <VocabView />
        )}
      </div>
    </div>
  );
}
