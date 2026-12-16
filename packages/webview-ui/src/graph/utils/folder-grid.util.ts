import type { Position, Positions } from '../../bridge/common/graph-state.type.ts';
import { FOLDER_PADDING_PX, NODE_BORDER_PX } from '../common/graph.const.ts';
import type { ModuleBox, ModuleLeaf, ModuleMeasures, ModuleScene } from '../common/module-scene.type.ts';

/** A leaf, or a box with its content packed; `cells` is null for a leaf. */
type GridItem = {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  readonly cells: GridCell[] | null;
};

/** An item and its top left corner, measured from the top left corner of the content it is packed in. */
type GridCell = {
  readonly item: GridItem;
  readonly left: number;
  readonly top: number;
};

type GridContent = {
  readonly cells: GridCell[];
  readonly width: number;
  readonly height: number;
};

const GRID_GAP_PX = 24;

/** How far Cytoscape's bounds of a child reach past its body, on each side: half its border and a 1 px antialiasing margin. A box is drawn around those bounds. */
const CHILD_REACH_PX = NODE_BORDER_PX / 2 + 1;

/** From a box's left and top edge to the body of its first item. */
const BOX_INSET_PX = FOLDER_PADDING_PX + CHILD_REACH_PX;

/** How many times wider than high the rows aim to be. */
const GRID_ASPECT = 1.5;

const parentOf = (node: ModuleBox | ModuleLeaf): string | null => node.parent;

const targetWidthOf = (items: GridItem[]): number => {
  const area = items.reduce((sum, item) => sum + (item.width + GRID_GAP_PX) * (item.height + GRID_GAP_PX), 0);
  const widest = items.reduce((width, item) => Math.max(width, item.width), 0);

  return Math.max(Math.sqrt(GRID_ASPECT * area), widest);
};

/** `items` in order, left to right in rows aligned at the top; a row wraps before the item that would pass the target width. */
const contentOf = (items: GridItem[]): GridContent => {
  const target = targetWidthOf(items);
  const cells: GridCell[] = [];
  let left = 0;
  let top = 0;
  let width = 0;
  let height = 0;

  for (const item of items) {
    if (left + item.width > target) {
      left = 0;
      top = height + GRID_GAP_PX;
    }

    const cell: GridCell = { item, left, top };

    cells.push(cell);
    width = Math.max(width, left + item.width);
    height = Math.max(height, top + item.height);
    left += item.width + GRID_GAP_PX;
  }

  const content: GridContent = { cells, width, height };

  return content;
};

const boxItemOf = (box: ModuleBox, content: GridContent, measures: ModuleMeasures): GridItem => {
  const titleWidth = measures.titleWidthOf(box);
  const reachWidth = content.width + 2 * CHILD_REACH_PX;
  const width = Math.max(reachWidth, titleWidth) + 2 * FOLDER_PADDING_PX;
  const height = content.height + 2 * BOX_INSET_PX;
  const item: GridItem = { id: box.id, width, height, cells: content.cells };

  return item;
};

const leafItemOf = (leaf: ModuleLeaf, measures: ModuleMeasures): GridItem => {
  const { width, height } = measures.sizeOf(leaf);
  const item: GridItem = { id: leaf.id, width, height, cells: null };

  return item;
};

const centreOf = (item: GridItem, x: number, y: number): Position => {
  const centre: Position = { x: x + item.width / 2, y: y + item.height / 2 };

  return centre;
};

/**
 * The centre of every leaf of `scene`, boxes left out: each box packs its child boxes, then its leaves, in scene order,
 * and the root box and the stubs are packed the same way. Needs no ELK, so it lays out a scene ELK gave up on.
 */
export const folderGridOf = (scene: ModuleScene, measures: ModuleMeasures): Positions => {
  const boxesOf = Map.groupBy(scene.boxes, parentOf);
  const leavesOf = Map.groupBy(scene.leaves, parentOf);
  const contentUnder = (parent: string | null): GridContent => {
    const boxes = boxesOf.get(parent) ?? [];
    const leaves = leavesOf.get(parent) ?? [];
    const boxItems = boxes.map((box) => boxItemOf(box, contentUnder(box.id), measures));
    const leafItems = leaves.map((leaf) => leafItemOf(leaf, measures));

    return contentOf([...boxItems, ...leafItems]);
  };
  const entries: [string, Position][] = [];
  const place = (cells: GridCell[], originX: number, originY: number): void => {
    for (const { item, left, top } of cells) {
      const x = originX + left;
      const y = originY + top;

      if (item.cells === null) entries.push([item.id, centreOf(item, x, y)]);
      else place(item.cells, x + BOX_INSET_PX, y + BOX_INSET_PX);
    }
  };
  const root = contentUnder(null);

  place(root.cells, 0, 0);

  return Object.fromEntries(entries);
};
