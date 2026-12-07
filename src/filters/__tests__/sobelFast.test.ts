import { createHash } from 'node:crypto';

import { expect, test } from 'vitest';

import { Image } from '../../Image.ts';
import { SOBEL_X, SOBEL_Y } from '../../utils/constants/kernels.ts';
import { gradientFilter } from '../gradientFilter.ts';

// Run both the fused Sobel fast path and the generic two-kernel gradient
// filter on the same plate and return their raw bytes.
function computeSobelPair(
  width: number,
  height: number,
  fill: (index: number) => number,
): { fast: Uint8Array; generic: Uint8Array } {
  const data = new Uint8Array(width * height);
  for (let i = 0; i < data.length; i++) {
    data[i] = fill(i) & 255;
  }
  const image = new Image(width, height, { colorModel: 'GREY', data });

  const fast = image.derivativeFilter({ filter: 'sobel' });
  const generic = gradientFilter(image, {
    kernelX: SOBEL_X,
    kernelY: SOBEL_Y,
    borderType: 'replicate',
  });

  return {
    fast: fast.getRawImage().data as Uint8Array,
    generic: generic.getRawImage().data as Uint8Array,
  };
}

test('sobel fast path matches the generic gradient filter on a uniform image', () => {
  const { fast, generic } = computeSobelPair(5, 5, () => 128);

  expect(fast).toStrictEqual(generic);
});

test('sobel fast path matches the generic gradient filter on a ramp', () => {
  const { fast, generic } = computeSobelPair(16, 12, (i) => i);

  expect(fast).toStrictEqual(generic);
});

test('sobel fast path matches the generic gradient filter on random plates', () => {
  let seed = 20261109;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed % 256;
  };

  const first = computeSobelPair(37, 23, random);

  expect(first.fast).toStrictEqual(first.generic);

  const second = computeSobelPair(64, 64, random);

  expect(second.fast).toStrictEqual(second.generic);
});

test('sobel fast path keeps the work-order plate values and digest', () => {
  const width = 480;
  const height = 360;
  const data = new Uint8Array(width * height);
  for (let i = 0; i < data.length; i++) {
    data[i] = (i * 23 + 9) & 255;
  }
  const plate = new Image(width, height, { colorModel: 'GREY', data });
  const edge = plate.derivativeFilter({ filter: 'sobel' });
  const raw = edge.getRawImage().data as Uint8Array;

  expect(edge.getValue(12, 8, 0)).toBe(5);
  expect(edge.getValue(80, 60, 0)).toBe(59);
  expect(edge.getValue(200, 150, 0)).toBe(59);
  expect(
    createHash('sha256')
      .update(Buffer.from(raw.buffer, raw.byteOffset, raw.byteLength))
      .digest('hex'),
  ).toBe('8254e619e10d1e9480173c4ed8d6b2bb09e7d00585260d411b7eaa0f50226819');
});

test('sobel derivative falls back to the generic path for constant borders', () => {
  const image = testUtils.createGreyImage([
    [1, 1, 1],
    [1, 1, 1],
    [1, 1, 1],
  ]);
  const result = image.derivativeFilter({
    filter: 'sobel',
    borderType: 'constant',
  });

  expect(result).toMatchImageData([
    [4, 4, 4],
    [4, 0, 4],
    [4, 4, 4],
  ]);
});
