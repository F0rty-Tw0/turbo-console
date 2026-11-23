import type { Core } from 'cytoscape';

import { packageNodes } from './graph-boxes.ts';

/** The idle callback each graph's warm waits on, so a new warm on the same graph cancels the one still running. */
const pendingWarms = new WeakMap<Core, number>();

/**
 * Applies each package's style and label bounds in idle time, packages one by one until the idle deadline runs out, then
 * the rest in the next idle callback. Cytoscape applies a style only when something reads it, so without this a package
 * inside a collapsed box pays for it on the first expand. `boundingBox` is the read: it applies a dirty style and
 * recalculates the label of a style-dirty package, where reading the style alone would clear the dirty flag that tells
 * the bounds the label changed. A second warm on the same graph restarts over its current packages.
 */
export const warmPackageStyles = (cy: Core): void => {
  const nodes = packageNodes(cy);
  const count = nodes.length;
  let next = 0;
  const warmNext = (): void => {
    const node = nodes.eq(next);
    const isInGraph = node.inside();

    next += 1;

    if (isInGraph) node.boundingBox();
  };
  const warmWhileIdle = (deadline: IdleDeadline): void => {
    const isGone = cy.destroyed();

    if (isGone) return;

    let isIdle = deadline.timeRemaining() > 0;

    while (isIdle && next < count) {
      warmNext();
      isIdle = deadline.timeRemaining() > 0;
    }

    const isDone = next >= count;

    if (isDone) {
      pendingWarms.delete(cy);

      return;
    }

    pendingWarms.set(cy, requestIdleCallback(warmWhileIdle));
  };
  const pending = pendingWarms.get(cy);

  if (pending !== undefined) cancelIdleCallback(pending);

  pendingWarms.set(cy, requestIdleCallback(warmWhileIdle));
};
