/**
 * Longest card excerpt in characters, "..." included: about three lines on
 * the narrowest card the related pages grid makes.
 */
export const CARD_EXCERPT_MAX = 80;

const ELLIPSIS = '...';

/** An ellipsis at the end: the description was already cut, often mid-word. */
const TRAILING_ELLIPSIS = /(…|\.{2,})$/;

/** Short words that read badly just before "...". */
const DANGLING = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'by', 'for', 'from', 'in', 'is', 'of', 'on', 'or', 'that', 'the',
  'to', 'which', 'with', 'your',
]);

/**
 * A guide's description shortened for a card: whole if it fits, else its
 * first sentence if that fits, else cut after a whole word with "...". A
 * description that already ends in an ellipsis loses its last word, which
 * may be cut short.
 */
export function cardExcerpt(description: string, max = CARD_EXCERPT_MAX): string {
  let text = description.trim().replace(/\s+/g, ' ');
  const alreadyCut = TRAILING_ELLIPSIS.test(text);
  if (alreadyCut) text = text.replace(/\s*\S*(…|\.{2,})$/, '');
  else if (text.length <= max) return text;

  const firstSentence = /^.+?[.!?](?=\s+[A-Z]|$)/.exec(text)?.[0];
  if (firstSentence && firstSentence.length <= max) return firstSentence;

  const room = max - ELLIPSIS.length;
  if (text.length > room) {
    const space = text.lastIndexOf(' ', room);
    text = text.slice(0, space > 0 ? space : room);
  }
  const words = text.split(' ');
  while (words.length > 1 && DANGLING.has(words[words.length - 1].toLowerCase().replace(/\W+$/, ''))) {
    words.pop();
  }
  return words.join(' ').replace(/[\s,;:.!?(–—-]+$/, '') + ELLIPSIS;
}
