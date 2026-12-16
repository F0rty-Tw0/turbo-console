import { addConstraint } from './clear-lines-constraints.util.ts';
import { rectOf } from './nested-frames.util.ts';
import { valueAt } from './typed-array.util.ts';
import { CLEAR_ROW_GAP_PX } from '../common/clear-lines.const.ts';
import type { ConstraintList, FrameRect, LeafLayout, NestedNode } from '../common/clear-lines.type.ts';
import { FOLDER_PADDING_PX } from '../common/graph.const.ts';

/** How far from a card's centre something ends, in px: the card itself or a title, with the frames around it. */
type Reach = {
  readonly leaf: number;
  readonly px: number;
};

/** A node's reaches out to its own outer edge: `cards` hold on both sides, `titles` only to the right. */
type Reaches = {
  readonly cards: Reach[];
  readonly titles: Reach[];
};

/** One node among its siblings, `index` its place in child order. */
type Sibling = {
  readonly index: number;
  readonly rect: FrameRect;
  readonly cards: Reach[];
  readonly titles: Reach[];
};

const paddedOf = (reach: Reach): Reach => {
  const padded: Reach = { leaf: reach.leaf, px: reach.px + FOLDER_PADDING_PX };

  return padded;
};

/** How far a folder's title reaches right of the card that sets the folder's content left edge in the input. */
const titleReachOf = (cards: Reach[], titleWidth: number, layout: LeafLayout): Reach => {
  const leftOf = (reach: Reach): number => valueAt(layout.x, reach.leaf) - reach.px;
  const leftmostOf = (best: Reach, reach: Reach): Reach => {
    const left = leftOf(reach);
    const bestLeft = leftOf(best);
    const isFurther = left < bestLeft;

    return isFurther ? reach : best;
  };
  const leftmost = cards.reduce(leftmostOf);
  const title: Reach = { leaf: leftmost.leaf, px: titleWidth - leftmost.px };

  return title;
};

const reachesOf = (node: NestedNode, layout: LeafLayout): Reaches => {
  if (node.kind === 'card') {
    const card: Reach = { leaf: node.leaf, px: valueAt(layout.width, node.leaf) / 2 };
    const own: Reaches = { cards: [card], titles: [] };

    return own;
  }

  const inner = node.children.map((child) => reachesOf(child, layout));
  const innerCards = inner.flatMap((reaches) => reaches.cards);
  const innerTitles = inner.flatMap((reaches) => reaches.titles);
  const title = titleReachOf(innerCards, node.titleWidth, layout);
  const cards = innerCards.map(paddedOf);
  const contentTitles = [title, ...innerTitles];
  const titles = contentTitles.map(paddedOf);
  const reaches: Reaches = { cards, titles };

  return reaches;
};

const siblingsOf = (level: NestedNode[], layout: LeafLayout): Sibling[] => {
  const siblingOf = (node: NestedNode, index: number): Sibling => {
    const rect = rectOf(node, layout, layout.x);
    const { cards, titles } = reachesOf(node, layout);
    const sibling: Sibling = { index, rect, cards, titles };

    return sibling;
  };

  return level.map(siblingOf);
};

/** Whether `left` is in one row with `right` and left of it in the input: by x centre, then by child order. */
const isLeftOf = (left: Sibling, right: Sibling): boolean => {
  const isInRow = left.rect.y0 < right.rect.y1 && right.rect.y0 < left.rect.y1;

  if (!isInRow) return false;

  const centreGap = right.rect.x0 + right.rect.x1 - (left.rect.x0 + left.rect.x1);

  if (centreGap === 0) return left.index < right.index;

  return centreGap > 0;
};

/** One row per reach of the left sibling and card of the right one: the two end a row gap apart. */
const addPairRows = (list: ConstraintList, reaches: Reach[], cards: Reach[]): void => {
  for (const reach of reaches) {
    for (const card of cards) {
      addConstraint(list, [card.leaf, reach.leaf], [1, -1], reach.px + card.px + CLEAR_ROW_GAP_PX);
    }
  }
};

/** `nodes`, then the children of every folder below, depth-first. */
const levelsOf = (nodes: NestedNode[]): NestedNode[][] => {
  const levelsUnder = (node: NestedNode): NestedNode[][] => {
    if (node.kind === 'card') return [];

    return levelsOf(node.children);
  };
  const below = nodes.flatMap(levelsUnder);

  return [nodes, ...below];
};

/**
 * The rows that keep siblings of one row in their input order at every nesting level, their cards, frames and titles a row
 * gap apart; undefined once they pass `rowsMax`, and the build stops there.
 */
export const orderRowsOf = (nodes: NestedNode[], layout: LeafLayout, rowsMax: number): ConstraintList | undefined => {
  const list: ConstraintList = { starts: [], leaves: [], coefficients: [], bounds: [] };

  for (const level of levelsOf(nodes)) {
    const siblings = siblingsOf(level, layout);

    for (const left of siblings) {
      const reaches = [...left.cards, ...left.titles];

      for (const right of siblings.filter((sibling) => isLeftOf(left, sibling))) {
        const total = list.bounds.length + reaches.length * right.cards.length;

        if (total > rowsMax) return undefined;

        addPairRows(list, reaches, right.cards);
      }
    }
  }

  return list;
};
