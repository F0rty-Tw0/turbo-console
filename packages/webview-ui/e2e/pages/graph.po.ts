import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';

import {
  FALLBACK_NOTICE_TEXT,
  GRAPH_LABEL,
  LAYOUT_FAILED_TEXT,
  LOADING_TEXT,
  RETRY_LABEL
} from '../../src/graph/common/graph.const.ts';
import { BROKEN_MEASURE, MEASURE_FIXED } from '../common/broken-measure.const.ts';
import type { GraphOpenOptions } from '../common/graph-open.type.ts';
import { NEXT_FRAME, PROBE_WANTED, TOOLBAR_LABELS, WORKER_STUBS } from '../common/graph.const.ts';
import { HOST_API_STUB } from '../common/shell.const.ts';
import { graphDistMock } from '../test/mocks/graph-dist.mock.ts';
import { FLAT_SAVED_STUB } from '../test/stubs/graph-saved.stub.ts';
import { layoutTimeoutScript } from '../test/utils/graph-layout-timeout.spec.util.ts';
import { savedStateScript } from '../test/utils/graph-saved-state.spec.util.ts';
import { pollutedBuiltins, trustedTypesEscapes } from '../test/utils/graph-trusted-types.spec.util.ts';
import { PageDiagnostics } from './page-diagnostics.po.ts';
import { ShellNavigation } from './shell-navigation.po.ts';

/** Where the page's own buttons live, so a location crumb with a toolbar button's name never matches. */
const BUTTON_HOSTS = 'header.graph-toolbar, .details-bar, .graph-notice, .graph-message';

/** The graph page's DOM: toolbar, status line, notice and container, and the keys and themes that act on them. */
export class GraphPage {
  public readonly container: Locator;
  public readonly loading: Locator;
  public readonly notice: Locator;
  public readonly status: Locator;

  private readonly diagnostics: PageDiagnostics;
  private readonly page: Page;

  public constructor(page: Page) {
    this.page = page;
    this.diagnostics = new PageDiagnostics(page);
    this.container = page.getByRole('application', { name: GRAPH_LABEL });
    this.loading = page.getByText(LOADING_TEXT, { exact: true });
    this.notice = page.getByText(/^Simplified layout: /);
    this.status = page.getByRole('status').and(page.locator('.graph-status'));
  }

  /** Opens the real graph page under the graph CSP; every option is applied before the page loads. */
  public async open(options: GraphOpenOptions = {}): Promise<void> {
    await this.diagnostics.attach();

    if (options.viewport !== undefined) await this.page.setViewportSize(options.viewport);

    if (options.probe !== false) await this.page.addInitScript({ content: PROBE_WANTED });

    if (options.host !== false) await this.page.addInitScript({ content: HOST_API_STUB });

    await this.page.addInitScript({ content: layoutTimeoutScript(options.layoutTimeoutMs) });

    const saved = options.savedState === undefined ? FLAT_SAVED_STUB : options.savedState;

    await this.page.addInitScript({ content: savedStateScript(saved) });

    if (options.isMeasureBroken === true) await this.page.addInitScript({ content: BROKEN_MEASURE });

    await this.page.addInitScript({ content: WORKER_STUBS[options.workers ?? 'real'] });
    await new ShellNavigation(this.page).open(graphDistMock(options), options.waitUntil);
    await this.container.waitFor();
  }

  public async pressButton(label: string): Promise<void> {
    await this.buttonOf(label).click();
  }

  public async pressKey(key: string): Promise<void> {
    await this.page.keyboard.press(key);
  }

  /** Holds `key` down until it repeats once, then lets it go: two `keydown` events, the second with `repeat` set. */
  public async holdKey(key: string): Promise<void> {
    await this.page.keyboard.down(key);
    await this.page.keyboard.down(key);
    await this.page.keyboard.up(key);
  }

  /** Canvas text measurement broken by `isMeasureBroken` works again. */
  public async fixMeasure(): Promise<void> {
    await this.page.evaluate(MEASURE_FIXED);
  }

  /** Two frames, so a message posted to the page has been handled. */
  public async waitFrames(): Promise<void> {
    await this.page.evaluate(NEXT_FRAME);
  }

