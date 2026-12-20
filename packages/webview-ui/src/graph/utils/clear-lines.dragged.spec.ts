import type { ElkNode } from 'elkjs/lib/elk-api.js';
import elkConstructor from 'elkjs/lib/elk.bundled.js';
import { beforeAll, describe, expect, it } from 'vitest';

import type { LayoutGrouping } from '../../bridge/common/graph-message.type.ts';
import type { Position, Positions } from '../../bridge/common/graph-state.type.ts';
import { REAL_ELK_HOOK_TIMEOUT_MS, REAL_ELK_TIMEOUT_MS } from '../test/common/real-elk.const.ts';
import { REPO_MODES } from '../test/common/straight-lines.const.ts';
import { frozenNow } from '../test/utils/frozen-clock.spec.util.ts';
import { repoInputOf, straightCrossingsOf } from '../test/utils/straight-lines.spec.util.ts';
import { clearLinesOf } from './clear-lines.util.ts';
import { nestedCentresOf } from './elk-centres.util.ts';

/** A repo package layout as Tidy lines meets it: the ELK input graph, the laid-out graph and the cleared positions. */
type RepoLayout = {
  readonly input: ElkNode;
  readonly graph: ElkNode;
  readonly cleared: Positions;
};

const at = (positions: Positions, id: string): Position => positions[id] ?? { x: 0, y: 0 };

const repoLayoutOf = async (mode: LayoutGrouping): Promise<RepoLayout> => {
  const input = repoInputOf(mode);
  const graph = await new elkConstructor().layout(input);
  const cleared = clearLinesOf(graph, nestedCentresOf(graph), frozenNow);
  const layout: RepoLayout = { input, graph, cleared };

  return layout;
};

/** `positions` with webview-ui slid along x onto the straight turbo-console → core line, as a reader drags it there. */
const onCoreLineOf = (positions: Positions): Positions => {
  const source = at(positions, 'turbo-console');
  const target = at(positions, 'core');
  const box = at(positions, 'webview-ui');
  const lineX = source.x + ((target.x - source.x) * (box.y - source.y)) / (target.y - source.y);
  const onLine: Position = { x: lineX, y: box.y };
  const dragged: Positions = { ...positions, 'webview-ui': onLine };

  return dragged;
};

/** `positions` with core slid `dx` px along x. */
const coreMovedOf = (positions: Positions, dx: number): Positions => {
  const core = at(positions, 'core');
  const moved: Position = { x: core.x + dx, y: core.y };
  const dragged: Positions = { ...positions, core: moved };

  return dragged;
};

/** The Tidy lines pass: the clear-lines pass over the ELK input graph and the on-screen positions. */
const tidiedOf = (layout: RepoLayout, dragged: Positions): Positions => clearLinesOf(layout.input, dragged, frozenNow);

describe('FEATURE: clear-lines pass over a dragged repo package layout (Tidy lines)', { timeout: REAL_ELK_TIMEOUT_MS }, () => {
  let repo: Record<LayoutGrouping, RepoLayout>;

  beforeAll(async () => {
    repo = { flat: await repoLayoutOf('flat'), folders: await repoLayoutOf('folders') };
  }, REAL_ELK_HOOK_TIMEOUT_MS);

  describe('GIVEN webview-ui dragged onto the turbo-console → core line, inside the fan of lines leaving turbo-console', () => {
    it.each(REPO_MODES)('WHEN the %s view is tidied THEN no straight line crosses a box', (mode) => {
      const layout = repo[mode];
      const dragged = onCoreLineOf(layout.cleared);

      const tidied = tidiedOf(layout, dragged);

      expect(straightCrossingsOf(layout.graph, tidied, 2)).toBe(0);
    });

    it.each(REPO_MODES)('WHEN the %s view is tidied THEN no box moves along y', (mode) => {
      const layout = repo[mode];
      const dragged = onCoreLineOf(layout.cleared);
      const ysOf = (positions: Positions): number[] => Object.values(positions).map((position) => position.y);

      const tidied = tidiedOf(layout, dragged);

      expect(ysOf(tidied)).toStrictEqual(ysOf(dragged));
    });
  });

  describe('GIVEN core dragged 20 px right in the folders view, a line through its corner that no state clears by 12 px', () => {
    it('WHEN tidied THEN no straight line crosses a box', () => {
      const layout = repo.folders;
      const dragged = coreMovedOf(layout.cleared, 20);

      const tidied = tidiedOf(layout, dragged);

      expect(straightCrossingsOf(layout.graph, tidied, 2)).toBe(0);
    });
  });
});
