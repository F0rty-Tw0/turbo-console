import type { ElkNode } from 'elkjs/lib/elk-api.js';

import type { Positions } from '../../../bridge/common/graph-state.type.ts';
import type { ModuleBox, ModuleSceneLink } from '../../common/module-scene.type.ts';

/** The captured scenes of `nested-scenes.stub.json`, by name. */
export type NestedSceneName = 'coreFolders' | 'vscodeFeature';

/** A module leaf as the JSON import types it: `kind` a plain string, the fields of every kind optional. */
export type NestedLeafRecord = {
  readonly kind: string;
  readonly id: string;
  readonly label: string;
  readonly parent: string | null;
  readonly path?: string;
  readonly name?: string;
  readonly fileCount?: number;
};

/** A module scene as the JSON import types it. */
export type NestedSceneRecord = {
  readonly boxes: ModuleBox[];
  readonly leaves: NestedLeafRecord[];
  readonly links: ModuleSceneLink[];
  readonly leafCount: number;
  readonly fileIds: string[];
};

/** What the folder-safe pass gets: a nested graph, the title width of each folder by id and the card centres. */
export type NestedPlacement = {
  readonly graph: ElkNode;
  readonly titleWidths: ReadonlyMap<string, number>;
  readonly positions: Positions;
};
