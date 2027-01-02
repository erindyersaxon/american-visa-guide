// Returns the first username or private email address in a text, or null.
// Government addresses are public contacts, so they pass. It can't spot a
// plain name: whoever writes the text still has to keep those out.
const PATTERNS = [
  /(?<![\w.])\/?u\/[\w-]{2,}/i, // u/someone
  /reddit\.com\/u(ser)?\/[\w-]+/i,
  /(?<![\w.@/])@\w{2,}/, // @someone
  /[\w.+-]+@(?![\w.-]+\.gov\b)[\w-]+\.[\w.-]+/,
];

export function personalDetail(text) {
  for (const rx of PATTERNS) {
    const m = String(text).match(rx);
    if (m) return m[0];
  }
  return null;
}
