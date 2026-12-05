// Export one original 2×2 art board into the four lettered panels and reader thumbnails.
// Usage: node scripts/design/letter-reading-comic.mjs <comic-id> <source-image>
import { mkdir, readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { readingComics } from '../../lib/brand/reading-comics.mjs';
import { homeStories } from '../../lib/brand/home-stories.mjs';

const [id, sheet] = process.argv.slice(2);
const comic = readingComics[id];
if (!comic || !sheet) throw Error('Expected a comic ID and its 2×2 source image');
const onShelf = homeStories.some(story => story.id === id);
const dir = 'public/images/story-comics/' + id;
await mkdir(dir, { recursive: true });
const {width, height} = await sharp(sheet).metadata();
const cellWidth = Math.floor(width / 2);
const cellHeight = Math.floor(height / 2);
const font = 'Malgun Gothic, Noto Sans CJK KR, sans-serif';
const xml = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

function wrap(text) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? line + ' ' + word : word;
    const length = Array.from(next).reduce((n,ch) => n + (ch.charCodeAt(0) < 128 ? 0.53 : 1), 0);
    if (line && length > 18.8) { lines.push(line); line = word; }
    else line = next;
  }
  return [...lines, line];
}

for (const [index, panel] of comic.panels.entries()) {
  const inset = 5;
  const cell = await sharp(sheet).extract({
    left:index % 2 * cellWidth + inset, top:Math.floor(index / 2) * cellHeight + inset,
    width:cellWidth - inset * 2, height:cellHeight - inset * 2,
  }).png().toBuffer();
  if (!index && (onShelf || id.startsWith('basic-') || ['guide','moonlit'].includes(id))) {
    const widths = id.startsWith('basic-') ? [320,640] : onShelf ? [640] : [320];
    for (const w of widths) {
      await sharp(cell).resize(w, Math.round(w * 2 / 3), { position:'attention' })
        .webp({quality:74,effort:6}).toFile(dir + '/cover-' + w + '.webp');
    }
    if (onShelf) await sharp(cell).resize(320,400,{position:'attention'})
      .webp({quality:74,effort:6}).toFile(dir + '/shelf.webp');
  }
  const lines = wrap(panel.text);
  const top = 840 - 64 - 42 * lines.length - 40;
  const text = lines.map((line,n) => '<text x="58" y="'+(top + 80 + n*42)+'" font-size="32">'+xml(line)+'</text>').join('');
  const balloon = '<path d="M50 '+top+' H87 l-12 -24 49 24 H670 Q694 '+top+' 694 '+(top+24)+' V794 Q694 820 667 820 H51 Q26 820 26 795 V'+(top+24)+' Q26 '+top+' 50 '+top+'Z" fill="#fffefb" stroke="#2d2434" stroke-width="3"/>'+
    '<g font-family="'+font+'" fill="#262031"><text x="58" y="'+(top+36)+'" font-size="25" font-weight="bold" fill="#66455f">'+xml(panel.speaker)+'</text>'+text+'</g>';
  let detail = '';
  if (index === 1 && (id === 'basic-ziwei' || id === 'ziwei')) {
    const chart = JSON.parse(await readFile('docs/design/ziwei-counseling/sample-chart.json','utf8'));
    const palace = chart.palaces.find(row => row.id === 'career');
    detail = '<rect x="16" y="16" width="267" height="55" rx="8" fill="#3b3047"/><text x="149" y="52" text-anchor="middle" font-family="'+font+'" font-size="26" fill="#fff">'+xml(palace.name+' · '+palace.stars.map(s=>s.name).join(' '))+'</text>';
  }
  const overlay = '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="840">'+detail+balloon+'</svg>';
  const picture = await sharp(cell).resize(720,top+25,{fit:'cover',position:'centre'}).png().toBuffer();
  await sharp({create:{width:720,height:840,channels:3,background:'#f0ecf2'}})
    .composite([{input:picture,top:0,left:0},{input:Buffer.from(overlay),top:0,left:0}])
    .webp({quality:77,effort:6,smartSubsample:true}).toFile(dir+'/'+(index+1)+'.webp');
}
