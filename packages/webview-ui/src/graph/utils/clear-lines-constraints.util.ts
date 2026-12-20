import { CLEAR_CONSTRAINTS_MAX, CLEAR_MARGIN_PX, CLEAR_ROW_GAP_PX } from '../common/clear-lines.const.ts';
import type { ConstraintList, LeafConstraints, LeafLayout } from '../common/clear-lines.type.ts';
import { FOLDER_PADDING_PX } from '../common/graph.const.ts';
import { valueAt } from './typed-array.util.ts';

/** The leaf extent of one folder and its members, by leaf index. */
type FolderBox = {
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
  readonly members: number[];
};

/** Two leaf indices, left then right. */
type LeafPair = readonly [number, number];

/** Edge s→t, the leaf r it passes and the side of r its line keeps (1 right, −1 left). */
type LineSlot = readonly [s: number, t: number, r: number, side: number];

const FOLDER_GAP_PX = 2 * FOLDER_PADDING_PX + CLEAR_ROW_GAP_PX;

/** Appends `Σ coefficients[i] × x[leaves[i]] ≥ bound`. */
export const addConstraint = (list: ConstraintList, leaves: number[], coefficients: number[], bound: number): void => {
  list.starts.push(list.leaves.length);
  list.leaves.push(...leaves);
  list.coefficients.push(...coefficients);
  list.bounds.push(bound);
};

/** `x_b − x_a ≥ (w_a + w_b)/2 + gap`. */
const addOrder = (list: ConstraintList, layout: LeafLayout, pair: LeafPair, gap: number): void => {
  const [a, b] = pair;
  const bound = (valueAt(layout.width, a) + valueAt(layout.width, b)) / 2 + gap;

  addConstraint(list, [b, a], [1, -1], bound);
};

const topOf = (layout: LeafLayout, leaf: number): number => valueAt(layout.y, leaf) - valueAt(layout.height, leaf) / 2;

const bottomOf = (layout: LeafLayout, leaf: number): number => valueAt(layout.y, leaf) + valueAt(layout.height, leaf) / 2;

/** One row-order step from `a` to the leaf `b` right of it whose box overlaps a's in y; false once b's y-extent holds a's. */
const addRowStep = (list: ConstraintList, layout: LeafLayout, a: number, b: number): boolean => {
  const isAcross = layout.folder[a] !== layout.folder[b];
  const gap = isAcross ? FOLDER_GAP_PX : CLEAR_ROW_GAP_PX;
  const [topA, topB] = [topOf(layout, a), topOf(layout, b)];
  const [bottomA, bottomB] = [bottomOf(layout, a), bottomOf(layout, b)];
  const isCovered = topB <= topA && bottomB >= bottomA;

  addOrder(list, layout, [a, b], gap);

  return !isCovered;
};

/**
 * Row order: leaves whose boxes overlap in y keep ELK's left-to-right order (tie → input order), folder padding between
 * folders. Each leaf is ordered against the y-overlapping leaves right of it only up to the first whose y-extent holds its
 * own: every later overlapping leaf overlaps that one too and is ordered through it, so the gaps add up and a row of n
 * same-height leaves builds n − 1 constraints, not n²/2.
 */
const addRowOrder = (list: ConstraintList, layout: LeafLayout): boolean => {
  const byX = layout.ids.map((_, leaf) => leaf);

  byX.sort((a, b) => valueAt(layout.x, a) - valueAt(layout.x, b) || a - b);

  for (const [position, a] of byX.entries()) {
    const topA = topOf(layout, a);
    const bottomA = bottomOf(layout, a);

    for (const b of byX.slice(position + 1)) {
      const topB = topOf(layout, b);
      const bottomB = bottomOf(layout, b);
      const isApart = topB >= bottomA || topA >= bottomB;

      if (isApart) continue;

      const isOpen = addRowStep(list, layout, a, b);

      if (!isOpen) break;
    }

    if (list.bounds.length > CLEAR_CONSTRAINTS_MAX) return false;
  }

  return true;
};

const folderBoxOf = (layout: LeafLayout, members: number[]): FolderBox => {
  const lefts = members.map((leaf) => valueAt(layout.x, leaf) - valueAt(layout.width, leaf) / 2);
  const rights = members.map((leaf) => valueAt(layout.x, leaf) + valueAt(layout.width, leaf) / 2);
  const tops = members.map((leaf) => valueAt(layout.y, leaf) - valueAt(layout.height, leaf) / 2);
  const bottoms = members.map((leaf) => valueAt(layout.y, leaf) + valueAt(layout.height, leaf) / 2);
  const box: FolderBox = { x0: Math.min(...lefts), x1: Math.max(...rights), y0: Math.min(...tops), y1: Math.max(...bottoms), members };

  return box;
};

