import { Image } from '../Image.ts';

/**
 * Apply the Sobel derivative filters to an 8-bit single-channel GREY image
 * using replicated borders, fusing the X and Y convolutions into one pass.
 *
 * This is a specialized implementation of the generic `gradientFilter` path
 * used by `derivativeFilter` with the `SOBEL_X` and `SOBEL_Y` kernels and the
 * default `'replicate'` border type.
 * The 3x3 windows are evaluated directly on the underlying byte array: border
 * coordinates are clamped to the edge pixels instead of going through the
 * generic per-tap border interpolation and kernel loops.
 *
 * The stored values are exactly the same as in the generic path: for every
 * pixel the magnitude `Math.hypot(gradientX, gradientY)` is assigned to an
 * 8-bit GREY pixel, so the `Uint8Array` conversion (truncation towards zero
 * followed by modulo 256) is identical.
 * @param image - An 8-bit GREY image with at least 3 columns and 3 rows.
 * @returns The Sobel gradient magnitude image.
 */
export function sobelGrey8Replicate(image: Image): Image {
  const width = image.width;
  const height = image.height;
  const source = image.getRawImage().data as Uint8Array;

  const result = new Image(width, height, { colorModel: 'GREY' });
  const target = result.getRawImage().data as Uint8Array;

  for (let row = 0; row < height; row++) {
    // Replicated borders: the row above the first row and the row below the
    // last row both point at the edge row.
    const rowAbove = (row === 0 ? 0 : row - 1) * width;
    const rowCenter = row * width;
    const rowBelow = (row === height - 1 ? height - 1 : row + 1) * width;
    const outputOffset = rowCenter;

    // Left border column: the kernel column at offset -1 samples column 0,
    // which is replicated.
    let gradientX =
      -source[rowAbove] +
      source[rowAbove + 1] -
      2 * source[rowCenter] +
      2 * source[rowCenter + 1] -
      source[rowBelow] +
      source[rowBelow + 1];
    let gradientY =
      -source[rowAbove] -
      2 * source[rowAbove] -
      source[rowAbove + 1] +
      source[rowBelow] +
      2 * source[rowBelow] +
      source[rowBelow + 1];
    target[outputOffset] = Math.hypot(gradientX, gradientY);

    // Interior columns: every neighbor is a real pixel.
    for (let column = 1; column < width - 1; column++) {
      const above = rowAbove + column;
      const center = rowCenter + column;
      const below = rowBelow + column;

      gradientX =
        source[above + 1] -
        source[above - 1] +
        2 * (source[center + 1] - source[center - 1]) +
        source[below + 1] -
        source[below - 1];
      gradientY =
        source[below - 1] -
        source[above - 1] +
        2 * (source[below] - source[above]) +
        source[below + 1] -
        source[above + 1];

      target[outputOffset + column] = Math.hypot(gradientX, gradientY);
    }

    // Right border column: the kernel column at offset +1 samples the last
    // column, which is replicated.
    const lastColumn = width - 1;
    const beforeLast = lastColumn - 1;
    gradientX =
      -source[rowAbove + beforeLast] +
      source[rowAbove + lastColumn] -
      2 * source[rowCenter + beforeLast] +
      2 * source[rowCenter + lastColumn] -
      source[rowBelow + beforeLast] +
      source[rowBelow + lastColumn];
    gradientY =
      -source[rowAbove + beforeLast] -
      2 * source[rowAbove + lastColumn] -
      source[rowAbove + lastColumn] +
      source[rowBelow + beforeLast] +
      2 * source[rowBelow + lastColumn] +
      source[rowBelow + lastColumn];
    target[outputOffset + lastColumn] = Math.hypot(gradientX, gradientY);
  }

  return result;
}
