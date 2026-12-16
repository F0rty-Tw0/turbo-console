import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { layoutScreenOf, showFailure, showStateMessage } from './graph-page-states.ts';
import { FALLBACK_NOTICE_TEXT, OVERSIZE_NOTICE_TEXT } from '../common/graph.const.ts';
import type { PageElements } from '../common/page-elements.type.ts';
import { fakeDocumentMock } from '../test/mocks/fake-document.mock.ts';
import { pageMock } from '../test/mocks/page.mock.ts';

const LOADING_STATE = { kind: 'loading' } as const;

describe('FEATURE: layoutScreenOf', () => {
  let page: PageElements;

  beforeEach(() => {
    vi.stubGlobal('document', fakeDocumentMock());
    page = pageMock();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('GIVEN the Legend popover is open', () => {
    beforeEach(() => {
      page.legendPanel.showPopover();
    });

    it.each([
      ['a loading state', (): void => showStateMessage(page, LOADING_STATE)],
      ['the layout loading', (): void => layoutScreenOf(page).showLoading()],
      ['a page failure', (): void => showFailure(page, new Error('boom'))]
    ])('WHEN %s shows THEN the popover is closed', (_label, show) => {
      show();

      expect(page.legendPanel.matches(':popover-open')).toBe(false);
    });
  });

  describe('GIVEN the pre-state', () => {
    it('WHEN the graph shows THEN the Legend button is enabled', () => {
      layoutScreenOf(page).showGraph(null);

      expect(page.legend.disabled).toBe(false);
    });

    it('WHEN built THEN the location bar sits right before the body and is hidden', () => {
      const children = Array.from(page.root.children);
      const bodyIndex = children.indexOf(page.body);

      expect(children[bodyIndex - 1]).toBe(page.location.nav);
      expect(page.location.nav.hidden).toBe(true);
    });

    it('WHEN the graph shows THEN the location bar shows with the body', () => {
      layoutScreenOf(page).showGraph(null);

      expect([page.location.nav.hidden, page.body.hidden]).toStrictEqual([false, false]);
    });
  });

  describe('GIVEN the graph shown', () => {
    beforeEach(() => {
      layoutScreenOf(page).showGraph(null);
    });

    it.each([
      ['a loading state', (): void => showStateMessage(page, LOADING_STATE)],
      ['a page failure', (): void => showFailure(page, new Error('boom'))]
    ])('WHEN %s shows THEN the location bar hides with the body', (_label, show) => {
      show();

      expect([page.location.nav.hidden, page.body.hidden]).toStrictEqual([true, true]);
    });
  });

  describe.each([
    ['failure', FALLBACK_NOTICE_TEXT],
    ['oversize', OVERSIZE_NOTICE_TEXT],
    ['timeout', 'Simplified layout: the full layout took too long']
  ] as const)('GIVEN a fallback layout of cause %j', (fallbackCause, text) => {
    it(`WHEN the graph shows THEN the notice reads ${JSON.stringify(text)} with Retry`, () => {
      layoutScreenOf(page).showGraph(fallbackCause);

      expect([page.notice.hidden, page.noticeText.textContent, page.retry.hidden]).toStrictEqual([false, text, false]);
    });
  });

  describe('GIVEN an ELK layout', () => {
    it('WHEN the graph shows THEN the notice and Retry are hidden', () => {
      layoutScreenOf(page).showGraph(null);

      expect([page.notice.hidden, page.retry.hidden]).toStrictEqual([true, true]);
    });
  });

  describe('GIVEN the loading screen hid a body that held focus', () => {
    beforeEach(() => {
      const screen = layoutScreenOf(page);

      page.container.focus();
      screen.showLoading();
      document.body.focus();
    });

    it('WHEN the graph shows THEN the container has focus', () => {
      layoutScreenOf(page).showGraph(null);

      expect(document.activeElement).toBe(page.container);
    });

    it('WHEN focus moved to the Controls button before the graph shows THEN it stays there', () => {
      page.controls.focus();
      layoutScreenOf(page).showGraph(null);

      expect(document.activeElement).toBe(page.controls);
    });

    it('WHEN a page failure shows over it before the graph shows THEN the container has focus', () => {
      showFailure(page, new Error('boom'));
      layoutScreenOf(page).showGraph(null);

      expect(document.activeElement).toBe(page.container);
    });

    it('WHEN the graph shows, focus leaves for the body and loading hides it again THEN the next graph leaves focus on the body', () => {
      const screen = layoutScreenOf(page);

      screen.showGraph(null);
      document.body.focus();
      screen.showLoading();
      screen.showGraph(null);

      expect(document.activeElement).toBe(document.body);
    });
  });

  describe('GIVEN the loading screen hid a body that held focus while the page had none, as when the editor saves', () => {
    it('WHEN the graph shows THEN focus stays on the body', () => {
      vi.spyOn(document, 'hasFocus').mockReturnValue(false);
      page.container.focus();
      layoutScreenOf(page).showLoading();
      document.body.focus();
      layoutScreenOf(page).showGraph(null);

      expect(document.activeElement).toBe(document.body);
    });

    it('WHEN the page gains focus and a page failure shows over the hidden body THEN the graph still leaves focus on the body', () => {
      const hasFocus = vi.spyOn(document, 'hasFocus').mockReturnValue(false);

      page.container.focus();
      layoutScreenOf(page).showLoading();
      hasFocus.mockReturnValue(true);
      showFailure(page, new Error('boom'));
      document.body.focus();
      layoutScreenOf(page).showGraph(null);

      expect(document.activeElement).toBe(document.body);
    });
  });

  describe('GIVEN the loading screen hid a body that held focus and the page lost focus before the graph shows', () => {
    it('WHEN the graph shows THEN focus stays on the body', () => {
      const hasFocus = vi.spyOn(document, 'hasFocus').mockReturnValue(true);

      page.container.focus();
      layoutScreenOf(page).showLoading();
      document.body.focus();
      hasFocus.mockReturnValue(false);
      layoutScreenOf(page).showGraph(null);

      expect(document.activeElement).toBe(document.body);
    });
  });

  describe('GIVEN the loading screen hid a body that held no focus', () => {
    it('WHEN the graph shows THEN focus stays on the body', () => {
      page.details.focus();
      layoutScreenOf(page).showLoading();
      document.body.focus();
      layoutScreenOf(page).showGraph(null);

      expect(document.activeElement).toBe(document.body);
    });
  });
});
