import { test as graphTest } from './graph.fixture.ts';
import { GraphModulesShots } from './pages/graph-modules-shots.po.ts';
import { GraphShots } from './pages/graph-shots.po.ts';
import { GraphSvgPage } from './pages/graph-svg.po.ts';

type GraphSvgFixtures = {
  readonly graphModulesShots: GraphModulesShots;
  readonly graphShots: GraphShots;
  readonly graphSvg: GraphSvgPage;
};

/** The graph fixtures plus the settled pages of the theme shots and the SVG export. */
export const test = graphTest.extend<GraphSvgFixtures>({
  graphModulesShots: async ({ page }, use): Promise<void> => {
    await use(new GraphModulesShots(page));
  },
  graphShots: async ({ page }, use): Promise<void> => {
    await use(new GraphShots(page));
  },
  graphSvg: async ({ page }, use): Promise<void> => {
    await use(new GraphSvgPage(page));
  }
});
