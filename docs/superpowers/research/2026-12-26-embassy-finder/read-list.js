ObjC.import('Quartz');
function run(a){const d=$.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(a[0]));const cols=[],links=[],xs=[];
for(let i=0;i<d.pageCount;i++){const p=d.pageAtIndex(i),b=p.boundsForBox($.kPDFDisplayBoxMediaBox),an=p.annotations;const L=[];
for(let j=0;j<an.count;j++){const o=an.objectAtIndex(j),u=o.URL;if(u&&!u.isNil()){const s=ObjC.unwrap(u.absoluteString);if(/Supplements_by_Post/.test(s)){const r=o.bounds;L.push(r.origin.x);links.push(s);}}}
xs.push(L.map(Math.round));
const mid=184;
for(const [x,w] of [[0,mid],[mid,b.size.width-mid]]){const s=p.selectionForRect({origin:{x:x,y:0},size:{width:w,height:b.size.height}});cols.push(s&&!s.isNil()?ObjC.unwrap(s.string):'');}}
return JSON.stringify({cols,links,xs});}
