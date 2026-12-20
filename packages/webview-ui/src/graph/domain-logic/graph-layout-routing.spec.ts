import type { Mock } from 'vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { LayoutRouting } from '../common/toolbar-actions.type.ts';
import { layoutRoutingOf } from './graph-layout-routing.ts';

/** The modes a click finds on screen. */
type ActiveModes = {
  readonly isTaskMode: boolean;
  readonly isModuleMode: boolean;
};

const PACKAGES: ActiveModes = { isTaskMode: false, isModuleMode: false };

const TASKS: ActiveModes = { isTaskMode: true, isModuleMode: false };

const MODULES: ActiveModes = { isTaskMode: false, isModuleMode: true };

describe('FEATURE: layoutRoutingOf', () => {
  let calls: string[];
  let guard: Mock<(step: () => unknown) => Promise<void>>;

  const recorded = (name: string): (() => void) => {
    const record = (): void => {
      calls.push(name);
    };

    return record;
  };

  const recordedAsync = (name: string): (() => Promise<void>) => {
    const record = async (): Promise<void> => {
      calls.push(name);

      return Promise.resolve();
    };

    return record;
  };

  const routingIn = (active: ActiveModes): LayoutRouting => {
    const packageLayouts = { relayout: recordedAsync('packages relayout'), tidy: recorded('packages tidy') };
    const taskLayout = { relayout: recordedAsync('tasks relayout') };
    const packages = { guard, layouts: packageLayouts };
    const tasks = { isActive: (): boolean => active.isTaskMode, layout: taskLayout };
    const modules = {
      isActive: (): boolean => active.isModuleMode,
      relayout: recorded('modules relayout'),
      tidy: recorded('modules tidy')
    };

    return layoutRoutingOf({ packages, tasks, modules });
  };

  beforeEach(() => {
    calls = [];
    guard = vi.fn(async (step: () => unknown): Promise<void> => {
      await step();
    });
  });

  describe('GIVEN package mode', () => {
    describe('WHEN the reader tidies', () => {
      beforeEach(() => {
        routingIn(PACKAGES).tidy();
      });

      it('THEN the package layouts tidy once', () => {
        expect(calls).toStrictEqual(['packages tidy']);
      });

      it('THEN the step is guarded', () => {
        expect(guard).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN the reader re-lays out', () => {
      beforeEach(() => {
        routingIn(PACKAGES).relayout();
      });

      it('THEN the package layouts re-lay out once', () => {
        expect(calls).toStrictEqual(['packages relayout']);
      });

      it('THEN the step is guarded', () => {
        expect(guard).toHaveBeenCalledOnce();
      });
    });
  });

  describe('GIVEN task mode', () => {
    it('WHEN a Tidy lines click reaches it THEN nothing is tidied', () => {
      routingIn(TASKS).tidy();

      expect(calls).toStrictEqual([]);
    });

    it('WHEN the reader re-lays out THEN only the task layout does', () => {
      routingIn(TASKS).relayout();

      expect(calls).toStrictEqual(['tasks relayout']);
    });
  });

  describe('GIVEN modules mode', () => {
    it('WHEN the reader tidies THEN only the module graph is tidied', () => {
      routingIn(MODULES).tidy();

      expect(calls).toStrictEqual(['modules tidy']);
    });

    it('WHEN the reader re-lays out THEN only the module graph is', () => {
      routingIn(MODULES).relayout();

      expect(calls).toStrictEqual(['modules relayout']);
    });
  });
});
