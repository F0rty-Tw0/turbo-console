import { describe, expect, it } from 'vitest';

import type { Position, Positions } from '../../bridge/common/graph-state.type.ts';
import { FOLDER_PADDING_PX } from '../common/graph.const.ts';
import type {
  ModuleBox,
  ModuleDirLeaf,
  ModuleFileLeaf,
  ModuleLeaf,
  ModuleMeasures,
  ModuleScene,
  ModuleStubLeaf
} from '../common/module-scene.type.ts';
import type { NodeSize } from '../common/node-size.type.ts';
import type { RectPx } from '../common/widget.type.ts';
import { NODE_SIZE_STUB } from '../test/stubs/node-size.stub.ts';
import { rectOf } from '../test/utils/rect.spec.util.ts';
import { folderGridOf } from './folder-grid.util.ts';

type RectById = ReadonlyMap<string, RectPx>;

const folderOf = (path: string): string => path.slice(0, Math.max(0, path.lastIndexOf('/')));

const boxOf = (path: string): ModuleBox => {
  const parent = path === '' ? null : `dir:${folderOf(path)}`;
  const box: ModuleBox = { id: `dir:${path}`, path, name: path, parent };

  return box;
};

const fileOf = (path: string): ModuleFileLeaf => {
  const leaf: ModuleFileLeaf = { kind: 'file', id: `file:${path}`, path, label: path, parent: `dir:${folderOf(path)}` };

  return leaf;
};

const cardOf = (path: string): ModuleDirLeaf => {
  const parent = `dir:${folderOf(path)}`;
  const leaf: ModuleDirLeaf = { kind: 'dir', id: `dir:${path}`, path, label: path, fileCount: 2, parent };

  return leaf;
};

const STUB_LEAF: ModuleStubLeaf = { kind: 'stub', id: 'pkg:@s/x', name: '@s/x', label: '@s/x', parent: null };

const sceneOf = (folders: string[], leaves: ModuleLeaf[]): ModuleScene => {
  const boxes = folders.map(boxOf);
  const scene: ModuleScene = { boxes, leaves, links: [], leafCount: leaves.length, fileIds: [], circular: new Set() };

  return scene;
};

const sizeOf = (width: number, height: number): NodeSize => {
  const size: NodeSize = { width, height };

  return size;
};

/** Leaves are sized by id, else `NODE_SIZE_STUB`; titles are as wide as `titles` says by folder path, else 40 px. */
const measuresOf = (sizes: Record<string, NodeSize>, titles: Record<string, number> = {}): ModuleMeasures => {
  const measures: ModuleMeasures = {
    sizeOf: (leaf) => sizes[leaf.id] ?? NODE_SIZE_STUB,
    titleWidthOf: (box) => titles[box.path] ?? 40
  };

  return measures;
};

const unionOf = (left: RectPx, right: RectPx): RectPx => {
  const x1 = Math.min(left.x1, right.x1);
  const y1 = Math.min(left.y1, right.y1);
  const x2 = Math.max(left.x2, right.x2);
  const y2 = Math.max(left.y2, right.y2);

  return rectOf(x1, y1, x2, y2);
};

const centreIn = (positions: Positions, id: string): Position => {
  const centre = positions[id];

  if (centre === undefined) throw new Error(`no position for ${id}`);

  return centre;
};

const leafRectOf = (leaf: ModuleLeaf, measures: ModuleMeasures, positions: Positions): RectPx => {
  const { width, height } = measures.sizeOf(leaf);
  const { x, y } = centreIn(positions, leaf.id);

  return rectOf(x - width / 2, y - height / 2, x + width / 2, y + height / 2);
};

const rectIn = (rects: RectById, id: string): RectPx => {
  const rect = rects.get(id);

  if (rect === undefined) throw new Error(`no rectangle for ${id}`);

  return rect;
};

/** How far a child's bounds reach past its body: half its 1 px border and Cytoscape's 1 px margin. */
const CHILD_REACH_PX = 1.5;

/** A box as Cytoscape derives it from its children: their bounds, at least the title wide, plus the padding. */
const boxRectOf = (children: RectPx[], titleWidth: number): RectPx => {
  const content = children.reduce(unionOf);
  const left = content.x1 - CHILD_REACH_PX;
  const right = Math.max(content.x2 + CHILD_REACH_PX, left + titleWidth);
  const pad = FOLDER_PADDING_PX;
  const padDown = pad + CHILD_REACH_PX;

  return rectOf(left - pad, content.y1 - padDown, right + pad, content.y2 + padDown);
};