/**
 * Folder order: folders whose frames could meet in y keep ELK's left-to-right order, every member pair a folder gap apart.
 * Pairwise, so a folder pair that would pass `CLEAR_CONSTRAINTS_MAX` stops the build before it is added.
 */
const addFolderOrder = (list: ConstraintList, layout: LeafLayout): boolean => {
  const leaves = layout.ids.map((_, leaf) => leaf);
  const membersOf = (_: string, folder: number): number[] => leaves.filter((leaf) => layout.folder[leaf] === folder);
  const memberLists = layout.folderIds.map(membersOf).filter((members) => members.length > 0);
  const boxes = memberLists.map((members) => folderBoxOf(layout, members));

  for (const left of boxes) {
    for (const right of boxes) {
      const isNearInY = left.y1 + FOLDER_GAP_PX > right.y0 && right.y1 + FOLDER_GAP_PX > left.y0;
      const isLeftOf = left.x0 + left.x1 <= right.x0 + right.x1;

      if (left === right || !isNearInY || !isLeftOf) continue;

      const total = list.bounds.length + left.members.length * right.members.length;

      if (total > CLEAR_CONSTRAINTS_MAX) return false;

      for (const a of left.members) {
        for (const b of right.members) {
          addOrder(list, layout, [a, b], FOLDER_GAP_PX);
        }
      }
    }
  }

  return true;
};

/** Line slots `[s, t, r, side]` of edge s→t past leaf r: at both ends of r's grown box in y, the line stays on `side` of r (1 right, −1 left). */
const addSlots = (list: ConstraintList, layout: LeafLayout, slot: LineSlot): void => {
  const [s, t, r, side] = slot;
  const ys = valueAt(layout.y, s);
  const yt = valueAt(layout.y, t);
  const yr = valueAt(layout.y, r);
  const reach = valueAt(layout.height, r) / 2 + CLEAR_MARGIN_PX;
  const lo = Math.min(ys, yt);
  const hi = Math.max(ys, yt);
  const bound = valueAt(layout.width, r) / 2 + CLEAR_MARGIN_PX;

  for (const y of [Math.max(lo, yr - reach), Math.min(hi, yr + reach)]) {
    const lambda = (y - ys) / (yt - ys);

    addConstraint(list, [s, t, r], [side * (1 - lambda), side * lambda, -side], bound);
  }
};

/** Appends the slots of every (edge, leaf) pair with a side in `sides` (see `lineSidesOf`); false once the list passes `rowsMax`, and the build stops there. */
export const addLineSlots = (list: ConstraintList, layout: LeafLayout, sides: Int8Array, rowsMax: number): boolean => {
  const count = layout.ids.length;

  for (const [link, s] of layout.sources.entries()) {
    const t = valueAt(layout.targets, link);

    for (let r = 0; r < count; r++) {
      const side = valueAt(sides, link * count + r);

      if (side !== 0) {
        addSlots(list, layout, [s, t, r, side]);
      }
    }

    if (list.bounds.length > rowsMax) return false;
  }

  return true;
};

const normOf = (list: ConstraintList, index: number): number => {
  const end = list.starts[index + 1] ?? list.leaves.length;
  const coefficients = list.coefficients.slice(list.starts[index], end);

  return coefficients.reduce((sum, coefficient) => sum + coefficient * coefficient, 0);
};

/** `list` in the typed arrays a sweep reads, in the same order, with each constraint's norm. */
export const packedOf = (list: ConstraintList): LeafConstraints => {
  const norms = Float64Array.from(list.bounds, (_, index) => normOf(list, index));
  const starts = Int32Array.from([...list.starts, list.leaves.length]);
  const leaves = Int32Array.from(list.leaves);
  const coefficients = Float64Array.from(list.coefficients);
  const bounds = Float64Array.from(list.bounds);
  const constraints: LeafConstraints = { starts, leaves, coefficients, bounds, norms };

  return constraints;
};

/**
 * The row-order, folder-order and line-slot constraints on the leaf x's, in that build order, each line on its side of
 * `sides`; a flat input has no folder step. None when they would pass `CLEAR_CONSTRAINTS_MAX`: the build stops there.
 */
export const constraintsOf = (layout: LeafLayout, sides: Int8Array): LeafConstraints | undefined => {
  const list: ConstraintList = { starts: [], leaves: [], coefficients: [], bounds: [] };
  const hasRows = addRowOrder(list, layout);

  if (!hasRows) return undefined;

  const hasFolders = addFolderOrder(list, layout);

  if (!hasFolders) return undefined;

  const hasSlots = addLineSlots(list, layout, sides, CLEAR_CONSTRAINTS_MAX);

  if (!hasSlots) return undefined;

  return packedOf(list);
};
