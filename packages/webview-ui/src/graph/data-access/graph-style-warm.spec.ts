import cytoscape from 'cytoscape';
import type { Core } from 'cytoscape';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { warmPackageStyles } from './graph-style-warm.ts';
import { CANVAS_ELEMENTS } from '../test/utils/canvas-elements.spec.util.ts';
import { isStyleDirty } from '../test/utils/cytoscape-internals.spec.util.ts';

/** The idle callbacks waiting to run, by id; a cancelled one is dropped. */
let queued: Map<number, IdleRequestCallback>;

let lastId: number;

let callbacksRun: number;

const requestIdle = (callback: IdleRequestCallback): number => {
  lastId += 1;
  queued.set(lastId, callback);

  return lastId;
};

const cancelIdle = (id: number): void => void queued.delete(id);

/** A deadline with time for one package: it answers idle once, then out of time. */
const oneStepDeadline = (): IdleDeadline => {
  let checks = 0;
  const timeRemaining = (): number => {
    checks += 1;

    return checks === 1 ? 1 : 0;
  };
  const deadline: IdleDeadline = { didTimeout: false, timeRemaining };

  return deadline;
};

/** Runs the queued idle callbacks, and those they queue, until none is left. */
const drainIdle = (): void => {
  for (const [id, callback] of queued) {
    queued.delete(id);
    callbacksRun += 1;
    callback(oneStepDeadline());
  }
};

const PACKAGE_IDS: string[] = ['a', 'b', 'c', '__proto__'];

const dirtyPackageIds = (cy: Core): string[] => {
  const isDirty = (id: string): boolean => isStyleDirty(cy.$id(id)[0] ?? {});

  return PACKAGE_IDS.filter(isDirty);
};

describe('FEATURE: the idle warm of package styles', () => {
  let cy: Core;

  beforeEach(() => {
    queued = new Map();
    lastId = 0;
    callbacksRun = 0;
    vi.stubGlobal('requestIdleCallback', requestIdle);
    vi.stubGlobal('cancelIdleCallback', cancelIdle);
    cy = cytoscape({ headless: true, styleEnabled: true, elements: CANVAS_ELEMENTS });
  });

  afterEach(() => {
    cy.destroy();
    vi.unstubAllGlobals();
  });

  describe('GIVEN a graph of four packages none of which was ever styled', () => {
    it('WHEN the warm is scheduled THEN every package is still style-dirty until idle time comes', () => {
      warmPackageStyles(cy);

      expect(dirtyPackageIds(cy)).toStrictEqual(PACKAGE_IDS);
    });

    it('WHEN the warm drains THEN no package is style-dirty', () => {
      warmPackageStyles(cy);
      drainIdle();

      expect(dirtyPackageIds(cy)).toStrictEqual([]);
    });

    it('WHEN each idle callback has time for one package THEN it runs four callbacks and queues no fifth', () => {
      warmPackageStyles(cy);
      drainIdle();

      expect(callbacksRun).toBe(4);
      expect(queued.size).toBe(0);
    });

    it('WHEN the warm is scheduled twice THEN only the second waits', () => {
      warmPackageStyles(cy);
      warmPackageStyles(cy);

      const ids = queued.keys();

      expect([...ids]).toStrictEqual([2]);
    });

    it('WHEN the graph is destroyed before idle time THEN the warm stops without queueing more', () => {
      warmPackageStyles(cy);
      cy.destroy();
      drainIdle();

      expect(queued.size).toBe(0);
    });
  });
});
