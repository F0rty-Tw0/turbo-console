import type { ElkNode } from 'elkjs/lib/elk-api.js';

import type { Positions, Routes } from '../../bridge/common/graph-state.type.ts';
import { ELK_NODES_MAX } from '../common/graph.const.ts';
import type { BoxFrames, ElkLike, FallbackCause, LayoutResult, LayoutRunner, LayoutRunnerDeps } from '../common/layout.type.ts';
import { nestedCentresOf } from '../utils/elk-centres.util.ts';
import { flatElkGraphOf } from '../utils/elk-flat-graph.util.ts';
import { boxFramesOf } from '../utils/elk-frames.util.ts';
import { elkNodeCountOf } from '../utils/elk-node-count.util.ts';
import { routesOf } from '../utils/elk-routes.util.ts';
import { gridPositions } from '../utils/grid-layout.util.ts';

/**
 * Resolves `timeout` when no layout lands within `timeoutMs`; rejects on a worker `error` event or a rejected layout. The
 * timer never outlives it.
 */
const layoutWithin = async (elk: ElkLike, graph: ElkNode, timeoutMs: number): Promise<ElkNode | 'timeout'> => {
  const race = (resolve: (outcome: ElkNode | 'timeout') => void, reject: (error: unknown) => void): void => {
    const timeOut = (): void => resolve('timeout');
    const timer = setTimeout(timeOut, timeoutMs);
    const succeed = (laidOut: ElkNode): void => {
      clearTimeout(timer);
      resolve(laidOut);
    };
    const fail = (error: unknown): void => {
      clearTimeout(timer);
      reject(error);
    };
    const failWith = (message: string): void => fail(new Error(message));

    elk.onError(failWith);
    void elk.layout(graph).then(succeed, fail);
  };

  return new Promise(race);
};

const failed = (): 'failure' => 'failure';

const engineOf = (fallbackCause: FallbackCause | null): LayoutResult['engine'] => {
  return fallbackCause === null ? 'elk' : 'fallback';
};

/** The fallback's positions, or a plain grid when the fallback throws too, so a run always ends with a layout. */
const fallbackPositions = (fallback: LayoutRunnerDeps['fallback'], graph: ElkNode): Positions => {
  const flat = flatElkGraphOf(graph);

  try {
    return fallback(flat);
  } catch {
    return gridPositions(flat);
  }
};

/**
 * Lays graphs out on one reused ELK. A current run that times out (cause `timeout`) or fails (no ELK, worker error,
 * rejected layout; cause `failure`) drops that ELK and returns fallback positions; the next run creates a fresh one. A
 * graph of more than `ELK_NODES_MAX` nodes goes to the fallback, cause `oversize`, without ELK unless the run `isForced`
 * (Re-layout, Retry). The fallback is the run's own when it passes one, else `deps.fallback`.
 * A run that a newer run overtook resolves `null` whatever its outcome and touches nothing, so a stale timeout never
 * terminates the worker the newer run is using. A run that starts while another is in flight terminates that ELK and
 * lays out on a fresh one, because ELK works one job at a time: queued behind the stale job, the new run's timeout
 * would run out early.
 */
export const createLayoutRunner = (deps: LayoutRunnerDeps): LayoutRunner => {
  let elk: ElkLike | null = null;
  let latest = 0;
  let busy: ElkLike | null = null;
  const dropBusyElk = (): void => {
    if (busy === null || busy !== elk) return;

    busy.terminate();
    elk = null;
  };
  const run = async (hash: string, graph: ElkNode, isForced = false, fallback = deps.fallback): Promise<LayoutResult | null> => {
    latest += 1;

    const ticket = latest;
    const start = performance.now();
    const resultOf = (positions: Positions, routes: Routes, boxFrames: BoxFrames, cause: FallbackCause | null): LayoutResult => {
      const ms = Math.round(performance.now() - start);
      const result: LayoutResult = { hash, positions, routes, boxFrames, engine: engineOf(cause), fallbackCause: cause, ms };

      return result;
    };
    const fallbackResult = (cause: FallbackCause): LayoutResult => {
      const positions = fallbackPositions(fallback, graph);

      return resultOf(positions, {}, {}, cause);
    };

    dropBusyElk();

    const nodeCount = elkNodeCountOf(graph);
    const isOversize = !isForced && nodeCount > ELK_NODES_MAX;

    if (isOversize) return fallbackResult('oversize');

    try {
      elk ??= deps.createElk();
    } catch {
      return fallbackResult('failure');
    }

    const current = elk;

    busy = current;

    const settled = layoutWithin(current, graph, deps.timeoutMs);
    const outcome = await settled.catch(failed);

    if (busy === current) busy = null;

    const isStale = ticket !== latest;

    if (isStale) return null;

    if (typeof outcome === 'string') {
      current.terminate();
      elk = null;

      return fallbackResult(outcome);
    }

    const positions = nestedCentresOf(outcome);
    const routes = routesOf(outcome);

    return resultOf(positions, routes, boxFramesOf(outcome), null);
  };
  const runner: LayoutRunner = { run };

  return runner;
};
