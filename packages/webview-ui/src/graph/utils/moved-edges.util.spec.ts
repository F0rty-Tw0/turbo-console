import type { ElkEdge, ElkNode } from 'elkjs/lib/elk-api.js';
import { describe, expect, it } from 'vitest';

import type { Position, Positions } from '../../bridge/common/graph-state.type.ts';
import { movedEdgeIdsOf } from './moved-edges.util.ts';

const A_TO_B: ElkEdge = { id: 'a-b', sources: ['a'], targets: ['b'] };

const B_TO_C: ElkEdge = { id: 'b-c', sources: ['b'], targets: ['c'] };

const WRAPPED_LEAVES: ElkNode[] = [{ id: 'c' }];

/** A packing wrapper compound holding c and the b → c edge. */
const WRAPPER: ElkNode = { id: 'wrap', children: WRAPPED_LEAVES, edges: [B_TO_C] };

const ROOT_CHILDREN: ElkNode[] = [{ id: 'a' }, { id: 'b' }, WRAPPER];

/** a → b on the root, b → c inside a wrapper compound. */
const GRAPH: ElkNode = { id: 'root', children: ROOT_CHILDREN, edges: [A_TO_B] };

const A: Position = { x: 0, y: 0 };

const B: Position = { x: 0, y: 100 };

const B_LOWER: Position = { x: 0, y: 120 };

const C: Position = { x: 0, y: 200 };

const C_RIGHT: Position = { x: 40, y: 200 };

const BEFORE: Positions = { a: A, b: B, c: C };

describe('FEATURE: movedEdgeIdsOf', () => {
  describe('GIVEN no centre changed', () => {
    it('WHEN the moved edges are read THEN there are none', () => {
      const moved = movedEdgeIdsOf(GRAPH, BEFORE, { ...BEFORE });

      expect(moved).toStrictEqual([]);
    });
  });

  describe('GIVEN only c moved, inside a wrapper', () => {
    it('WHEN the moved edges are read THEN only the wrapped b to c edge is', () => {
      const moved = movedEdgeIdsOf(GRAPH, BEFORE, { ...BEFORE, c: C_RIGHT });

      expect(moved).toStrictEqual(['b-c']);
    });
  });

  describe('GIVEN b moved along y only', () => {
    it('WHEN the moved edges are read THEN both of its edges are', () => {
      const moved = movedEdgeIdsOf(GRAPH, BEFORE, { ...BEFORE, b: B_LOWER });

      expect(moved).toStrictEqual(['a-b', 'b-c']);
    });
  });
});
