import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';

import { GraphProbePage } from './graph-probe.po.ts';
import type { Position, Positions } from '../../src/bridge/common/graph-state.type.ts';
import type { ProbeNode } from '../../src/graph/common/graph-probe.type.ts';
import { NEXT_FRAME } from '../common/graph.const.ts';
import { overlaps } from '../test/utils/element-rect.spec.util.ts';
import { nodeBoxOf } from '../test/utils/graph-geometry.spec.util.ts';
import { positionsPosted, readPosted } from '../test/utils/graph-posted.spec.util.ts';

const centreEntryOf = (node: ProbeNode): [string, Position] => {
  const centre: Position = { x: node.x, y: node.y };

  return [node.id, centre];
};

/** What a Tidy lines press in modules mode moves and what it leaves: the cards, the package cards and the posted layouts. */
export class GraphModulesTidy {
  private readonly page: Page;
  private readonly probe: GraphProbePage;
  private cards: Positions;
  private packages: Positions;
  private postedCount: number;

  public constructor(page: Page) {
    this.page = page;
    this.probe = new GraphProbePage(page);
    this.cards = {};
    this.packages = {};
    this.postedCount = 0;
  }

  /** Remembers where every package card stands, for `expectPackagesStand`; call it in package mode. */
  public async rememberPackages(): Promise<void> {
    const nodes = await this.probe.nodes();

    this.packages = Object.fromEntries(nodes.map(centreEntryOf));
  }

  /** Remembers where the module cards `ids` stand and how many `positions` were posted; open folders are no cards. */
  public async rememberCards(ids: string[]): Promise<void> {
    const posted = await readPosted(this.page);

    this.cards = await this.centresOf(ids);
    this.postedCount = positionsPosted(posted).length;
  }

  /** At least one remembered card stands elsewhere now. */
  public async expectCardMoved(): Promise<void> {
    await expect.poll(async (): Promise<number> => this.movedCount()).toBeGreaterThan(0);
  }

  /** No two remembered cards share any area as drawn; a failure lists the pairs. */
  public async expectCardsApart(): Promise<void> {
    await expect.poll(async (): Promise<string[]> => this.overlappingPairs()).toEqual([]);
  }

  /** The page posted no `positions` since `rememberCards`. */
  public async expectNoPositionsPosted(): Promise<void> {
    await this.page.evaluate(NEXT_FRAME);

    const posted = await readPosted(this.page);

    expect(positionsPosted(posted)).toHaveLength(this.postedCount);
  }

  /** Exactly the remembered package cards are drawn, each where it stood. */
  public async expectPackagesStand(): Promise<void> {
    await this.probe.expectNodesAt(this.packages);
  }

  private async cardNodes(ids: string[]): Promise<ProbeNode[]> {
    const nodes = await this.probe.nodes();

    return nodes.filter((node): boolean => ids.includes(node.id));
  }

  private async centresOf(ids: string[]): Promise<Positions> {
    const nodes = await this.cardNodes(ids);

    return Object.fromEntries(nodes.map(centreEntryOf));
  }

  private async movedCount(): Promise<number> {
    const ids = Object.keys(this.cards);
    const now = await this.centresOf(ids);
    const hasMoved = (id: string): boolean => now[id]?.x !== this.cards[id]?.x || now[id]?.y !== this.cards[id]?.y;

    return ids.filter(hasMoved).length;
  }

  private async overlappingPairs(): Promise<string[]> {
    const nodes = await this.cardNodes(Object.keys(this.cards));
    const zoom = await this.probe.zoom();
    const pairsOf = (node: ProbeNode, index: number): string[] => {
      const box = nodeBoxOf(node, zoom);
      const later = nodes.slice(index + 1);
      const hit = later.filter((other): boolean => overlaps(box, nodeBoxOf(other, zoom)));

      return hit.map((other): string => `${node.id} on ${other.id}`);
    };

    return nodes.flatMap(pairsOf);
  }
}
