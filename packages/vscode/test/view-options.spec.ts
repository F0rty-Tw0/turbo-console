import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';
import { array, object, string } from 'zod/mini';

import {
  AFFECTED_OPTIONS,
  FOLDERS_OPTION,
  LIST_OPTION,
  PREDICTION_OPTIONS,
  SCOPE_OPTIONS,
  SCRIPTS_OPTIONS
} from '../src/tree/common/view-options.const.ts';

const commandSchema = object({ command: string(), title: string() });

const manifestSchema = object({ contributes: object({ commands: array(commandSchema) }) });

const MANIFEST_TEXT = readFileSync(join(import.meta.dirname, '..', 'package.json'), 'utf8');

const { commands: COMMANDS } = manifestSchema.parse(JSON.parse(MANIFEST_TEXT)).contributes;

const TOGGLES = [SCRIPTS_OPTIONS, SCOPE_OPTIONS, PREDICTION_OPTIONS, AFFECTED_OPTIONS];

const TOGGLE_OPTIONS = TOGGLES.flatMap(({ show, hide }) => [show, hide]);

const OPTIONS = [FOLDERS_OPTION, LIST_OPTION, ...TOGGLE_OPTIONS];

describe('FEATURE: View Options against the manifest', () => {
  describe.each(OPTIONS)('GIVEN the option $label', ({ label, command }) => {
    it('WHEN its command is looked up THEN the palette names it the same', () => {
      const contributed = COMMANDS.find((entry) => entry.command === command);

      expect(contributed?.title).toBe(label);
    });
  });
});
