import type { ElkNode } from 'elkjs/lib/elk-api.js';

import type { LayoutGrouping } from '../../../bridge/common/graph-message.type.ts';
import type { GraphEdge, GraphPackage, GraphReady } from '../../../bridge/common/graph-state.type.ts';
import type { NodeSize } from '../../common/node-size.type.ts';
import { drawnGraphOf } from '../../utils/drawn-graph.util.ts';
import { layoutGraphOf } from '../../utils/elk-graph.util.ts';
import { TASK_STATE_STUB } from '../stubs/graph-task.stub.ts';
import { seededRandomOf } from './seeded-random.spec.util.ts';

const MONOREPO_SEED = 11;

const MONOREPO_FOLDERS = 6;

const DEPENDENCIES_MAX = 3;

const packageOf = (index: number): GraphPackage => {
  const name = `pkg-${index}`;
  const pkg: GraphPackage = { name, bareName: name, path: `group-${index % MONOREPO_FOLDERS}/${name}`, tags: [], taskCount: 0 };

  return pkg;
};

const sizeOf = (name: string): NodeSize => {
  const size: NodeSize = { width: 90 + name.length * 7, height: 42 };

  return size;
};

const edgeOf = (source: string, target: number): GraphEdge => {
  const edge: GraphEdge = { source, target: `pkg-${target}` };

  return edge;
};

/** Each package after the first depends on 1–3 distinct earlier ones, picked by a seeded generator. */
const edgesOf = (packages: GraphPackage[]): GraphEdge[] => {
  const random = seededRandomOf(MONOREPO_SEED);
  const edgesFrom = (source: GraphPackage, index: number): GraphEdge[] => {
    if (index === 0) return [];

    const count = 1 + Math.floor(random() * DEPENDENCIES_MAX);
    const picks = Array.from({ length: count }, () => Math.floor(random() * index));
    const unique = new Set(picks);
    const targets = [...unique];

    return targets.map((target) => edgeOf(source.name, target));
  };

  return packages.flatMap(edgesFrom);
};

/** The ELK input of a synthetic monorepo of `count` packages in 6 folders, as the production package builder makes it. */
export const monorepoInputOf = (count: number, mode: LayoutGrouping): ElkNode => {
  const packages = Array.from({ length: count }, (_, index) => packageOf(index));
  const edges = edgesOf(packages);
  const state: GraphReady = { ...TASK_STATE_STUB, packages, edges, tasks: [] };
  const drawn = drawnGraphOf(state);

  return layoutGraphOf(drawn, mode, sizeOf);
};
