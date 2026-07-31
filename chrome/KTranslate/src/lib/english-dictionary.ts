export interface EnglishWordMetadata {
  phonetic: string;
  partsOfSpeech: string[];
}

interface DictionaryEntry {
  phonetic?: string;
  phonetics?: Array<{ text?: string }>;
  meanings?: Array<{ partOfSpeech?: string }>;
}

/** True only for a standalone English word that can be looked up reliably. */
export function isEnglishWord(text: string): boolean {
  return /^[A-Za-z]+(?:[-'][A-Za-z]+)*$/.test(text.trim());
}

// Uses the free Dictionary API. Failure is intentionally non-blocking: a
// translation remains useful even if a particular dictionary entry is absent.
export async function lookupEnglishWord(word: string, signal?: AbortSignal): Promise<EnglishWordMetadata | null> {
  const normalized = word.trim();
  if (!isEnglishWord(normalized)) return null;

  try {
    const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(normalized)}`, {
      signal,
    });
    if (!response.ok) return null;

    const entries = (await response.json()) as DictionaryEntry[];
    const entry = entries[0];
    if (!entry) return null;

    const phonetic = entry.phonetic
      || entry.phonetics?.find((item) => item.text?.trim())?.text
      || '';
    const partsOfSpeech = [...new Set(
      (entry.meanings ?? [])
        .map((meaning) => meaning.partOfSpeech?.trim())
        .filter((part): part is string => Boolean(part)),
    )];

    return phonetic || partsOfSpeech.length > 0 ? { phonetic, partsOfSpeech } : null;
  } catch {
    return null;
  }
}
