// Rebuild the Korean lettering from the editable art and script.
// Usage: node scripts/design/letter-reading-comic.mjs <comic-id>
import { mkdir, readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { readingComics } from '../../lib/brand/reading-comics.mjs';
import { homeStories } from '../../lib/brand/home-stories.mjs';

const [id, sheet = 'content/reading-comics/art/' + id + '.webp'] = process.argv.slice(2);
const comic = readingComics[id];
if (!comic || !sheet) throw new Error('Expected a reading comic ID and its 2×2 source sheet');
const onShelf = homeStories.some(story => story.id === id);
const dir = 'public/images/reading-comics/' + id;
await mkdir(dir, { recursive: true });
const { width, height } = await sharp(sheet).metadata();
const cellWidth = Math.floor(width / 2);
const cellHeight = Math.floor(height / 2);
const escape = str => str.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const font = 'Malgun Gothic, Noto Sans CJK KR, sans-serif';
function wrap(text) {
  const lines = [];
  let line = '';
  const measure = str => Array.from(str).reduce((sum, ch) => sum + (ch.charCodeAt(0) < 128 ? .53 : 1), 0);
  for (const word of text.split(' ')) {
    const next = line ? line + ' ' + word : word;
    if (line && measure(next) > 18.2) { lines.push(line); line = word; }
    else line = next;
  }
  return [...lines, line];
}

for (const [index, panel] of comic.panels.entries()) {
  const inset = 4;
  const cell = await sharp(sheet).extract({
    left: index % 2 * cellWidth + inset, top: Math.floor(index / 2) * cellHeight + inset,
    width: cellWidth - inset * 2, height: cellHeight - inset * 2,
  }).png().toBuffer();
  if (index === 0 && (onShelf || id.startsWith('basic-') || ['guide','moonlit'].includes(id))) {
    const widths = id.startsWith('basic-') ? [320, 640] : onShelf ? [640] : [320];
    for (const w of widths) {
      await sharp(cell).resize(w, Math.round(w * 2 / 3), { position: 'attention' }).webp({quality:83}).toFile(dir + '/cover-' + w + '.webp');
    }
    if (onShelf) await sharp(cell).resize(320, 400, {position:'attention'}).webp({quality:82}).toFile(dir + '/shelf.webp');
  }
  const lines = wrap(panel.text);
  const bubbleTop = 840 - 42 - 64 - 44 * lines.length;
  const bubble = '<path fill="#fffaf0" stroke="#392b35" stroke-width="3" d="M52 '+bubbleTop+
    'h30l-13 -24 55 24h544q20 0 20 20v'+(812-bubbleTop-40)+'q0 20 -20 20H52q-20 0 -20 -20V'+(bubbleTop+20)+'q0 -20 20 -20z"/>';
  const lettering = '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="840">'+bubble+
    '<g font-family="'+font+'"><text x="59" y="'+(bubbleTop+37)+'" font-size="24" fill="#7b4655" font-weight="bold">'+escape(panel.speaker)+'</text>'+
    lines.map((line,i)=>'<text x="59" y="'+(bubbleTop+84+i*44)+'" font-size="32" fill="#261e27">'+escape(line)+'</text>').join('')+'</g></svg>';
  const layers = [{input:await sharp(cell).resize(720, bubbleTop + 26,{fit:'cover',position:'centre'}).png().toBuffer(),top:0,left:0}];
  if (id === 'basic-ziwei' && index === 0) {
    const chart = JSON.parse(await readFile('docs/design/ziwei-counseling/sample-chart.json','utf8'));
    // The twelve printed cells on Musung's board, clockwise from the upper left.
    const centers = [['사',250,316],['오',343,320],['미',436,320],['신',525,317],
      ['유',534,404],['술',536,489],['해',544,581],['자',441,581],
      ['축',340,581],['인',238,581],['묘',242,489],['진',247,404]];
    const labels = centers.map(([branch,x,y]) => {
      const palace = chart.palaces.find(row => row.branch === branch);
      const name = palace.name === '교우궁' ? '노복궁' : palace.name;
      return '<text x="'+x+'" y="'+y+'" font-weight="bold" font-size="21">'+name+'</text>'+
        '<text x="'+x+'" y="'+(y+24)+'" font-size="16">'+palace.stars.map(star=>star.name).join('·')+'</text>';
    }).join('');
    layers.push({input:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="720" height="840"><g text-anchor="middle" font-family="'+font+'" fill="#483142">'+labels+'<text x="390" y="449" font-size="25">예시 명반</text></g></svg>'),left:0,top:0});
  }
  let insetTitle;
  if ((id === 'basic-ziwei' && index === 1) || (id === 'ziwei' && index === 0)) {
    const chart = JSON.parse(await readFile('docs/design/ziwei-counseling/sample-chart.json','utf8'));
    const palace = chart.palaces.find(p => p.id === 'career');
    insetTitle = palace.name + ' · ' + palace.stars.map(star => star.name).join(' ');
  }
  // The public Vedic example follows the Cancer ascendant in lib/dev-preview/fixtures/vedic.ts.
  if (id === 'basic-vedic' && index === 0) insetTitle = '라그나 · 게자리';
  if (insetTitle) {
    const label = '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="77"><rect x="2" y="2" width="296" height="73" rx="5" fill="#382e45" stroke="#d9bf92" stroke-width="3"/><text x="150" y="50" text-anchor="middle" font-family="'+font+'" font-size="31" fill="#fff5da">'+escape(insetTitle)+'</text></svg>';
    layers.push({input:Buffer.from(label),left:18,top:20});
  }
  layers.push({input: Buffer.from(lettering),left:0,top:0});
  await sharp({create:{width:720,height:840,channels:3,background:'#e8dbc9'}}).composite(layers)
    .webp({quality:86, effort:5}).toFile(dir + '/' + (index + 1) + '.webp');
}
