import { CLEAR_LEVEL_PX, CLEAR_MARGIN_PX } from '../common/clear-lines.const.ts';
import type { LeafLayout } from '../common/clear-lines.type.ts';

const at = (values: Float64Array | Int32Array, index: number): number => values[index] ?? 0;

/** The x where edge `link`'s straight line meets the height of leaf `r`'s centre, with the input x's. */
const lineXOf = (layout: LeafLayout, link: number, r: number): number => {
  const s = at(layout.sources, link);
  const t = at(layout.targets, link);
  const ys = at(layout.y, s);
  const run = ((at(layout.x, t) - at(layout.x, s)) * (at(layout.y, r) - ys)) / (at(layout.y, t) - ys);

  return at(layout.x, s) + run;
};

/** Whether edge `link`'s line gets slots past leaf `r`: r is not an end, the line is not level and it spans r's grown box in y. */
const hasSlot = (layout: LeafLayout, link: number, r: number): boolean => {
  const s = at(layout.sources, link);
  const t = at(layout.targets, link);
  const [ys, yt, yr] = [at(layout.y, s), at(layout.y, t), at(layout.y, r)];
  const reach = at(layout.height, r) / 2 + CLEAR_MARGIN_PX;
  const isEnd = r === s || r === t;
  const isLevel = Math.abs(yt - ys) < CLEAR_LEVEL_PX;
  const isApart = yr + reach < Math.min(ys, yt) || yr - reach > Math.max(ys, yt);

  return !isEnd && !isLevel && !isApart;
};

/**
 * The side of leaf `r` each edge's line keeps, at `link × leaves + r`: 1 when the input puts the line at or right of r's
 * centre, −1 when left of it, 0 when the line gets no slots past r.
 */
export const lineSidesOf = (layout: LeafLayout): Int8Array => {
  const count = layout.ids.length;
  const sides = new Int8Array(layout.sources.length * count);

  for (let link = 0; link < layout.sources.length; link++) {
    for (let r = 0; r < count; r++) {
      const isSlot = hasSlot(layout, link, r);

      if (!isSlot) continue;

      const lineX = lineXOf(layout, link, r);

      sides[link * count + r] = lineX >= at(layout.x, r) ? 1 : -1;
    }
  }

  return sides;
};

const rootOf = (parents: Int32Array, leaf: number): number => {
  let root = leaf;

  while (parents[root] !== root) root = parents[root] ?? root;

  return root;
};

/** The lines with slots past leaf `r`, grouped into fans: lines that share an end, directly or through other lines of the group. */
const fansOf = (layout: LeafLayout, sides: Int8Array, r: number, parents: Int32Array): number[][] => {
  const count = layout.ids.length;
  const links = Array.from(layout.sources.keys()).filter((link) => sides[link * count + r] !== 0);
  const ends = links.flatMap((link) => [at(layout.sources, link), at(layout.targets, link)]);
  const fans = new Map<number, number[]>();

  for (const end of ends) parents[end] = end;

  for (const link of links) parents[rootOf(parents, at(layout.sources, link))] = rootOf(parents, at(layout.targets, link));

  for (const link of links) {
    const root = rootOf(parents, at(layout.sources, link));
    const fan = fans.get(root) ?? [];

    fan.push(link);
    fans.set(root, fan);
  }

  return Array.from(fans.values());
};

/** The one side of leaf `r` all lines of `fan` keep: the side that needs the shorter x move of r to clear them all. */
const fanSideOf = (layout: LeafLayout, fan: number[], r: number): number => {
  const xs = fan.map((link) => lineXOf(layout, link, r));
  const reach = at(layout.width, r) / 2 + CLEAR_MARGIN_PX;
  const rightMove = Math.max(...xs) - (at(layout.x, r) - reach);
  const leftMove = at(layout.x, r) + reach - Math.min(...xs);

  return rightMove < leftMove ? -1 : 1;
};

/**
 * `sides` with every fan of lines split around a leaf of `leaves` put on one side of it, so the leaf moves out of the fan
 * rather than into a gap between lines that meet at a shared end; `sides` itself when no fan splits around them.
 */
export const fanSidesOf = (layout: LeafLayout, sides: Int8Array, leaves: number[]): Int8Array => {
  const count = layout.ids.length;
  const parents = new Int32Array(count);
  const fanned = sides.slice();
  let isSplit = false;

  for (const r of leaves) {
    for (const fan of fansOf(layout, sides, r, parents)) {
      const signs = new Set(fan.map((link) => sides[link * count + r]));

      if (signs.size < 2) continue;

      const side = fanSideOf(layout, fan, r);

      isSplit = true;

      for (const link of fan) fanned[link * count + r] = side;
    }
  }

  return isSplit ? fanned : sides;
};
