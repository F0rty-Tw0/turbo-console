import { beforeEach, describe, expect, it } from 'vitest';

import { GraphLayouts } from './graph-layouts.ts';
import type { WebviewMessage } from '../../bridge/common/details-message.type.ts';
import type { GraphWebviewMessage } from '../../bridge/common/graph-message.type.ts';
import type { GraphDrag } from '../common/graph-page.type.ts';
import type { LayoutResult } from '../common/layout.type.ts';
import type { LayoutsRig } from '../test/common/graph-layouts.type.ts';
import {
  CROSSED_POSITIONS_STUB,
  CROSSED_ROUTES_STUB,
  CROSSED_STATE_STUB,
  SAVED_FLAT_STUB
} from '../test/stubs/graph-layouts.stub.ts';
import { layoutsRigOf, resultOf } from '../test/utils/graph-layouts.spec.util.ts';

const CROSSED_ELK: LayoutResult = resultOf('h1', CROSSED_POSITIONS_STUB);

const CROSSED_RESULT: LayoutResult = { ...CROSSED_ELK, routes: CROSSED_ROUTES_STUB };

const DRAG: GraphDrag = { positions: CROSSED_POSITIONS_STUB, touched: ['b'] };

const positionsIn = (message: WebviewMessage | GraphWebviewMessage | undefined): unknown => {
  if (message?.type !== 'positions') return undefined;

  return message.positions;
};

describe('FEATURE: GraphLayouts clear-lines pass', () => {
  let rig: LayoutsRig;
  let layouts: GraphLayouts;

  beforeEach(async () => {
    rig = layoutsRigOf();
    layouts = new GraphLayouts(rig.deps);
    rig.setDrawn(CROSSED_STATE_STUB);
    void layouts.show(CROSSED_STATE_STUB, SAVED_FLAT_STUB);
    await rig.runs.settle(0, CROSSED_RESULT);
  });

  describe('GIVEN a cleared flat layout landed', () => {
    it('THEN the posted layout is the cleared one, not the ELK one', () => {
      const posted = positionsIn(rig.posts().at(0));

      expect(posted).not.toStrictEqual(CROSSED_POSITIONS_STUB);
    });

    it('WHEN the reader drags a box back onto the line THEN the drag posts its positions unchanged', () => {
      layouts.dragged(DRAG);

      const posted = positionsIn(rig.posts().at(-1));

      expect(posted).toStrictEqual(DRAG.positions);
    });
  });
});
