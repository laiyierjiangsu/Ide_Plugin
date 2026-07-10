// Runtime message contracts between content script and side panel.

// Broadcast by the content script when the user selects text on a page;
// received directly by the side panel.
export interface TranslateSelectionMessage {
  type: 'translate-selection';
  text: string;
}

export function isTranslateSelectionMessage(msg: unknown): msg is TranslateSelectionMessage {
  return (
    typeof msg === 'object' &&
    msg !== null &&
    (msg as { type?: string }).type === 'translate-selection' &&
    typeof (msg as { text?: unknown }).text === 'string'
  );
}
