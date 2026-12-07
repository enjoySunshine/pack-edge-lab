import { createHash } from 'node:crypto';
import { Image } from '../lib/index.js';

const width = 480;
const height = 360;
const data = new Uint8Array(width * height);
for (let i = 0; i < data.length; i++) data[i] = (i * 23 + 9) & 255;
const plate = new Image(width, height, { colorModel: 'GREY', data });

plate.derivativeFilter({ filter: 'sobel' });
const times = [];
let out;
for (let i = 0; i < 5; i++) {
  const start = process.hrtime.bigint();
  out = plate.derivativeFilter({ filter: 'sobel' });
  times.push(Number(process.hrtime.bigint() - start) / 1e6);
}
const ordered = times.slice().sort((a, b) => a - b);
const view = out.getRawImage().data;
const raw = Buffer.from(view.buffer, view.byteOffset, view.byteLength);
console.log('edge', ordered[2].toFixed(1));
console.log('dot', out.getValue(12, 8, 0), out.getValue(80, 60, 0), out.getValue(200, 150, 0));
console.log('seal', createHash('sha256').update(raw).digest('hex'));
