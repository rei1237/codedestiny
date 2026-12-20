import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {isScreenWebp} from '../../worker/lib/screen-image.js';

test('screen media checks embedded dimensions, chunk boundaries, frame count and file signature', async()=>{
  for(const alpha of [1,0.5]) for(const lossless of [false,true]){
    const image=await sharp({create:{width:31,height:24,channels:4,background:{r:14,g:40,b:63,alpha}}}).webp({lossless}).toBuffer();
    assert.equal(isScreenWebp(image,31,24),true);
    assert.equal(isScreenWebp(image,30,24),false);
    assert.equal(isScreenWebp(image,31,25),false);
    assert.equal(isScreenWebp(image.subarray(0,image.length-1),31,24),false);
    const changed=Buffer.from(image);
    changed.write('ANIM',12);
    assert.equal(isScreenWebp(changed,31,24),false);
    const trailing=Buffer.concat([image,Buffer.from('trailing bytes')]);
    trailing.writeUInt32LE(trailing.length-8,4);
    assert.equal(isScreenWebp(trailing,31,24),false);
  }
  assert.equal(isScreenWebp(Buffer.alloc(30),31,24),false);
});
