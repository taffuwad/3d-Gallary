export const SHEET_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261120_071134_02d2d6ba-ed91-4c3f-87c4-1354b61b5882.png&w=1744&q=85';

export const SHEET_WIDTH = 1744;
export const SHEET_HEIGHT = 2336;

export const COL_RANGES = [
  [0, 575],
  [585, 1158],
  [1168, 1743],
];

export const ROW_RANGES = [
  [0, 769],
  [779, 1545],
  [1555, 2335],
];

export function getSheetCropBox(cropIndex = 0) {
  const safeIndex = Math.max(0, Math.min(8, Number(cropIndex) || 0));
  const col = safeIndex % 3;
  const row = Math.floor(safeIndex / 3);
  const [colStart, colEnd] = COL_RANGES[col];
  const [rowStart, rowEnd] = ROW_RANGES[row];
  return {
    x: colStart + 6,
    y: rowStart + 6,
    w: colEnd - colStart - 12,
    h: rowEnd - rowStart - 12,
  };
}

export function getWebGLCropTransform(cropIndex = 0) {
  const { x, y, w, h } = getSheetCropBox(cropIndex);
  return {
    repeatX: w / SHEET_WIDTH,
    repeatY: h / SHEET_HEIGHT,
    offsetX: x / SHEET_WIDTH,
    offsetY: 1 - (y + h) / SHEET_HEIGHT,
  };
}

export function getDomCropStyle(media, width, height) {
  if (!media || media.type !== 'sheet' || !width || !height) {
    return {};
  }
  const { x, y, w, h } = getSheetCropBox(media.cropIndex ?? 0);
  const sx = width / w;
  const sy = height / h;
  return {
    backgroundImage: `url("${media.sheetUrl || SHEET_URL}")`,
    backgroundSize: `${SHEET_WIDTH * sx}px ${SHEET_HEIGHT * sy}px`,
    backgroundPosition: `${-x * sx}px ${-y * sy}px`,
    backgroundRepeat: 'no-repeat',
  };
}

export function getPrintAspectRatio() {
  return 763 / 567;
}
