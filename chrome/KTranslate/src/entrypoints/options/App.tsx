import { useEffect, useState } from 'preact/hooks';
import {
  getProviderConfig,
  getVocabSyncFileConfig,
  setProviderConfig,
  setVocabSyncFileConfig,
} from '@/lib/config';
import { createProvider, ProviderError } from '@/lib/provider';
import {
  clearVocabSyncFileHandle,
  pickVocabSyncFile,
  saveVocabSyncFileHandle,
} from '@/lib/vocab-sync-file';

type Check = { kind: 'idle' | 'ok' | 'err'; message: string };

export function App() {
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('');
  const [touched, setTouched] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [check, setCheck] = useState<Check>({ kind: 'idle', message: '' });
  const [checking, setChecking] = useState(false);
  const [vocabFileName, setVocabFileName] = useState('');
  const [fileMsg, setFileMsg] = useState<Check>({ kind: 'idle', message: '' });

  useEffect(() => {
    getProviderConfig().then((c) => {
      setBaseUrl(c.baseUrl);
      setApiKey(c.apiKey);
      setModel(c.model);
    });
    getVocabSyncFileConfig().then((c) => setVocabFileName(c?.fileName ?? ''));
  }, []);

  const baseUrlInvalid = touched && !baseUrl.trim();
  const modelInvalid = touched && !model.trim();

  async function save() {
    setTouched(true);
    if (!baseUrl.trim() || !model.trim()) {
      setSavedMsg('');
      return;
    }
    await setProviderConfig({ baseUrl: baseUrl.trim(), apiKey: apiKey.trim(), model: model.trim() });
    setSavedMsg('已保存');
    setTimeout(() => setSavedMsg(''), 1500);
  }

  async function chooseVocabFile() {
    setFileMsg({ kind: 'idle', message: '' });
    try {
      const handle = await pickVocabSyncFile();
      await saveVocabSyncFileHandle(handle);
      await setVocabSyncFileConfig({ fileName: handle.name });
      setVocabFileName(handle.name);
      setFileMsg({ kind: 'ok', message: '已绑定同步文件。' });
    } catch (e) {
      const msg = e instanceof DOMException && e.name === 'AbortError'
        ? ''
        : (e as Error).message;
      if (msg) {
        setFileMsg({ kind: 'err', message: msg });
      }
    }
  }

  async function clearVocabFile() {
    await clearVocabSyncFileHandle();
    await setVocabSyncFileConfig(null);
    setVocabFileName('');
    setFileMsg({ kind: 'ok', message: '已清除同步文件配置。' });
  }

  // Optional connectivity self-check: a tiny translation round-trip.
  async function selfCheck() {
    if (!baseUrl.trim() || !model.trim()) {
      setTouched(true);
      return;
    }
    setChecking(true);
    setCheck({ kind: 'idle', message: '' });
    try {
      const provider = createProvider({
        baseUrl: baseUrl.trim(),
        apiKey: apiKey.trim(),
        model: model.trim(),
      });
      await provider.translate({
        system: 'You are a translation engine. Reply with the translation only.',
        user: 'hello',
      });
      setCheck({ kind: 'ok', message: '连接成功，端点与模型可用。' });
    } catch (e) {
      const msg = e instanceof ProviderError ? e.message : (e as Error).message;
      setCheck({ kind: 'err', message: msg });
    } finally {
      setChecking(false);
    }
  }

  return (
    <div class="wrap">
      <h1>KTranslate 设置</h1>
      <p class="hint">配置 OpenAI 兼容的大模型端点。所有信息仅保存在本地。</p>

      <div class="field">
        <label>Base URL</label>
        <input
          type="text"
          class={baseUrlInvalid ? 'invalid' : ''}
          placeholder="https://api.openai.com/v1"
          value={baseUrl}
          onInput={(e) => setBaseUrl((e.target as HTMLInputElement).value)}
        />
        <div class="hint">兼容 OpenAI / DeepSeek / Ollama 等，填写到 /v1 即可。</div>
        {baseUrlInvalid && <div class="status err">Base URL 不能为空</div>}
      </div>

      <div class="field">
        <label>API Key</label>
        <input
          type="password"
          placeholder="sk-…（本地端点可留空）"
          value={apiKey}
          onInput={(e) => setApiKey((e.target as HTMLInputElement).value)}
        />
        <div class="hint">仅本地存储，仅用于向上面的 Base URL 发起请求。</div>
        {!apiKey.trim() && <div class="status err">请填写 API Key 才能开始翻译（本地端点可留空）。</div>}
      </div>

      <div class="field">
        <label>Model</label>
        <input
          type="text"
          class={modelInvalid ? 'invalid' : ''}
          placeholder="gpt-4o-mini"
          value={model}
          onInput={(e) => setModel((e.target as HTMLInputElement).value)}
        />
        {modelInvalid && <div class="status err">Model 不能为空</div>}
      </div>

      <div class="actions">
        <button class="primary-btn" onClick={save}>
          保存
        </button>
        <button class="ghost-btn" disabled={checking} onClick={selfCheck}>
          {checking ? '检测中…' : '连通性自检'}
        </button>
        {savedMsg && <span class="status ok">{savedMsg}</span>}
        {check.kind === 'ok' && <span class="status ok">{check.message}</span>}
        {check.kind === 'err' && <span class="status err">{check.message}</span>}
      </div>

      <div class="field">
        <label>生词本同步 Markdown</label>
        <div class="file-row">
          <input type="text" value={vocabFileName || '未选择文件'} readOnly />
          <button class="ghost-btn" onClick={chooseVocabFile}>
            选择文件
          </button>
          <button class="ghost-btn" disabled={!vocabFileName} onClick={clearVocabFile}>
            清除
          </button>
        </div>
        <div class="hint">选择一个 .md 文件。之后在生词本页面点击“同步到 Markdown”手动覆盖写入。</div>
        {fileMsg.kind === 'ok' && <div class="status ok">{fileMsg.message}</div>}
        {fileMsg.kind === 'err' && <div class="status err">{fileMsg.message}</div>}
      </div>

      <div class="note">
        第一版仅支持中文 ⇄ 英文互译，检测到其他语言时会自动忽略。
        <br />
        快捷键默认 <strong>Alt+T</strong> 打开/关闭侧边栏，可在浏览器扩展快捷键设置中修改。
      </div>
    </div>
  );
}
