import { overlaps } from './element-rect.spec.util.ts';
import { nodeBoxOf } from './graph-geometry.spec.util.ts';
import { DIR_PREFIX, STUB_PREFIX } from '../../../src/graph/common/graph-module.const.ts';
import type { ProbeNode } from '../../../src/graph/common/graph-probe.type.ts';
import { FOLDER_PADDING_PX } from '../../../src/graph/common/graph.const.ts';
import type { ElementRect } from '../../common/playwright.type.ts';

/** A drawn node with what it covers on screen: a card's box, or an open folder's frame. */
type Drawn = {
  readonly id: string;
  readonly isFrame: boolean;
  readonly rect: ElementRect;
};

/** An open folder's frame in page pixels: the probe's compound size is its children's bounds, without the padding. */
const frameOf = (node: ProbeNode, zoom: number): ElementRect => {
  const inner = nodeBoxOf(node, zoom);
  const padding = FOLDER_PADDING_PX * zoom;
  const frame: ElementRect = {
    left: inner.left - padding,
    top: inner.top - padding,
    width: inner.width + 2 * padding,
    height: inner.height + 2 * padding
  };

  return frame;
};

const drawnOf = (node: ProbeNode, isFrame: boolean, zoom: number): Drawn => {
  const card = nodeBoxOf(node, zoom);
  const frame = frameOf(node, zoom);
  const rect = isFrame ? frame : card;
  const drawn: Drawn = { id: node.id, isFrame, rect };

  return drawn;
};

const pathOf = (id: string): string => id.slice(id.indexOf(':') + 1);

/** The frame `frame` is drawn round `other`, at any depth, by their ids: the root holds all but the stubs. */
const isHolding = (frame: Drawn, other: Drawn): boolean => {
  const isStub = other.id.startsWith(STUB_PREFIX);

  if (!frame.isFrame || isStub) return false;

  if (frame.id === DIR_PREFIX) return true;

  const path = pathOf(other.id);
  const framePath = pathOf(frame.id);

  return path.startsWith(`${framePath}/`);
};

/**
 * Each pair of drawn module nodes that share any area as drawn, unless one is the frame of a folder that holds the other.
 * Every node of `nodes` not in `cardIds` is an open folder.
 */
export const moduleOverlapsOf = (nodes: ProbeNode[], cardIds: string[], zoom: number): string[] => {
  const allDrawn = nodes.map((node): Drawn => drawnOf(node, !cardIds.includes(node.id), zoom));
  const faultsAfter = (first: Drawn, index: number): string[] => {
    const isFault = (second: Drawn): boolean => {
      const isAround = isHolding(first, second);
      const isWithin = isHolding(second, first);
      const isOverlapping = overlaps(first.rect, second.rect);

      return isOverlapping && !isAround && !isWithin;
    };
    const later = allDrawn.slice(index + 1);

    return later.filter(isFault).map((second): string => `${first.id} on ${second.id}`);
  };

  return allDrawn.flatMap(faultsAfter);
};