/** Every leaf's rectangle, and every box's, children before parents. */
const rectsOf = (scene: ModuleScene, measures: ModuleMeasures, positions: Positions): RectById => {
  const leafEntries = scene.leaves.map((leaf): [string, RectPx] => [leaf.id, leafRectOf(leaf, measures, positions)]);
  const rects = new Map(leafEntries);
  const childrenOf = Map.groupBy([...scene.boxes, ...scene.leaves], (node) => node.parent);

  for (const box of scene.boxes.toReversed()) {
    const children = childrenOf.get(box.id) ?? [];
    const childRects = children.map((child) => rectIn(rects, child.id));

    rects.set(box.id, boxRectOf(childRects, measures.titleWidthOf(box)));
  }

  return rects;
};

/** The wider of the gaps across and down; negative when the two overlap. */
const gapOf = (left: RectPx, right: RectPx): number => {
  const across = Math.max(right.x1 - left.x2, left.x1 - right.x2);
  const down = Math.max(right.y1 - left.y2, left.y1 - right.y2);

  return Math.max(across, down);
};

/** The smallest gap between any two of `ids`. */
const closestOf = (rects: RectById, ids: string[]): number => {
  const gapsAfter = (id: string, index: number): number[] => {
    const rect = rectIn(rects, id);
    const others = ids.slice(index + 1);

    return others.map((other) => gapOf(rect, rectIn(rects, other)));
  };
  const gaps = ids.flatMap(gapsAfter);

  return gaps.reduce((least, gap) => Math.min(least, gap), Infinity);
};

const LEAF_SIZE = sizeOf(100, 32);

