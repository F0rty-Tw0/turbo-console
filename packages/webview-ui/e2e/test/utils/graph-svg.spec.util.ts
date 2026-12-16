import type { ExportPair, PixelComparison } from '../../common/graph-svg.type.ts';
import type { ScreenClip, ViewportSize } from '../../common/playwright.type.ts';

/** Runs in the page: the graph as SVG. */
export const exportedSvgOf = (): string => {
  const probe = window.tcGraphProbe;

  if (probe === undefined) throw new Error('graph e2e: the page exposes no probe to export with');

  return probe.exportSvg();
};

/** Runs in the page: the graph as SVG and as PNG from one synchronous run, so no clock or message changes it in between. */
export const exportedPairOf = (): ExportPair => {
  const probe = window.tcGraphProbe;

  if (probe === undefined) throw new Error('graph e2e: the page exposes no probe to export with');

  const pair: ExportPair = { svg: probe.exportSvg(), png: probe.exportPngAtOne() };

  return pair;
};

/** Runs in the page: the share, 0 to 1, of pixels with some channel more than `tolerance` apart; throws when the sizes differ. */
export const differingShareOf = async ({ drawn, expected, tolerance }: PixelComparison): Promise<number> => {
  const charCodeOf = (char: string): number => char.charCodeAt(0);
  const pixelsOf = async (png: string): Promise<ImageData> => {
    const bytes = Uint8Array.from(atob(png), charCodeOf);
    const blob = new Blob([bytes], { type: 'image/png' });
    const image = await createImageBitmap(blob);
    const canvas = new OffscreenCanvas(image.width, image.height);
    const context = canvas.getContext('2d');

    if (context === null) throw new Error('No 2D context to decode the PNG');

    context.drawImage(image, 0, 0);

    return context.getImageData(0, 0, image.width, image.height);
  };
  const one = await pixelsOf(drawn);
  const other = await pixelsOf(expected);
  const isSameSize = one.width === other.width && one.height === other.height;

  if (!isSameSize) throw new Error(`The drawings are ${one.width} x ${one.height} and ${other.width} x ${other.height} px`);

  const count = one.width * one.height;
  const isOff = (index: number): boolean => Math.abs((one.data[index] ?? 0) - (other.data[index] ?? 0)) > tolerance;
  let differing = 0;

  for (let offset = 0; offset < count * 4; offset += 4) {
    const channels = [offset, offset + 1, offset + 2, offset + 3];
    const isDifferent = channels.some(isOff);

    if (isDifferent) differing += 1;
  }

  return differing / count;
};

/** Runs in an opened SVG file: its embedded fonts as `family status`, once they have loaded. */
export const embeddedFontsOf = async (): Promise<string[]> => {
  const faces = await document.fonts.ready;

  return Array.from(faces, (face): string => `${face.family} ${face.status}`);
};

/** Runs in an opened SVG file: the size of its whole drawing in px. */
export const drawingSizeOf = (): ViewportSize => {
  const box = document.querySelector('svg')?.viewBox.baseVal;

  if (box === undefined) throw new Error('graph e2e: the file holds no SVG');

  const size: ViewportSize = { width: Math.ceil(box.width), height: Math.ceil(box.height) };

  return size;
};

/** Runs in an opened SVG file: the box of the first character of the first text in the icon font, which is its icon. */
export const firstIconClipOf = (): ScreenClip => {
  const texts = Array.from(document.querySelectorAll('text'));
  const label = texts.find((text): boolean => text.style.fontFamily.startsWith('codicon'));
  const box = label?.getExtentOfChar(0);
  const origin = document.querySelector('svg')?.viewBox.baseVal;

  if (box === undefined || origin === undefined) throw new Error('graph e2e: no text in the icon font');

  const clip: ScreenClip = { x: box.x - origin.x, y: box.y - origin.y, width: box.width, height: box.height };

  return clip;
};
