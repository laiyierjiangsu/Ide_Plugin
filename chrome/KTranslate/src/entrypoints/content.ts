import { setLastSelection } from '@/lib/config';

export default defineContentScript({
  matches: ['<all_urls>'],
  // Inject into iframes too; some pages render content inside frames.
  allFrames: true,
  main() {
    let lastSent = '';
    let timer: ReturnType<typeof setTimeout> | undefined;

    // After the extension reloads/updates, a stale content script may keep
    // running with an invalidated context; any API call then throws. Detect
    // that and tear ourselves down instead of spamming errors.
    function contextValid(): boolean {
      try {
        return !!browser.runtime?.id;
      } catch {
        return false;
      }
    }

    function teardown() {
      clearTimeout(timer);
      document.removeEventListener('selectionchange', schedule, true);
      document.removeEventListener('mouseup', schedule, true);
    }

    function handleSelection() {
      if (!contextValid()) {
        teardown();
        return;
      }
      const selection = window.getSelection();
      const text = selection?.toString().trim() ?? '';
      if (!text || text === lastSent) return;
      lastSent = text;

      try {
        // Write to storage; the side panel watches this key. Reliable across
        // contexts regardless of whether the panel is currently open.
        setLastSelection({ text, ts: Date.now() }).catch(() => {});
      } catch {
        teardown();
      }
    }

    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(handleSelection, 200);
    }

    // selectionchange covers mouse, keyboard and double-click selection.
    document.addEventListener('selectionchange', schedule, true);
    document.addEventListener('mouseup', schedule, true);
  },
});
