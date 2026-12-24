import cytoscape from 'cytoscape';
import type { BoundingBox12, Core } from 'cytoscape';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { ModuleBox, ModuleLeaf, ModuleScene } from '../common/module-scene.type.ts';
import { CARD_MEASURES_STUB } from '../test/stubs/graph-card.stub.ts';
import { MODULE_MEASURES_STUB } from '../test/stubs/module-scene.stub.ts';
import { frameLineOf } from '../test/utils/box-frame.spec.util.ts';
import { CANVAS_COLORS } from '../test/utils/canvas-elements.spec.util.ts';
import { folderGridOf } from '../utils/folder-grid.util.ts';
import { createModuleCanvas } from './graph-module-view.ts';
import { graphStyleOf } from './graph-style.ts';

const DEPTH = 10;

const LEVELS = Array.from({ length: DEPTH }, (_, level) => level);

const ROOT: ModuleBox = { id: 'dir:', path: '', name: '', parent: null };

/** The path of folder `top` at `level`: `left`, `left/left`, and so on. */
const pathOf = (top: string, level: number): string => Array.from({ length: level + 1 }, () => top).join('/');

const chainOf = (top: string): ModuleBox[] => {
  const boxOf = (level: number): ModuleBox => {
    const path = pathOf(top, level);
    const parent = level === 0 ? ROOT.id : `dir:${pathOf(top, level - 1)}`;
    const box: ModuleBox = { id: `dir:${path}`, path, name: top, parent };

    return box;
  };

  return LEVELS.map(boxOf);
};

const fileIn = (top: string): ModuleLeaf => {
  const folder = pathOf(top, DEPTH - 1);
  const path = `${folder}/a.ts`;
  const leaf: ModuleLeaf = { kind: 'file', id: `file:${path}`, path, label: 'a.ts', parent: `dir:${folder}` };

  return leaf;
};

const chainsSceneOf = (tops: string[]): ModuleScene => {
  const chains = tops.flatMap(chainOf);
  const leaves = tops.map(fileIn);
  const scene: ModuleScene = {
    boxes: [ROOT, ...chains],
    leaves,
    links: [],
    leafCount: leaves.length,
    fileIds: [],
    circular: new Set()
  };

  return scene;
};

describe('FEATURE: the folder grid, drawn', () => {
  let cy: Core;

  beforeEach(() => {
    cy = cytoscape({ headless: true, styleEnabled: true });
    cy.style(graphStyleOf(CANVAS_COLORS, 'sans-serif', false, CARD_MEASURES_STUB));
  });

  afterEach(() => cy.destroy());

  describe('GIVEN three sibling folders, each 10 folders deep over one file', () => {
    it('WHEN they are drawn THEN the frames stay 24 px apart, across and down', () => {
      const scene = chainsSceneOf(['left', 'next', 'under']);
      const frameOf = (id: string): BoundingBox12 => frameLineOf(cy.$id(id));

      createModuleCanvas(cy).show({ scene, positions: folderGridOf(scene, MODULE_MEASURES_STUB), measures: MODULE_MEASURES_STUB });

      const left = frameOf('dir:left');

      expect(frameOf('dir:next').x1 - left.x2).toBeCloseTo(24);
      expect(frameOf('dir:under').y1 - left.y2).toBeCloseTo(24);
    });
  });
});
