export interface SalutationResult {
  /** The full greeting line as it appeared in the source email. */
  line: string;
  /** The extracted recipient name/organization portion, if identifiable. */
  name?: string;
}

const JAPANESE_HONORIFIC_PATTERN = /^(.{1,30}?)(様|殿|先生|各位|御中)/;
const ENGLISH_GREETING_PATTERN = /^(Dear|Hi|Hello|Hey)\s+([^,\n]{1,50}),?/i;

/**
 * Scans the first few non-empty lines of an email body for a greeting/salutation
 * line (e.g. "田中様" or "Dear Mr. Tanaka,") so it can be reused as the opening
 * line of a new message.
 */
export function extractSalutation(bodyText: string): SalutationResult | null {
  const lines = bodyText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 5);

  for (const line of lines) {
    const jpMatch = line.match(JAPANESE_HONORIFIC_PATTERN);
    if (jpMatch) {
      return { line, name: jpMatch[1].trim() };
    }

    const enMatch = line.match(ENGLISH_GREETING_PATTERN);
    if (enMatch) {
      return { line, name: enMatch[2].trim() };
    }
  }

  return null;
}