describe('FEATURE: folder grid', () => {
  describe('GIVEN two 100 x 32 files in the root box', () => {
    const pair = [fileOf('a.ts'), fileOf('b.ts')];
    const sizes = { 'file:a.ts': LEAF_SIZE, 'file:b.ts': LEAF_SIZE };

    it('WHEN a 300 px file makes the row wide enough THEN they sit exactly 124 px apart on one line', () => {
      const scene = sceneOf([''], [...pair, fileOf('wide.ts')]);

      const positions = folderGridOf(scene, measuresOf({ ...sizes, 'file:wide.ts': sizeOf(300, 32) }));

      const left = centreIn(positions, 'file:a.ts');

      expect(positions['file:b.ts']).toStrictEqual({ x: left.x + 124, y: left.y });
    });

    it('WHEN they are alone THEN the second passes the 144 px target and wraps 56 px down', () => {
      const positions = folderGridOf(sceneOf([''], pair), measuresOf(sizes));

      const top = centreIn(positions, 'file:a.ts');

      expect(positions['file:b.ts']).toStrictEqual({ x: top.x, y: top.y + 56 });
    });
  });

  describe('GIVEN a short and a tall file in one row and a wide one under them', () => {
    it('WHEN laid out THEN the row aligns at the top and the next starts 24 px under its tallest', () => {
      const scene = sceneOf([''], [fileOf('tall.ts'), fileOf('short.ts'), fileOf('wide.ts')]);
      const measures = measuresOf({ 'file:tall.ts': sizeOf(100, 60), 'file:short.ts': LEAF_SIZE, 'file:wide.ts': sizeOf(300, 32) });

      const rects = rectsOf(scene, measures, folderGridOf(scene, measures));

      const tall = rectIn(rects, 'file:tall.ts');

      expect(rectIn(rects, 'file:short.ts').y1).toBe(tall.y1);
      expect(rectIn(rects, 'file:wide.ts').y1).toBe(tall.y2 + 24);
    });
  });

  describe('GIVEN three nested levels that mix files and folders', () => {
    const folders = ['', 'src', 'src/lib', 'src/lib/deep', 'src/ui', 'test'];
    const paths = [
      'src/lib/deep/a.ts',
      'src/lib/deep/b.ts',
      'src/lib/c.ts',
      'src/ui/d.ts',
      'src/e.ts',
      'src/f.ts',
      'test/g.ts',
      'h.ts'
    ];
    const scene = sceneOf(folders, paths.map(fileOf));
    const measures = measuresOf({ 'file:src/lib/c.ts': sizeOf(220, 60), 'file:src/e.ts': sizeOf(60, 90) }, { 'src/ui': 260 });
    const rects = rectsOf(scene, measures, folderGridOf(scene, measures));

    it('WHEN laid out THEN no two files overlap', () => {
      const ids = scene.leaves.map((leaf) => leaf.id);

      expect(closestOf(rects, ids)).toBeGreaterThanOrEqual(24);
    });

    it.each(['dir:', 'dir:src', 'dir:src/lib'])(
      'WHEN laid out THEN the folders and files directly in %s stay 24 px apart',
      (parent) => {
        const nodes = [...scene.boxes, ...scene.leaves];
        const siblings = nodes.filter((node) => node.parent === parent);
        const ids = siblings.map((node) => node.id);

        expect(closestOf(rects, ids)).toBe(24);
      }
    );
  });

  describe('GIVEN a folder with a 400 px title over one 60 px file, a sibling folder and a wide file', () => {
    const scene = sceneOf(['', 'titled', 'next'], [fileOf('titled/a.ts'), fileOf('next/b.ts'), fileOf('wide.ts')]);
    const measures = measuresOf({ 'file:titled/a.ts': sizeOf(60, 32), 'file:wide.ts': sizeOf(1000, 32) }, { titled: 400 });
    const rects = rectsOf(scene, measures, folderGridOf(scene, measures));
    const titled = rectIn(rects, 'dir:titled');

    it('WHEN laid out THEN the sibling starts 24 px right of the title, on the same line', () => {
      const next = rectIn(rects, 'dir:next');

      expect([next.x1 - titled.x2, next.y1]).toStrictEqual([24, titled.y1]);
    });

    it('WHEN laid out THEN the file comes after the folders, 24 px under them', () => {
      expect(rectIn(rects, 'file:wide.ts').y1 - titled.y2).toBe(24);
    });
  });

  describe('GIVEN a collapsed folder card, a file and a stub', () => {
    const scene = sceneOf([''], [cardOf('lib'), fileOf('a.ts'), STUB_LEAF]);
    const measures = measuresOf({});
    const positions = folderGridOf(scene, measures);

    it('WHEN laid out THEN each has a position and the root box has none', () => {
      expect(Object.keys(positions).toSorted()).toStrictEqual(['dir:lib', 'file:a.ts', 'pkg:@s/x']);
    });

    it('WHEN laid out THEN the stub is 24 px outside the root box', () => {
      const rects = rectsOf(scene, measures, positions);

      expect(closestOf(rects, ['dir:', 'pkg:@s/x'])).toBe(24);
    });
  });

  describe('GIVEN an empty scene', () => {
    it('WHEN laid out THEN there are no positions', () => {
      expect(folderGridOf(sceneOf([], []), measuresOf({}))).toStrictEqual({});
    });
  });

  describe('GIVEN 5,000 files in 250 folders', () => {
    const areas = Array.from({ length: 10 }, (_, index) => `area${index}`);
    const nestedOf = (area: string): string[] => Array.from({ length: 24 }, (_, index) => `${area}/folder${index}`);
    const nested = areas.flatMap(nestedOf);
    const folders = [...areas, ...nested];
    const filesOf = (folder: string): ModuleLeaf[] => Array.from({ length: 20 }, (_, index) => fileOf(`${folder}/file${index}.ts`));
    const files = folders.flatMap(filesOf);
    const scene = sceneOf(['', ...folders], files);
    const measures = measuresOf({});

    it('WHEN laid out THEN the longest side is at most twice the shortest', () => {
      const root = rectIn(rectsOf(scene, measures, folderGridOf(scene, measures)), 'dir:');
      const sides = [root.x2 - root.x1, root.y2 - root.y1];

      expect([folders.length, scene.leafCount]).toStrictEqual([250, 5000]);
      expect(Math.max(...sides) / Math.min(...sides)).toBeLessThanOrEqual(2);
    });

    it('WHEN laid out twice THEN both runs give the same positions', () => {
      expect(folderGridOf(scene, measures)).toStrictEqual(folderGridOf(scene, measures));
    });
  });
});
