// Use the native `chrome` API here (not WXT's `browser` wrapper). chrome.
// sidePanel.open() must run synchronously within the user-gesture call stack;
// the promise-wrapping in `browser` drops that gesture and the call fails.
declare const chrome: any;

// Maps a window id to the connected side panel port. A live port keeps the
// service worker alive while the panel is open, giving a reliable open/close
// signal for toggling.
const panelPorts = new Map<number, any>();

export default defineBackground(() => {
  // Open the side panel when the toolbar icon is clicked.
  chrome.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((e: any) => console.error('[KTranslate] setPanelBehavior failed', e));

  // Track side panel connections to know which windows have it open.
  chrome.runtime.onConnect.addListener((port: any) => {
    if (port.name !== 'sidepanel') return;
    let windowId: number | undefined;
    port.onMessage.addListener((m: any) => {
      if (m?.type === 'hello' && typeof m.windowId === 'number') {
        windowId = m.windowId;
        panelPorts.set(m.windowId, port);
      }
    });
    port.onDisconnect.addListener(() => {
      if (windowId !== undefined) panelPorts.delete(windowId);
    });
  });

  // Toggle the side panel via the keyboard command. open() is called
  // synchronously (no await) using the tab from the listener to keep the
  // user gesture intact.
  chrome.commands.onCommand.addListener((command: string, tab: any) => {
    if (command !== 'toggle-panel') return;
    const wid = tab?.windowId;
    if (wid == null) return;

    const port = panelPorts.get(wid);
    if (port) {
      // Panel is open: ask it to close itself.
      port.postMessage({ type: 'close' });
    } else {
      chrome.sidePanel
        .open({ windowId: wid })
        .catch((e: any) => console.error('[KTranslate] sidePanel.open failed', e));
    }
  });
});
