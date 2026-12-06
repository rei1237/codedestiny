// Export a 2×2 source sheet as four lettered panels and the existing shelf covers.
// Usage: node scripts/design/letter-reading-comic.mjs <comic-id> <source-image>
import {mkdir, rename} from 'node:fs/promises';
import sharp from 'sharp';
import {readingComics, readingComicPanelSize} from '../../lib/brand/reading-comics.mjs';
import {homeStories} from '../../lib/brand/home-stories.mjs';

const [id, sheet] = process.argv.slice(2);
const comic = readingComics[id];
if (!comic || !sheet) throw Error('Expected a comic ID and its 2×2 source image');
const dir = 'public/images/story-comics/' + id;
await mkdir(dir, {recursive: true});

const onShelf = homeStories.some(story => story.id === id);
const {width, height} = await sharp(sheet).metadata();
const cellWidth = Math.floor(width / 2);
const cellHeight = Math.floor(height / 2);
const {width: pageWidth, height: pageHeight} = readingComicPanelSize;
const font = 'Malgun Gothic, Noto Sans CJK KR, sans-serif';
const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const clamp = (x, min, max) => Math.max(min, Math.min(x, max));
const fontSize = 32;
const widths = new Map();

// Measure the same SVG font that is printed. Balance all lines, including the last.
async function inkWidth(text) {
  if (!widths.has(text)) {
    const sample = '<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="62"><text x="3" y="47" font-family="'+font+'" font-size="'+fontSize+'">'+escape(text)+'</text></svg>';
    const {info} = await sharp(Buffer.from(sample)).trim({background:'#00000000', threshold: 1}).png().toBuffer({resolveWithObject:true});
    widths.set(text, info.width);
  }
  return widths.get(text);
}

async function balancedLines(text, maxWidth) {
  const words = text.split(/\s+/);
  const best = [{lines: [], cost: 0}];
  for (let end = 1; end <= words.length; end++) {
    for (let start = end - 1; start >= 0; start--) {
      const line = words.slice(start, end).join(' ');
      const width = await inkWidth(line);
      if (width > maxWidth) break;
      const prior = best[start];
      if (!prior) continue;
      const count = prior.lines.length + 1;
      // Keep short modifiers with the noun they introduce, e.g. "새 역할" or "두 사람".
      const looseModifier = end < words.length && /^(새|제|내|네|한|두|세|그|이|각|어떤|다음|같은|다른)$/.test(words[end-1]);
      const cost = prior.cost + (maxWidth - width) ** 2 + (looseModifier ? maxWidth ** 2 : 0);
      if (!best[end] || count < best[end].lines.length || (count === best[end].lines.length && cost < best[end].cost)) {
        best[end] = {lines: [...prior.lines, {line, width}], cost};
      }
    }
  }
  const result = best[words.length]?.lines;
  if (!result?.length || result.length > 4) throw Error('Cannot fit dialogue for '+id+': '+text);
  return result;
}

for (const [index, panel] of comic.panels.entries()) {
  const inset = 5;
  const w = cellWidth - inset * 2, h = cellHeight - inset * 2;
  const cell = await sharp(sheet).extract({
    left: index % 2 * cellWidth + inset, top: Math.floor(index / 2) * cellHeight + inset, width: w, height: h,
  }).png().toBuffer();
  if (!index && (onShelf || id.startsWith('basic-') || ['guide','moonlit'].includes(id))) {
    const covers = id.startsWith('basic-') ? [320,640] : onShelf ? [640] : [320];
    for (const coverWidth of covers) {
      await sharp(cell).resize(coverWidth, Math.round(coverWidth * 2 / 3), {position:'attention'})
        .webp({quality:74,effort:6}).toFile(dir+'/cover-'+coverWidth+'.webp');
    }
    if (onShelf) await sharp(cell).resize(320,400,{position:'attention'})
      .webp({quality:74,effort:6}).toFile(dir+'/shelf.webp');
  }
  const padding = 28;
  const margin = 19;
  const maxWidth = pageWidth - 2 * (margin + padding) - 6;
  const lines = await balancedLines(panel.text, maxWidth);
  const bottom = pageHeight - 17;
  const top = bottom - (60 + 41 * lines.length);
  const pictureHeight = top + 14;
  const scale = Math.max(pageWidth / w, pictureHeight / h);
  // The reader sees a centre crop. Convert the face's source coordinate into that crop.
  if (!Number.isFinite(panel.speakerX) || panel.speakerX <= 0 || panel.speakerX >= 100) throw Error('Missing speaker position for '+id);
  const tip = Math.round(clamp(w * scale * panel.speakerX / 100 - (w * scale - pageWidth) / 2, margin, pageWidth - margin));
  const boxWidth = Math.min(pageWidth - 2*margin, Math.max(410, Math.max(...lines.map(row => row.width)) + 2*padding + 6));
  const left = Math.round(clamp(tip - boxWidth / 2, margin, pageWidth - margin - boxWidth));
  const right = left + boxWidth;
  const base = Math.round(clamp(tip + (pageWidth / 2 - tip) * .13, left + 47, right - 47));
  const radius = 23;
  const outline = [
    'M',left+radius,top,'H',base-17,'L',tip,top-38,'L',base+17,top,'H',right-radius,
    'Q',right,top,right,top+radius,'V',bottom-radius,'Q',right,bottom,right-radius,bottom,
    'H',left+radius,'Q',left,bottom,left,bottom-radius,'V',top+radius,'Q',left,top,left+radius,top,'Z',
  ].join(' ');
  const textX = left + padding;
  const dialogue = lines.map(({line},n)=>'<text x="'+textX+'" y="'+(top+78+n*41)+'" font-size="'+fontSize+'">'+escape(line)+'</text>').join('');
  const overlay = '<svg xmlns="http://www.w3.org/2000/svg" width="'+pageWidth+'" height="'+pageHeight+'"><path d="'+outline+'" stroke-linejoin="round" stroke-width="3" stroke="#382c3a" fill="#fffdfa"/><g font-family="'+font+'" fill="#29232a"><text x="'+textX+'" y="'+(top+35)+'" font-weight="bold" font-size="26" fill="#67485f">'+escape(panel.speaker)+'</text>'+dialogue+'</g></svg>';
  const picture = await sharp(cell).resize(pageWidth,pictureHeight,{fit:'cover',position:'centre'}).png().toBuffer();
  const output = dir+'/'+(index+1)+'.webp';
  const temporary = output+'.'+process.pid+'.tmp';
  await sharp({create:{width:pageWidth,height:pageHeight,channels:3,background:'#f2edf1'}})
    .composite([{input:picture,top:0,left:0},{input:Buffer.from(overlay),top:0,left:0}])
    .webp({quality:70,effort:6,smartSubsample:true}).toFile(temporary);
  await rename(temporary, output);
}
