const plainText = (text) => text.normalize('NFD').replace(/\p{Mn}/gu, '').toLowerCase();

/** True when the text contains the term, ignoring case and accents, like the searches of the API. */
export const containsText = (text, term) => plainText(text).includes(plainText(term));
