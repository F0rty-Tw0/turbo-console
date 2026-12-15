import { CLEAR_LEVEL_PX, CLEAR_MARGIN_PX, CLEAR_ROW_GAP_PX } from '../common/clear-lines.const.ts';
import type { LeafConstraints, LeafLayout } from '../common/clear-lines.type.ts';
import { FOLDER_PADDING_PX } from '../common/graph.const.ts';

type ConstraintList = {
  readonly starts: number[];
  readonly leaves: number[];
  readonly coefficients: number[];
  readonly bounds: number[];
};

/** The leaf extent of one folder and its members, by leaf index. */
type FolderBox = {
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
  readonly members: number[];
};

const FOLDER_GAP_PX = 2 * FOLDER_PADDING_PX + CLEAR_ROW_GAP_PX;

const at = (values: Float64Array | Int32Array, index: number): number => values[index] ?? 0;

/** Appends `Σ coefficients[i] × x[leaves[i]] ≥ bound`. */
const add = (list: ConstraintList, leaves: number[], coefficients: number[], bound: number): void => {
  list.starts.push(list.leaves.length);
  list.leaves.push(...leaves);
  list.coefficients.push(...coefficients);
  list.bounds.push(bound);
};

/** `x_b − x_a ≥ (w_a + w_b)/2 + gap`. */
const addOrder = (list: ConstraintList, layout: LeafLayout, pair: number[], gap: number): void => {
  const [a = 0, b = 0] = pair;
  const bound = (at(layout.width, a) + at(layout.width, b)) / 2 + gap;

  add(list, [b, a], [1, -1], bound);
};

/** Row order: leaves whose boxes overlap in y keep ELK's left-to-right order (tie → input order), folder padding between folders. */
const addRowOrder = (list: ConstraintList, layout: LeafLayout): void => {
  const count = layout.ids.length;

  for (let a = 0; a < count; a++) {
    for (let b = 0; b < count; b++) {
      const xa = at(layout.x, a);
      const xb = at(layout.x, b);
      const isTie = xa === xb && a < b;
      const isLeftOf = xa < xb || isTie;
      const heightA = at(layout.height, a);
      const heightB = at(layout.height, b);
      const reach = (heightA + heightB) / 2;
      const rise = Math.abs(at(layout.y, a) - at(layout.y, b));

      if (!isLeftOf || rise >= reach) continue;

      const isAcross = layout.folder[a] !== layout.folder[b];
      const gap = isAcross ? FOLDER_GAP_PX : CLEAR_ROW_GAP_PX;

      addOrder(list, layout, [a, b], gap);
    }
  }
};

const folderBoxOf = (layout: LeafLayout, members: number[]): FolderBox => {
  const lefts = members.map((leaf) => at(layout.x, leaf) - at(layout.width, leaf) / 2);
  const rights = members.map((leaf) => at(layout.x, leaf) + at(layout.width, leaf) / 2);
  const tops = members.map((leaf) => at(layout.y, leaf) - at(layout.height, leaf) / 2);
  const bottoms = members.map((leaf) => at(layout.y, leaf) + at(layout.height, leaf) / 2);
  const box: FolderBox = { x0: Math.min(...lefts), x1: Math.max(...rights), y0: Math.min(...tops), y1: Math.max(...bottoms), members };

  return box;
};

/** Folder order: folders whose frames could meet in y keep ELK's left-to-right order, every member pair a folder gap apart. */
const addFolderOrder = (list: ConstraintList, layout: LeafLayout): void => {
  const leaves = layout.ids.map((_, leaf) => leaf);
  const membersOf = (_: string, folder: number): number[] => leaves.filter((leaf) => layout.folder[leaf] === folder);
  const memberLists = layout.folderIds.map(membersOf).filter((members) => members.length > 0);
  const boxes = memberLists.map((members) => folderBoxOf(layout, members));

  for (const left of boxes) {
    for (const right of boxes) {
      const isNearInY = left.y1 + FOLDER_GAP_PX > right.y0 && right.y1 + FOLDER_GAP_PX > left.y0;
      const isLeftOf = left.x0 + left.x1 <= right.x0 + right.x1;

      if (left === right || !isNearInY || !isLeftOf) continue;

      for (const a of left.members) for (const b of right.members) addOrder(list, layout, [a, b], FOLDER_GAP_PX);
    }
  }
};

/** Line slots of edge s→t past leaf `r`: at both ends of r's grown box in y, the line stays on the side of r ELK put it. */
const addSlots = (list: ConstraintList, layout: LeafLayout, link: number[], r: number): void => {
  const [s = 0, t = 0] = link;
  const ys = at(layout.y, s);
  const yt = at(layout.y, t);
  const yr = at(layout.y, r);
  const reach = at(layout.height, r) / 2 + CLEAR_MARGIN_PX;
  const lo = Math.min(ys, yt);
  const hi = Math.max(ys, yt);
  const lineX = at(layout.x, s) + ((at(layout.x, t) - at(layout.x, s)) * (yr - ys)) / (yt - ys);
  const side = lineX >= at(layout.x, r) ? 1 : -1;
  const bound = at(layout.width, r) / 2 + CLEAR_MARGIN_PX;
  const isApart = yr + reach < lo || yr - reach > hi;

  if (isApart) return;

  for (const y of [Math.max(lo, yr - reach), Math.min(hi, yr + reach)]) {
    const lambda = (y - ys) / (yt - ys);

    add(list, [s, t, r], [side * (1 - lambda), side * lambda, -side], bound);
  }
};

const addLineSlots = (list: ConstraintList, layout: LeafLayout): void => {
  const count = layout.ids.length;

  layout.sources.forEach((s, link) => {
    const t = at(layout.targets, link);
    const rise = Math.abs(at(layout.y, t) - at(layout.y, s));

    if (rise < CLEAR_LEVEL_PX) return;

    for (let r = 0; r < count; r++) {
      const isEnd = r === s || r === t;

      if (!isEnd) addSlots(list, layout, [s, t], r);
    }
  });
};

const normOf = (list: ConstraintList, index: number): number => {
  const end = list.starts[index + 1] ?? list.leaves.length;
  const coefficients = list.coefficients.slice(list.starts[index], end);

  return coefficients.reduce((sum, coefficient) => sum + coefficient * coefficient, 0);
};

/** The row-order, folder-order and line-slot constraints on the leaf x's, in that build order; a flat input has no folder step. */
export const constraintsOf = (layout: LeafLayout): LeafConstraints => {
  const list: ConstraintList = { starts: [], leaves: [], coefficients: [], bounds: [] };

  addRowOrder(list, layout);
  addFolderOrder(list, layout);
  addLineSlots(list, layout);

  const norms = Float64Array.from(list.bounds, (_, index) => normOf(list, index));
  const starts = Int32Array.from([...list.starts, list.leaves.length]);
  const leaves = Int32Array.from(list.leaves);
  const coefficients = Float64Array.from(list.coefficients);
  const bounds = Float64Array.from(list.bounds);
  const constraints: LeafConstraints = { starts, leaves, coefficients, bounds, norms };

  return constraints;
};
