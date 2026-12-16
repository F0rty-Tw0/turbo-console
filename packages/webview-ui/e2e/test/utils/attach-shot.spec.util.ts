import type { Locator, Page } from '@playwright/test';
import { test } from '@playwright/test';

/** Attaches a picture of the page or of one element to the test's report, as `name`. */
export const attachShot = async (target: Locator | Page, name: string): Promise<void> => {
  const path = test.info().outputPath(name);

  await target.screenshot({ path });
  await test.info().attach(name, { path, contentType: 'image/png' });
};