  public async pressOnButton(label: string, key: string): Promise<void> {
    await this.focusButton(label);
    await this.page.keyboard.press(key);
  }

  public async focusButton(label: string): Promise<void> {
    await this.buttonOf(label).focus();
  }

  public async focusContainer(): Promise<void> {
    await this.container.focus();
  }

  public async expectText(text: string): Promise<void> {
    await expect(this.page.getByText(text, { exact: true })).toBeVisible();
  }

  /** Loading is hidden at once, with no wait for it to go. */
  public async expectNotLoadingNow(): Promise<void> {
    const isLoading = await this.loading.isVisible();

    expect(isLoading).toBe(false);
  }

  public async expectNotLoading(): Promise<void> {
    await expect(this.loading).toBeHidden();
  }

  /** Under the graph CSP, a second `tc-elk` policy, a `default` policy and a worker from a raw blob URL string all throw. */
  public async expectTrustedTypesLocked(): Promise<void> {
    const outcomes = await this.page.evaluate(trustedTypesEscapes);

    expect(outcomes).toEqual(['TypeError', 'TypeError', 'TypeError']);
  }

  /** No draw wrote `x` or `y` onto `Object`, its prototype, or the prototype's methods. */
  public async expectBuiltinsUntouched(): Promise<void> {
    const polluted = await this.page.evaluate(pollutedBuiltins);

    expect(polluted).toEqual([]);
  }

  public async expectNotFailedNow(): Promise<void> {
    const isFailed = await this.page.getByText(LAYOUT_FAILED_TEXT).isVisible();

    expect(isFailed).toBe(false);
  }

  /** The page says the graph could not be drawn, and why. */
  public async expectLayoutFailed(): Promise<void> {
    await expect(this.page.getByText(LAYOUT_FAILED_TEXT)).toBeVisible();
  }

  public async expectStatus(text: string): Promise<void> {
    await expect(this.status).toHaveText(text);
  }

  public async expectDisabled(label: string): Promise<void> {
    await expect(this.buttonOf(label)).toBeDisabled();
  }

  public async expectEnabled(label: string): Promise<void> {
    await expect(this.buttonOf(label)).toBeEnabled();
  }

  public async expectButtonFocused(label: string): Promise<void> {
    await expect(this.buttonOf(label)).toBeFocused();
  }

  public async expectContainerFocused(): Promise<void> {
    await expect(this.container).toBeFocused();
  }

  /** No host state yet: toolbar and the empty container shown, every toolbar button disabled. */
  public async expectPreState(): Promise<void> {
    await expect(this.container).toBeVisible();

    for (const label of TOOLBAR_LABELS) await this.expectDisabledButtonShown(label);
  }

  /** The simplified-layout notice reads `text`, the worker-failure copy unless given, with Retry beside it. */
  public async expectFallbackNotice(text = FALLBACK_NOTICE_TEXT, timeout = 5000): Promise<void> {
    await expect(this.notice.filter({ hasText: text })).toBeVisible({ timeout });
    await expect(this.buttonOf(RETRY_LABEL)).toBeVisible();
  }

  /** No simplified-layout notice, whatever its cause. */
  public async expectNoNotice(): Promise<void> {
    await expect(this.notice).toBeHidden();
  }

  public async expectNoViolations(): Promise<void> {
    await this.diagnostics.expectNoViolations();
  }

  public async expectViolation(): Promise<void> {
    await this.diagnostics.expectViolation();
  }

  public async expectInlineScriptBlocked(): Promise<void> {
    await this.diagnostics.expectInlineScriptBlocked();
  }

  public async expectStringSinkRefused(): Promise<void> {
    await this.diagnostics.expectStringSinkRefused();
  }

  public expectNoErrors(): void {
    this.diagnostics.expectNoErrors();
  }

  private async expectDisabledButtonShown(label: string): Promise<void> {
    await expect(this.buttonOf(label)).toBeVisible();
    await this.expectDisabled(label);
  }

  private buttonOf(label: string): Locator {
    return this.page.locator(BUTTON_HOSTS).getByRole('button', { name: label, exact: true });
  }
}
