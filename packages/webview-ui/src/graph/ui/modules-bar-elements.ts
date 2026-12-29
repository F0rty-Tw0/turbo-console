import { textElement } from '../../shared/ui/text-element.ts';
import {
  MODULES_BACK_LABEL,
  MODULES_BAR_ID,
  MODULES_REFRESH_LABEL,
  MODULES_RETRY_LABEL,
  MODULE_SLOW_TEXT
} from '../common/graph-module.const.ts';
import type { ModulesBarElements } from '../common/modules-bar.type.ts';
import { textButton } from './icon-button.ts';

/** The hidden banner: its status text, then Retry, hidden too until a scan fails. */
const bannerBlock = (bannerText: HTMLElement, retry: HTMLButtonElement): HTMLElement => {
  const banner = textElement('div', 'graph-notice modules-bar-banner', '');

  bannerText.setAttribute('role', 'status');
  retry.hidden = true;
  banner.hidden = true;
  banner.append(bannerText, retry);

  return banner;
};

/**
 * The modules bar: Back, the title, Refresh, the counts line and the circular imports line, then the banner and the slow notice; the View boxes
 * sit in the module Controls panel. The texts are empty until the screen writes them; DOM order is the Tab order.
 */
export const buildModulesBar = (): ModulesBarElements => {
  const bar = textElement('div', 'graph-modules-bar', '');
  const back = textButton(MODULES_BACK_LABEL);
  const title = textElement('h2', 'modules-bar-title', '');
  const refresh = textButton(MODULES_REFRESH_LABEL);
  const status = textElement('p', 'modules-bar-status', '');
  const circular = textElement('p', 'modules-bar-circular', '');
  const bannerText = textElement('p', 'modules-bar-banner-text', '');
  const retry = textButton(MODULES_RETRY_LABEL);
  const banner = bannerBlock(bannerText, retry);
  const slow = textElement('p', 'modules-bar-slow', MODULE_SLOW_TEXT);

  bar.id = MODULES_BAR_ID;
  circular.hidden = true;
  slow.hidden = true;
  bar.append(back, title, refresh, status, circular, banner, slow);

  const elements: ModulesBarElements = { bar, back, title, refresh, status, circular, banner, bannerText, retry, slow };

  return elements;
};
