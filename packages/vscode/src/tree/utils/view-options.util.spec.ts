import { describe, expect, it } from 'vitest';

import type { ViewOption, ViewState } from '../common/view-options.type.ts';
import { viewOptionsOf } from './view-options.util.ts';

const ALL_OFF: ViewState = {
  mode: 'folders',
  hasScripts: true,
  scriptsShown: false,
  scopeShown: false,
  predictionShown: false,
  affectedShown: false
};

const ALL_ON: ViewState = {
  mode: 'list',
  hasScripts: true,
  scriptsShown: true,
  scopeShown: true,
  predictionShown: true,
  affectedShown: true
};

const labelsOf = (options: ViewOption[]): string[] => options.map((option) => option.label);

describe('FEATURE: view options', () => {
  describe('GIVEN folders mode with every toggle off', () => {
    it('WHEN the options are read THEN each names what it turns on', () => {
      const { view, overlays } = viewOptionsOf(ALL_OFF);

      expect(labelsOf(view)).toStrictEqual(['Show as List', 'Show Scripts', 'Show Package Scopes']);
      expect(labelsOf(overlays)).toStrictEqual(['Show Cache Prediction', 'Show Affected']);
    });
  });

  describe('GIVEN list mode with every toggle on', () => {
    it('WHEN the options are read THEN each names what it turns off', () => {
      const { view, overlays } = viewOptionsOf(ALL_ON);

      expect(labelsOf(view)).toStrictEqual(['Show as Folders', 'Hide Scripts', 'Hide Package Scopes']);
      expect(labelsOf(overlays)).toStrictEqual(['Hide Cache Prediction', 'Hide Affected']);
    });
  });

  describe.each<keyof ViewState>(['scriptsShown', 'scopeShown', 'predictionShown', 'affectedShown'])('GIVEN only %s is on', (key) => {
    it('WHEN the options are read THEN exactly one of them is marked on', () => {
      const { view, overlays } = viewOptionsOf({ ...ALL_OFF, [key]: true });
      const options = [...view, ...overlays];
      const on = options.filter((option) => option.isOn);

      expect(on).toHaveLength(1);
    });
  });

  describe.each([[false], [true]])('GIVEN no root has scripts and scripts shown is %s', (scriptsShown) => {
    it('WHEN the options are read THEN there is no Scripts option', () => {
      const { view } = viewOptionsOf({ ...ALL_OFF, hasScripts: false, scriptsShown });

      expect(labelsOf(view)).toStrictEqual(['Show as List', 'Show Package Scopes']);
    });
  });
});
