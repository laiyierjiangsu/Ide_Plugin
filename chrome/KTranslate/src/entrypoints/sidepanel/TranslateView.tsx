import { useEffect, useRef, useState } from 'preact/hooks';
import { translateText, SkippedError } from '@/lib/translate';
import { ProviderError } from '@/lib/provider';
import type { Direction, ResolvedDirection } from '@/lib/types';
import { speak, isSpeechSupported } from '@/lib/tts';
import { vocabRepository } from '@/lib/vocab';
import { isEnglishWord, lookupEnglishWord, type EnglishWordMetadata } from '@/lib/english-dictionary';

// A selection pushed from the page. `ts` changes on every selection so the
// same text can be re-translated.
export interface IncomingText {
  text: string;
  ts: number;
}

interface Props {
  autoTranslate: boolean;
  incoming: IncomingText | null;
}

// ⇄ cycles: auto -> zh2en -> en2zh -> auto.
const DIR_CYCLE: Direction[] = ['auto', 'zh2en', 'en2zh'];

function dirLabels(dir: Direction): { left: string; right: string } {
  switch (dir) {
    case 'zh2en':
      return { left: '中文', right: 'English' };
    case 'en2zh':
      return { left: 'English', right: '中文' };
    default:
      return { left: '自动检测', right: '自动' };
  }
}

export function TranslateView(props: Props) {
  const [input, setInput] = useState('');
  const [direction, setDirection] = useState<Direction>('auto');
  const [translated, setTranslated] = useState('');
  const [resolved, setResolved] = useState<ResolvedDirection | null>(null);
  const [sourceText, setSourceText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [sourceMetadata, setSourceMetadata] = useState<EnglishWordMetadata | null | undefined>(null);
  const [translationMetadata, setTranslationMetadata] = useState<EnglishWordMetadata | null | undefined>(null);

  const abortRef = useRef<AbortController | null>(null);
  const lookupIdRef = useRef(0);

  async function run(text: string, dir: Direction) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError('');
    setSaved(false);
    setTranslated('');
    setResolved(null);
    setSourceMetadata(isEnglishWord(text) ? undefined : null);
    setTranslationMetadata(null);
    setSourceText(text.trim());
    setLoading(true);

    let acc = '';
    try {
      const result = await translateText(
        text,
        dir,
        (delta) => {
          acc += delta;
          setTranslated(acc);
        },
        controller.signal,
      );
      setTranslated(result.text);
      setResolved(result.resolved);
      setTranslationMetadata(isEnglishWord(result.text) ? undefined : null);
      const lookupId = ++lookupIdRef.current;
      void Promise.all([
        lookupEnglishWord(text.trim(), controller.signal),
        lookupEnglishWord(result.text, controller.signal),
      ]).then(([source, translation]) => {
        if (lookupId !== lookupIdRef.current || controller.signal.aborted) return;
        setSourceMetadata(source);
        setTranslationMetadata(translation);
      });
    } catch (e) {
      if (controller.signal.aborted) return;
      if (e instanceof SkippedError) {
        // Empty or unsupported language: ignore silently per spec.
        setSourceText('');
      } else if (e instanceof ProviderError) {
        setError(e.message);
      } else {
        setError(`翻译失败：${(e as Error).message}`);
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  // Use refs so the selection effect always reads the latest values without
  // re-running when direction or the toggle change.
  const directionRef = useRef(direction);
  directionRef.current = direction;
  const autoRef = useRef(props.autoTranslate);
  autoRef.current = props.autoTranslate;

  useEffect(() => {
    if (!props.incoming) return;
    setInput(props.incoming.text);
    if (autoRef.current) {
      run(props.incoming.text, directionRef.current);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.incoming?.ts]);

  function onTranslateClick() {
    if (input.trim()) run(input, direction);
  }

  function cycleDirection() {
    const idx = DIR_CYCLE.indexOf(direction);
    setDirection(DIR_CYCLE[(idx + 1) % DIR_CYCLE.length]);
  }

  async function saveWord() {
    if (!sourceText || !translated || !resolved) return;
    await vocabRepository.add({
      word: sourceText,
      translation: translated,
      sourceLang: resolved.source,
      createdAt: Date.now(),
    });
    setSaved(true);
  }

  const labels = dirLabels(direction);
  const speechOk = isSpeechSupported();

  function renderWordMetadata(word: string, metadata: EnglishWordMetadata | null | undefined) {
    if (!isEnglishWord(word)) return null;
    return (
      <div class="word-metadata">
        {metadata?.phonetic && <span>音标 {metadata.phonetic}</span>}
        {metadata?.partsOfSpeech.length ? <span>词性 {metadata.partsOfSpeech.join('、')}</span> : null}
        {metadata === undefined && <span class="muted">正在查询音标和词性…</span>}
        {metadata === null && <span class="muted">暂未找到音标和词性</span>}
      </div>
    );
  }

  return (
    <div>
      <div class="dir-bar">
        <span class="chip">{labels.left}</span>
        <button class="swap-btn" title="切换翻译方向" onClick={cycleDirection}>
          ⇄
        </button>
        <span class="chip">{labels.right}</span>
      </div>

      <textarea
        placeholder="输入要翻译的文本（中 / 英），回车翻译，Shift+回车换行…"
        value={input}
        onInput={(e) => setInput((e.target as HTMLTextAreaElement).value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
            e.preventDefault();
            if (input.trim() && !loading) run(input, direction);
          }
        }}
      />
      <div class="row spread" style="margin-top:8px">
        <span class="muted">{loading ? '翻译中…' : ''}</span>
        <button class="primary-btn" disabled={loading || !input.trim()} onClick={onTranslateClick}>
          翻译
        </button>
      </div>

      {sourceText && (
        <div class="card">
          <div class="label">原文</div>
          <div class="text">{sourceText}</div>
          {renderWordMetadata(sourceText, sourceMetadata)}
          {speechOk && resolved && (
            <div class="toolbar">
              <button class="icon-btn" title="朗读原文" onClick={() => speak(sourceText, resolved.source)}>
                🔊 朗读
              </button>
            </div>
          )}
        </div>
      )}

      {translated && (
        <div class="card">
          <div class="label">译文</div>
          <div class="text">{translated}</div>
          {renderWordMetadata(translated, translationMetadata)}
          {resolved && (
            <div class="toolbar">
              {speechOk && (
                <button class="icon-btn" title="朗读译文" onClick={() => speak(translated, resolved.target)}>
                  🔊 朗读
                </button>
              )}
              <button class="icon-btn" title="保存到生词本" onClick={saveWord}>
                {saved ? '★ 已保存' : '☆ 保存生词'}
              </button>
            </div>
          )}
        </div>
      )}

      {error && <div class="error">{error}</div>}
    </div>
  );
}
