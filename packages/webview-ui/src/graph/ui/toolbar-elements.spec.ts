import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { buildToolbar } from './toolbar-elements.ts';
import {
  MODE_LABEL,
  PACKAGES_MODE_LABEL,
  PACKAGES_MODE_TITLE,
  TASKS_MODE_LABEL,
  TASKS_MODE_TITLE
} from '../common/graph-task.const.ts';
import type { ToolbarElements } from '../common/graph-toolbar.type.ts';
import {
  CONTROLS_TITLE,
  DETAILS_TITLE,
  EXPORT_LABEL,
  EXPORT_TITLE,
  FIT_LABEL,
  FIT_TITLE,
  RELAYOUT_LABEL,
  RELAYOUT_TITLE,
  TIDY_LABEL,
  TIDY_TITLE,
  VIEW_LABEL
} from '../common/graph.const.ts';
import { LEGEND_TITLE } from '../common/legend.const.ts';
import { fakeDocumentMock } from '../test/mocks/fake-document.mock.ts';

describe('FEATURE: buildToolbar', () => {
  let elements: ToolbarElements;

  beforeEach(() => {
    vi.stubGlobal('document', fakeDocumentMock());
    elements = buildToolbar();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('GIVEN the toolbar in its pre-state', () => {
    it('WHEN its first part is read THEN it is the Mode group', () => {
      const first = elements.toolbar.children[0];

      expect(first?.getAttribute('aria-label')).toBe(MODE_LABEL);
    });

    it('WHEN the Mode group is read THEN it holds Packages, then Tasks', () => {
      const first = elements.toolbar.children[0];

      expect([first?.children[0], first?.children[1]]).toStrictEqual([elements.packagesMode, elements.taskMode]);
    });

    it('WHEN the toolbar is built THEN modeGroup is its first child and modeEnd its second', () => {
      const firstTwo = [elements.toolbar.children[0], elements.toolbar.children[1]];

      expect(firstTwo).toStrictEqual([elements.modeGroup, elements.modeEnd]);
    });

    describe('WHEN a mode button is read THEN it is disabled, named and pressed or not', () => {
      const rows = [
        ['packagesMode', PACKAGES_MODE_LABEL, 'true'],
        ['taskMode', TASKS_MODE_LABEL, 'false']
      ] as const;

      it.each(rows)('THEN %s is disabled, named %s and has aria-pressed %s', (key, label, pressed) => {
        const button = elements[key];

        expect([button.disabled, button.children[1]?.textContent, button.getAttribute('aria-pressed')]).toStrictEqual([
          true,
          label,
          pressed
        ]);
      });
    });

    it('WHEN each button is read THEN it has its spec title', () => {
      const { packagesMode, taskMode, controls, details, fit, relayout, tidy, exportImage, legend } = elements;
      const buttons = [packagesMode, taskMode, controls, details, fit, relayout, tidy, exportImage, legend];
      const titles = buttons.map((button): string => button.title);

      expect(titles).toStrictEqual([
        PACKAGES_MODE_TITLE,
        TASKS_MODE_TITLE,
        CONTROLS_TITLE,
        DETAILS_TITLE,
        FIT_TITLE,
        RELAYOUT_TITLE,
        TIDY_TITLE,
        EXPORT_TITLE,
        LEGEND_TITLE
      ]);
    });

    describe('WHEN a View action is read THEN it is a disabled icon-only button', () => {
      const rows = [
        ['fit', FIT_LABEL, FIT_TITLE],
        ['relayout', RELAYOUT_LABEL, RELAYOUT_TITLE],
        ['tidy', TIDY_LABEL, TIDY_TITLE],
        ['exportImage', EXPORT_LABEL, EXPORT_TITLE]
      ] as const;

      it.each(rows)('THEN %s is an icon-button with one child, its aria-label, its title and disabled', (key, label, title) => {
        const button = elements[key];

        expect([
          button.classList.contains('icon-button'),
          button.children.length,
          button.getAttribute('aria-label'),
          button.title,
          button.disabled
        ]).toStrictEqual([true, 1, label, title, true]);
      });
    });

    it('WHEN the Tidy lines button is read THEN it carries the tidy-button class CSS hides outside package mode', () => {
      const isTidy = elements.tidy.classList.contains('tidy-button');

      expect(isTidy).toBe(true);
    });

    it('WHEN the View group is read THEN Tidy lines sits right after Re-layout', () => {
      const groups = Array.from(elements.toolbar.children);
      const view = groups.find((group): boolean => group.getAttribute('aria-label') === VIEW_LABEL);
      const children = Array.from(view?.children ?? []);
      const relayoutAt = children.indexOf(elements.relayout);

      expect(children[relayoutAt + 1]).toBe(elements.tidy);
    });

    it('WHEN its second part is read THEN it is a separator', () => {
      const second = elements.toolbar.children[1];

      expect(second?.className).toBe('toolbar-separator');
      expect(second?.getAttribute('aria-hidden')).toBe('true');
    });

    it('WHEN its own children are read THEN none is a button, so Clear selection is not in it', () => {
      const children = Array.from(elements.toolbar.children);
      const tags = children.map((child): string => child.tagName);

      expect(tags).not.toContain('BUTTON');
    });

    it('WHEN its own children are read THEN exactly two are separators', () => {
      const children = Array.from(elements.toolbar.children);
      const separators = children.filter((child): boolean => child.className === 'toolbar-separator');

      expect(separators).toHaveLength(2);
    });

    it('WHEN the status line is read THEN it is second to last and visually hidden', () => {
      const secondToLast = elements.toolbar.children[elements.toolbar.children.length - 2];

      expect(secondToLast).toBe(elements.status);
      expect(elements.status.className).toBe('graph-status visually-hidden');
    });

    it('WHEN its last part is read THEN it is the Legend popover', () => {
      const last = elements.toolbar.children[elements.toolbar.children.length - 1];

      expect(last).toBe(elements.legendPanel);
    });

    it('WHEN the View group is read THEN Legend is its last button', () => {
      const groups = Array.from(elements.toolbar.children);
      const view = groups.find((group): boolean => group.getAttribute('aria-label') === VIEW_LABEL);
      const lastButton = view?.children[view.children.length - 1];

      expect(lastButton).toBe(elements.legend);
    });
  });

  describe('GIVEN the built toolbar', () => {
    it('WHEN the root Show modules group is read THEN it is hidden, third in the toolbar, and holds one Show modules button', () => {
      const group = elements.toolbar.children[2];

      expect([
        elements.rootModulesGroup.hidden,
        group,
        elements.rootModulesGroup.children.length,
        elements.rootModules.title
      ]).toStrictEqual([true, elements.rootModulesGroup, 1, 'Show modules']);
    });
  });
});
