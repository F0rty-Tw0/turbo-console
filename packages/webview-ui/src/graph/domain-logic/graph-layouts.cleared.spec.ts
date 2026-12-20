import { beforeEach, describe, expect, it } from 'vitest';

import type { WebviewMessage } from '../../bridge/common/details-message.type.ts';
import type { GraphWebviewMessage } from '../../bridge/common/graph-message.type.ts';
import type { GraphReady } from '../../bridge/common/graph-state.type.ts';
import type { GraphDrag } from '../common/graph-page.type.ts';
import type { LayoutResult } from '../common/layout.type.ts';
import type { LayoutsRig } from '../test/common/graph-layouts.type.ts';
import {
  CLEAR_ROUTES_STUB,
  CROSSED_POSITIONS_STUB,
  CROSSED_ROUTES_STUB,
  CROSSED_STATE_STUB,
  SAVED_FLAT_STUB
} from '../test/stubs/graph-layouts.stub.ts';
import { layoutsRigOf, resultOf } from '../test/utils/graph-layouts.spec.util.ts';
import { GraphLayouts } from './graph-layouts.ts';

const CROSSED_ELK: LayoutResult = resultOf('h1', CROSSED_POSITIONS_STUB);

const CROSSED_RESULT: LayoutResult = { ...CROSSED_ELK, routes: CROSSED_ROUTES_STUB };

const DRAG: GraphDrag = { positions: CROSSED_POSITIONS_STUB, touched: ['b'] };

/** The crossed layout cached as ELK laid it out, before any clear-lines pass. */
const CROSSED_CACHED: GraphReady = { ...CROSSED_STATE_STUB, positions: CROSSED_POSITIONS_STUB, routes: CROSSED_ROUTES_STUB };

const CROSSED_B_X = CROSSED_POSITIONS_STUB['b']?.x;

const CROSSED_B_Y = CROSSED_POSITIONS_STUB['b']?.y;

type Message = WebviewMessage | GraphWebviewMessage | undefined;

const positionsIn = (message: Message): unknown => {
  if (message?.type !== 'positions') return undefined;

  return message.positions;
};

const routesIn = (message: Message): unknown => {
  if (message?.type !== 'positions') return undefined;

  return message.routes;
};

describe('FEATURE: GraphLayouts clear-lines pass and Tidy lines', () => {
  let rig: LayoutsRig;
  let layouts: GraphLayouts;

  beforeEach(() => {
    rig = layoutsRigOf();
    layouts = new GraphLayouts(rig.deps);
  });

  describe('GIVEN a cleared flat layout landed', () => {
    beforeEach(async () => {
      rig.setDrawn(CROSSED_STATE_STUB);
      void layouts.show(CROSSED_STATE_STUB, SAVED_FLAT_STUB);
      await rig.runs.settle(0, CROSSED_RESULT);
    });

    it('WHEN its first post is read THEN the posted layout is the cleared one, not the ELK one', () => {
      const posted = positionsIn(rig.posts().at(0));

      expect(posted).not.toStrictEqual(CROSSED_POSITIONS_STUB);
    });

    it('WHEN the reader drags a box back onto the line THEN the drag posts its positions unchanged', () => {
      layouts.dragged(DRAG);

      const posted = positionsIn(rig.posts().at(-1));

      expect(posted).toStrictEqual(DRAG.positions);
    });

    it('WHEN the reader tidies THEN nothing is placed or posted', () => {
      const postCount = rig.posts().length;

      layouts.tidy();

      expect([rig.view.setPositions.mock.calls.length, rig.posts().length]).toStrictEqual([0, postCount]);
    });

    it('WHEN the reader drags a box back onto the line and tidies THEN the box slides off it again', () => {
      layouts.dragged(DRAG);
      layouts.tidy();

      const placed = rig.view.setPositions.mock.lastCall?.[0];

      expect(placed).toHaveProperty('b.y', CROSSED_B_Y);
      expect(placed).not.toHaveProperty('b.x', CROSSED_B_X);
    });
  });

  describe('GIVEN a cached layout with the a to c line through b on screen', () => {
    beforeEach(async () => {
      rig.setDrawn(CROSSED_CACHED);
      await layouts.show(CROSSED_CACHED, SAVED_FLAT_STUB);
    });

    it('WHEN the reader tidies THEN b is placed off the line along x', () => {
      layouts.tidy();

      const placed = rig.view.setPositions.mock.lastCall?.[0];

      expect(placed).toHaveProperty('b.y', CROSSED_B_Y);
      expect(placed).not.toHaveProperty('b.x', CROSSED_B_X);
    });

    it('WHEN the reader tidies THEN a positions post carries the placed positions', () => {
      layouts.tidy();

      const placed = rig.view.setPositions.mock.lastCall?.[0];
      const posted = positionsIn(rig.posts().at(-1));

      expect(posted).toStrictEqual(placed);
    });

    it('WHEN the reader tidies THEN the route of the moved a to c edge is gone and the unmoved edge keeps its', () => {
      layouts.tidy();

      const routes = routesIn(rig.posts().at(-1));

      expect(routes).toStrictEqual(CLEAR_ROUTES_STUB);
    });

    it('WHEN the reader tidies THEN the camera stays', () => {
      layouts.tidy();

      expect(rig.view.fit).not.toHaveBeenCalled();
    });

    it('WHEN a re-layout is in flight and the reader tidies THEN nothing is placed or posted', () => {
      void layouts.relayout();

      const postCount = rig.posts().length;

      layouts.tidy();

      expect([rig.view.setPositions.mock.calls.length, rig.posts().length]).toStrictEqual([0, postCount]);
    });
  });
});
