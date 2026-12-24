import { describe, expect, it } from 'vitest';

import { allDeclarationsOf, css } from './test/utils/graph-css-rules.spec.util.ts';

describe('FEATURE: graph.css modules mode', () => {
  describe.each([
    '#graph-controls',
    '#graph-details',
    '.widget-row',
    '.widget-toolbar-package',
    '.legend-button',
    '.graph-legend',
    '.graph-location'
  ])('GIVEN the modules mode rule for %s', (part) => {
    it('WHEN it is read THEN it hides the part', () => {
      expect(allDeclarationsOf(css, `.modules-mode ${part}`)).toContain('display: none');
    });
  });

  describe('GIVEN the circular imports line of the modules bar', () => {
    it('WHEN its rule is read THEN it has no margin and the counts line colour', () => {
      const declarations = allDeclarationsOf(css, '.modules-bar-circular');

      expect(declarations).toContain('margin: 0');
      expect(declarations).toContain('color: var(--vscode-descriptionForeground)');
    });

    it('WHEN it counts a loop THEN a key in the warning colour stands before the text', () => {
      expect(allDeclarationsOf(css, '.modules-bar-circular.has-circular::before')).toContain('var(--vscode-editorWarning-foreground)');
    });
  });

  describe('GIVEN the Panels group rule', () => {
    it('WHEN it is read THEN modules mode does not hide it', () => {
      expect(allDeclarationsOf(css, ".modules-mode .toolbar-group[aria-label='Panels']")).not.toContain('display: none');
    });
  });

  describe.each([
    '.graph-page.modules-mode .graph-body:has(> #graph-module-controls:not([hidden])) > .graph-sash-controls',
    '.graph-page.modules-mode .graph-body:has(> #graph-module-details:not([hidden])) > .graph-sash-details'
  ])('GIVEN the sash rule %s', (selector) => {
    it('WHEN it is read THEN it shows the sash', () => {
      expect(allDeclarationsOf(css, selector)).toContain('display: block');
    });
  });
});
