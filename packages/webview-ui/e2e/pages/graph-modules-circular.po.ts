import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';

import type { ProbeEdge, ProbeNode } from '../../src/graph/common/graph-probe.type.ts';
import { MODULES_BAR } from '../common/graph-modules.const.ts';
import { GraphProbePage } from './graph-probe.po.ts';

const idOf = (node: ProbeNode): string => node.id;

const linkNameOf = (edge: ProbeEdge): string => `${edge.source}→${edge.target}`;

/** What the user sees of a package's circular imports: the drawn cards and links by colour, and the bar's text. */
export class GraphModulesCircular {
  private readonly probe: GraphProbePage;
  private readonly text: Locator;

  public constructor(page: Page) {
    this.probe = new GraphProbePage(page);
    this.text = page.locator(`${MODULES_BAR} .modules-bar-circular`);
  }

  public async expectCircularText(text: string): Promise<void> {
    await expect(this.text).toHaveText(text);
    await expect(this.text).toBeVisible();
  }

  /** The drawn cards framed in `colour`, an `rgb(...)` as Cytoscape resolves it, are exactly `ids`, in any order. */
  public async expectCardsIn(colour: string, ids: string[]): Promise<void> {
    const cardsIn = async (): Promise<string[]> => {
      const nodes = await this.probe.nodes();
      const framed = nodes.filter((node): boolean => node.frame === colour);

      return framed.map(idOf).toSorted();
    };

    await expect.poll(cardsIn).toEqual(ids.toSorted());
  }

  /** The drawn links in `colour`, each `<source>→<target>`, are exactly `links`, in any order. */
  public async expectLinksIn(colour: string, links: string[]): Promise<void> {
    const linksIn = async (): Promise<string[]> => {
      const edges = await this.probe.edges();
      const coloured = edges.filter((edge): boolean => edge.lineColor === colour);

      return coloured.map(linkNameOf).toSorted();
    };

    await expect.poll(linksIn).toEqual(links.toSorted());
  }
}
