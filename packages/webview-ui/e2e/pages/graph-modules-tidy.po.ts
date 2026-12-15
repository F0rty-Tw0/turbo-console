import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';

import { GraphModulesPage } from './graph-modules.po.ts';
import { GraphProbePage } from './graph-probe.po.ts';
import type { Position, Positions } from '../../src/bridge/common/graph-state.type.ts';
import { NEXT_FRAME } from '../common/graph.const.ts';
import type { Camera } from '../common/graph.type.ts';
import { moduleOverlapsOf } from '../test/utils/graph-module-overlaps.spec.util.ts';
import { centresOf } from '../test/utils/graph-positions.spec.util.ts';
import { positionsPosted, readPosted } from '../test/utils/graph-posted.spec.util.ts';

const NO_PAN: Position = { x: 0, y: 0 };

/** No camera is drawn at zoom 0, so `expectCameraStays` fails until `rememberCards` ran. */
const NO_CAMERA: Camera = { zoom: 0, pan: NO_PAN };

/** What a Tidy lines press in modules mode moves and what it leaves: the cards, the camera, the package cards and the posted layouts. */
export class GraphModulesTidy {
  private readonly page: Page;
  private readonly modules: GraphModulesPage;
  private readonly probe: GraphProbePage;
  private camera: Camera;
  private cards: Positions;
  private packages: Positions;
  private postedCount: number;

  public constructor(page: Page) {
    this.page = page;
    this.modules = new GraphModulesPage(page);
    this.probe = new GraphProbePage(page);
    this.camera = NO_CAMERA;
    this.cards = {};
    this.packages = {};
    this.postedCount = 0;
  }

  /** Remembers where every package card stands, for `expectPackagesStand`; call it in package mode. */
  public async rememberPackages(): Promise<void> {
    const nodes = await this.probe.nodes();

    this.packages = centresOf(nodes);
  }

  /** Remembers where the module cards `ids` stand, the camera and how many `positions` were posted; open folders are no cards. */
  public async rememberCards(ids: string[]): Promise<void> {
    const posted = await readPosted(this.page);

    this.cards = await this.cardCentres(ids);
    this.camera = await this.modules.camera();
    this.postedCount = positionsPosted(posted).length;
  }

  /** At least one remembered card stands elsewhere now. */
  public async expectCardMoved(): Promise<void> {
    await expect.poll(async (): Promise<number> => this.movedCount()).toBeGreaterThan(0);
  }

  /** No card or open folder's frame shares any area with another, but for a frame and what it holds; a failure lists the pairs. */
  public async expectCardsAndFramesApart(): Promise<void> {
    await expect.poll(async (): Promise<string[]> => this.overlappingPairs()).toEqual([]);
  }

  /** The zoom and pan are those of `rememberCards`. */
  public async expectCameraStays(): Promise<void> {
    await this.modules.expectCamera(this.camera);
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

  private async cardCentres(ids: string[]): Promise<Positions> {
    const nodes = await this.probe.nodes();
    const cards = nodes.filter((node): boolean => ids.includes(node.id));

    return centresOf(cards);
  }

  private async movedCount(): Promise<number> {
    const ids = Object.keys(this.cards);
    const now = await this.cardCentres(ids);
    const hasMoved = (id: string): boolean => now[id]?.x !== this.cards[id]?.x || now[id]?.y !== this.cards[id]?.y;

    return ids.filter(hasMoved).length;
  }

  private async overlappingPairs(): Promise<string[]> {
    const nodes = await this.probe.nodes();
    const zoom = await this.probe.zoom();
    const cardIds = Object.keys(this.cards);

    return moduleOverlapsOf(nodes, cardIds, zoom);
  }
}
