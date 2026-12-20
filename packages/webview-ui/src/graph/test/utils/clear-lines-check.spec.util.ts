import type { ElkNode } from 'elkjs/lib/elk-api.js';
import elkConstructor from 'elkjs/lib/elk.bundled.js';

import type { LayoutGrouping } from '../../../bridge/common/graph-message.type.ts';
import type { Positions } from '../../../bridge/common/graph-state.type.ts';
import type { LeafLayout } from '../../common/clear-lines.type.ts';
import { clearLinesOf } from '../../utils/clear-lines.util.ts';
import { nestedCentresOf } from '../../utils/elk-centres.util.ts';
import { leafLayoutOf } from '../../utils/leaf-layout.util.ts';
import { valueAt } from '../../utils/typed-array.util.ts';
import type { Cleared } from '../common/clear-lines.type.ts';
import type { Rect } from '../common/layout-quality.type.ts';
import { frozenNow } from './frozen-clock.spec.util.ts';
import { repoInputOf } from './straight-lines.spec.util.ts';

type LeafPairEntry = [string, number, number];

const LEAF_WIDTH = 100;

const LEAF_HEIGHT = 40;

const FOLDER_PADDING = 32;

/** The pass's width cap for an input `width` px wide. */
export const widthCapOf = (width: number): number => Math.max(2 * width, width + 400);

export const ysOf = (positions: Positions): number[] => Object.values(positions).map((position) => position.y);

export const xOf = (positions: Positions, id: string): number => positions[id]?.x ?? 0;

const yOf = (positions: Positions, id: string): number => positions[id]?.y ?? 0;

const idAt = (layout: LeafLayout, index: number): string => layout.ids[index] ?? '';

/** The box of a folder of 100 × 40 px fixture leaves: its members' boxes grown by the folder padding. */
export const frameOf = (ids: string[], positions: Positions): Rect => {
  const xs = ids.map((id) => xOf(positions, id));
  const ys = ids.map((id) => yOf(positions, id));
  const x1 = Math.min(...xs) - LEAF_WIDTH / 2 - FOLDER_PADDING;
  const x2 = Math.max(...xs) + LEAF_WIDTH / 2 + FOLDER_PADDING;
  const y1 = Math.min(...ys) - LEAF_HEIGHT / 2 - FOLDER_PADDING;
  const y2 = Math.max(...ys) + LEAF_HEIGHT / 2 + FOLDER_PADDING;
  const frame: Rect = { x1, y1, x2, y2 };

  return frame;
};

/** Whether leaves `i` and `j` overlap in y, `i` sat left of `j` in the input and not in the result. */
const isSwappedPair = (cleared: Cleared, layout: LeafLayout, i: number, j: number): boolean => {
  const left = idAt(layout, i);
  const right = idAt(layout, j);
  const reach = (valueAt(layout.height, i) + valueAt(layout.height, j)) / 2;
  const rise = Math.abs(valueAt(layout.y, i) - valueAt(layout.y, j));
  const isLeftOf = xOf(cleared.input, left) < xOf(cleared.input, right);
  const isStillLeftOf = xOf(cleared.result, left) < xOf(cleared.result, right);

  return rise < reach && isLeftOf && !isStillLeftOf;
};

/** Every pair of leaves of one row whose left-to-right order the result swapped. */
export const swappedRowPairsOf = (cleared: Cleared): string[] => {
  const layout = leafLayoutOf(cleared.graph, cleared.input);
  const pairs = layout.ids.flatMap((left, i) => layout.ids.map((right, j): LeafPairEntry => [`${left}|${right}`, i, j]));
  const isSwapped = ([, i, j]: LeafPairEntry): boolean => isSwappedPair(cleared, layout, i, j);

  return pairs.filter(isSwapped).map(([name]) => name);
};

/** `input` laid out by real elkjs and cleared on a frozen clock. */
export const clearedRealOf = async (input: ElkNode): Promise<Cleared> => {
  const elk = new elkConstructor();
  const graph = await elk.layout(input);
  const positions = nestedCentresOf(graph);
  const result = clearLinesOf(graph, positions, frozenNow);
  const cleared: Cleared = { graph, input: positions, result };

  return cleared;
};

/** The repo fixture in `mode`, laid out by real elkjs and cleared. */
export const clearedRepoOf = async (mode: LayoutGrouping): Promise<Cleared> => {
  const input = repoInputOf(mode);

  return clearedRealOf(input);
};
