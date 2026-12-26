// Reads a saved PDF of the State Department's embassy list with macOS's own PDF
// reader. Run by compare-list.mjs:
//   osascript -l JavaScript scripts/finder/read-list.js <list.pdf>
// Prints { cols, links }: the text of each half of each page, and the addresses
// of the interview instructions.
ObjC.import('Quartz');

// The page has two columns. Read straight across, their text mixes together.
const SPLIT = 184; // points from the left edge

function run([file]) {
  const doc = $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(file));
  if (doc.isNil()) throw new Error('Could not open the PDF: ' + file);
  const cols = [];
  const links = [];
  for (let i = 0; i < doc.pageCount; i++) {
    const page = doc.pageAtIndex(i);
    const { size } = page.boundsForBox($.kPDFDisplayBoxMediaBox);
    const notes = page.annotations;
    for (let j = 0; j < notes.count; j++) {
      const url = notes.objectAtIndex(j).URL;
      if (url && !url.isNil()) links.push(ObjC.unwrap(url.absoluteString));
    }
    for (const [x, width] of [[0, SPLIT], [SPLIT, size.width - SPLIT]]) {
      const text = page.selectionForRect({ origin: { x, y: 0 }, size: { width, height: size.height } });
      cols.push(text && !text.isNil() ? ObjC.unwrap(text.string) : '');
    }
  }
  return JSON.stringify({ cols, links });
}
