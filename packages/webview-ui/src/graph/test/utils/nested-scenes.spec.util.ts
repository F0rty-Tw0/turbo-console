import elkConstructor from 'elkjs/lib/elk.bundled.js';

import type { Positions } from '../../../bridge/common/graph-state.type.ts';
import type {
  ModuleBox,
  ModuleDirLeaf,
  ModuleFileLeaf,
  ModuleLeaf,
  ModuleMeasures,
  ModuleScene,
  ModuleStubLeaf
} from '../../common/module-scene.type.ts';
import type { NodeSize } from '../../common/node-size.type.ts';
import { nestedCentresOf } from '../../utils/elk-centres.util.ts';
import { elkModuleGraphOf } from '../../utils/elk-module-graph.util.ts';
import { clashesOf } from '../../utils/frame-clashes.util.ts';
import { leafLayoutOf } from '../../utils/leaf-layout.util.ts';
import { crossingsOf } from '../../utils/line-crossings.util.ts';
import { nestedNodesOf } from '../../utils/nested-frames.util.ts';
import type { NestedLeafRecord, NestedPlacement, NestedSceneName, NestedSceneRecord } from '../common/nested-scenes.type.ts';
import scenesJson from '../stubs/nested-scenes.stub.json' with { type: 'json' };

const LETTER_WIDTH = 7.2;

const LABEL_PADDING = 24;

const CARD_WIDTH_MIN = 60;

const CARD_HEIGHT = 42;

const leafOf = (record: NestedLeafRecord): ModuleLeaf => {
  const { id, label, path = '', name = '', fileCount = 0 } = record;
  const parent = record.parent ?? '';

  switch (record.kind) {
    case 'dir': {
      const dir: ModuleDirLeaf = { kind: 'dir', id, path, label, fileCount, parent };

      return dir;
    }
    case 'file': {
      const file: ModuleFileLeaf = { kind: 'file', id, path, label, parent };

      return file;
    }
    case 'stub': {
      const stub: ModuleStubLeaf = { kind: 'stub', id, name, label, parent: null };

      return stub;
    }
    default:
      throw new Error(`nested scenes: unknown leaf kind ${record.kind}`);
  }
};

const sceneOf = (name: NestedSceneName): ModuleScene => {
  const record: NestedSceneRecord = scenesJson[name];
  const leaves = record.leaves.map(leafOf);
  const scene: ModuleScene = { ...record, leaves, circular: new Set() };

  return scene;
};

const sizeOf = (leaf: ModuleLeaf): NodeSize => {
  const labelWidth = LETTER_WIDTH * leaf.label.length + LABEL_PADDING;
  const size: NodeSize = { width: Math.max(CARD_WIDTH_MIN, labelWidth), height: CARD_HEIGHT };

  return size;
};

const titleWidthOf = (box: ModuleBox): number => LETTER_WIDTH * box.name.length;

const MEASURES: ModuleMeasures = { sizeOf, titleWidthOf };

/** A captured scene laid out by real elkjs. elkjs writes its answer into the graph it is given, so it gets a copy. */
export const laidSceneOf = async (name: NestedSceneName): Promise<NestedPlacement> => {
  const scene = sceneOf(name);
  const graph = elkModuleGraphOf(scene, MEASURES);
  const elk = new elkConstructor();
  const copy = structuredClone(graph);
  const laidOut = await elk.layout(copy);
  const positions = nestedCentresOf(laidOut);
  const titleWidths = new Map(scene.boxes.map((box): [string, number] => [box.id, titleWidthOf(box)]));
  const placement: NestedPlacement = { graph, titleWidths, positions };

  return placement;
};

/** `positions` with one card, drawn by `random`, put on the centre of another. */
export const droppedOf = (positions: Positions, random: () => number): Positions => {
  const ids = Object.keys(positions);
  const from = Math.floor(random() * ids.length);
  const step = 1 + Math.floor(random() * (ids.length - 1));
  const card = ids[from] ?? '';
  const under = ids[(from + step) % ids.length] ?? '';
  const centre = positions[under] ?? { x: 0, y: 0 };
  const dropped: Positions = { ...positions, [card]: centre };

  return dropped;
};

/** How many straight lines of the placement's graph run within `margin` px of a card, with the cards at `positions`. */
export const linesNearCardsOf = (placement: NestedPlacement, positions: Positions, margin: number): number => {
  const layout = leafLayoutOf(placement.graph, positions);

  return crossingsOf(layout, layout.x, margin);
};

const clashKeysOf = (placement: NestedPlacement, positions: Positions): ReadonlySet<string> => {
  const layout = leafLayoutOf(placement.graph, positions);
  const nodes = nestedNodesOf(placement.graph, layout, placement.titleWidths);

  return clashesOf(nodes, layout, layout.x);
};

/** The clashes of cards and frames at `positions` that the placement's own positions do not have. */
export const newClashesOf = (placement: NestedPlacement, positions: Positions): string[] => {
  const before = clashKeysOf(placement, placement.positions);
  const after = clashKeysOf(placement, positions);

  return Array.from(after).filter((key) => !before.has(key));
};
