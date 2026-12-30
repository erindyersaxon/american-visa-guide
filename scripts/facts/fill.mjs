// Writes the figures in data/facts.json into the pages. A figure is marked
// where it stands in a sentence:
//   <span data-fact="fee.nvc.visa">$325</span>
// and a sentence only Erin can reword is marked data-fact-review instead.
// See docs/shared-facts.md.

const MARK = /<(span|time)\b[^>]*\sdata-fact=\\?"([^"\\]+)\\?"[^>]*>([^<]*)<\/\1>/g;
const REVIEW = /<(\w+)\b[^>]*\sdata-fact-review=\\?"([^"\\]+)\\?"[^>]*>([\s\S]*?)<\/\1>/g;
const plain = (s) => s.replace(/&pound;/g, '£');

export function fillMarks(source, values, where) {
  const lookUp = (name) => {
    if (!values.has(name)) throw new Error(`${where}: no stored figure is called ${name}`);
    return values.get(name);
  };
  const changes = new Map();
  let filled = 0;
  const out = source.replace(MARK, (all, tag, name, old) => {
    filled += 1;
    const { text, label } = lookUp(name);
    if (plain(old) === text) return all;
    if (!changes.has(name)) changes.set(name, { name, label, from: plain(old), to: text });
    return all.slice(0, all.lastIndexOf(old + '</')) + text + `</${tag}>`;
  });
  const marked = [...source.matchAll(/\sdata-fact=\\?"([^"\\]+)/g)].map((m) => m[1]);
  if (marked.length !== filled) {
    marked.forEach(lookUp);
    throw new Error(`${where}: ${marked.length - filled} mark(s) cannot be filled. Put each on a span or time that holds only the figure: ${[...new Set(marked)].join(', ')}`);
  }
  const review = [...source.matchAll(REVIEW)].map(([, , names, text]) => ({ names: names.split(/\s+/), text: text.replace(/<[^>]+>/g, '') }));
  review.forEach((r) => r.names.forEach(lookUp));
  return { source: out, changes: [...changes.values()], review };
}
