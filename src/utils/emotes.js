/**
 * Splits chat text into plain strings and emotes. Chat text is untrusted, so
 * callers must insert the strings as text and never as HTML.
 *
 * @param {string} text
 * @param {(name: string) => string | undefined} findEmoteUrl
 * @returns {(string | { name: string, url: string })[] | null} Null when the
 * text has no emotes.
 */
export function splitEmotes(text, findEmoteUrl) {
  const parts = [];
  let plain = '';
  let found = false;

  for (const word of text.split(/(\s+)/)) {
    const url = findEmoteUrl(word);
    if (url) {
      if (plain) parts.push(plain);
      parts.push({ name: word, url });
      plain = '';
      found = true;
    } else {
      plain += word;
    }
  }
  if (plain) parts.push(plain);

  return found ? parts : null;
}
