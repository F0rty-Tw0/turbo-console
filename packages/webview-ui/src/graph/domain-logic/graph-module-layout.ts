import type { ModulesFound } from '../../bridge/common/graph-modules.type.ts';
import type { Position, Positions } from '../../bridge/common/graph-state.type.ts';
import type { ModulesViewState } from '../../bridge/common/graph-view-state.type.ts';
import type { LayoutResult } from '../common/layout.type.ts';
import type { ModuleLayoutDeps, ModuleRedraw } from '../common/module-mode.type.ts';
import type { ModuleBox, ModuleFocus, ModuleMeasures, ModuleScene, ModuleSceneView } from '../common/module-scene.type.ts';
import { clearNestedLinesOf } from '../utils/clear-nested-lines.util.ts';
import { elkModuleGraphOf } from '../utils/elk-module-graph.util.ts';
import { folderGridOf } from '../utils/folder-grid.util.ts';
import { moduleSceneOf } from '../utils/module-scene.util.ts';
import { moduleTreeOf } from '../utils/module-tree.util.ts';

/** The scene's focus: `null` with no focus target, so the depth alone changes nothing drawn. */
const sceneFocusOf = (view: ModulesViewState): ModuleFocus | null => {
  if (view.focus === null) return null;

  const focus: ModuleFocus = { target: view.focus, depth: view.depth };

  return focus;
};

/** The runner key of a view: its package, expansion, shown kinds and focus, so a toggle or a refocus lays out afresh. */
const layoutKeyOf = (view: ModulesViewState): string => {
  const focus = sceneFocusOf(view);
  const drawn = { expanded: view.expanded, shown: view.shown, focus };

  return `modules:${view.packageName}:${JSON.stringify(drawn)}`;
};

const sceneViewOf = (view: ModulesViewState): ModuleSceneView => {
  const focus = sceneFocusOf(view);
  const sceneView: ModuleSceneView = { expanded: view.expanded ?? [], shown: view.shown, focus };

  return sceneView;
};

/** Each drawn box's title width by its id. */
const titleWidthsOf = (scene: ModuleScene, measures: ModuleMeasures): ReadonlyMap<string, number> => {
  const entryOf = (box: ModuleBox): [string, number] => [box.id, measures.titleWidthOf(box)];
  const entries = scene.boxes.map(entryOf);

  return new Map(entries);
};

/**
 * The modules graph's layout (spec §7.4): builds the scene, lays it out on the shared runner (latest call wins, and a
 * `clear` drops the run in flight), shows it and places the camera as `redraw` says. A draw that throws while it is
 * still the one asked for last empties the canvas and goes to `onFailure`; one a newer draw or a `clear` overtook is dropped.
 */
export class GraphModuleLayout {
  private readonly deps: ModuleLayoutDeps;
  private drawn: ModuleScene | null = null;
  private ticket = 0;
  /** From the latest `draw` until that same draw settles, or `clear`; an overtaken draw settling leaves it. */
  private isLayingOut = false;

  public constructor(deps: ModuleLayoutDeps) {
    this.deps = deps;
  }

  public async draw(found: ModulesFound, view: ModulesViewState, redraw: ModuleRedraw): Promise<void> {
    this.ticket += 1;
    this.isLayingOut = true;

    const { ticket } = this;

    try {
      await this.layOut(found, view, redraw, ticket);
    } catch (error: unknown) {
      if (ticket !== this.ticket) return;

      this.clear();
      this.deps.onFailure(error);
    } finally {
      if (ticket === this.ticket) this.isLayingOut = false;
    }
  }

  /** The scene on screen; `null` before the first draw and after `clear`. */
  public scene(): ModuleScene | null {
    return this.drawn;
  }

  /** Empties the canvas and drops the run in flight, so it lands on nothing. */
  public clear(): void {
    this.ticket += 1;
    this.isLayingOut = false;
    this.drawn = null;
    this.deps.view.modules.clear();
  }

  /**
   * Tidy lines: the clear-lines pass on the cards as they stand on the canvas, drags and all, with no ELK run. The camera
   * and the paint stay, and nothing is posted or saved, so the next draw shows the runner's layout again.
   */
  public tidy(): void {
    const scene = this.drawn;

    if (scene === null || this.isLayingOut) return;

    const { view, measures, now } = this.deps;
    const graph = elkModuleGraphOf(scene, measures);
    const titleWidths = titleWidthsOf(scene, measures);
    const before = view.modules.positions();
    const positions = clearNestedLinesOf(graph, titleWidths, before, now);

    if (positions === before) return;

    view.modules.setPositions(positions);
  }

  /** Builds the scene and lays it out, folder by folder when ELK gives no layout; a run that lands after `ticket` was overtaken, or that the runner dropped, shows nothing. */
  private async layOut(found: ModulesFound, view: ModulesViewState, redraw: ModuleRedraw, ticket: number): Promise<void> {
    const tree = moduleTreeOf(found.files);
    const loops = this.deps.loopsOf(found, view.shown);
    const scene = moduleSceneOf(tree, found, sceneViewOf(view), loops);
    const graph = elkModuleGraphOf(scene, this.deps.measures);
    const key = layoutKeyOf(view);
    const isForced = redraw.kind === 'relayout';
    const fallback = (): Positions => folderGridOf(scene, this.deps.measures);
    const result = await this.deps.runner.run(key, graph, isForced, fallback);
    const isOvertaken = ticket !== this.ticket;

    if (result === null || isOvertaken) return;

    this.place(scene, result, view, redraw);
  }

  /**
   * Shows the scene, then the graph view with its engine notice, then the camera, then arms the frame clock, as the task
   * layout does. The graph view replaces a "Layout failed" message, so a Refresh or Retry that draws recovers the page.
   */
  private place(scene: ModuleScene, result: LayoutResult, view: ModulesViewState, redraw: ModuleRedraw): void {
    const { modules } = this.deps.view;
    const before = this.anchorCentreOf(redraw);

    modules.show({ scene, positions: result.positions, measures: this.deps.measures });
    this.drawn = scene;
    this.deps.showGraph(result.fallbackCause);
    this.placeCamera(view, redraw, before);
    this.deps.frames.arm();
  }

  /** `first`: the saved camera, else open; `keep` and `relayout`: as it is; `anchor`: the folder's centre stays put; `fit` and `expand`: a fit. */
  private placeCamera(view: ModulesViewState, redraw: ModuleRedraw, before: Position | null): void {
    const { camera } = view;

    switch (redraw.kind) {
      case 'first':
        if (camera === null) this.deps.view.open();
        else this.deps.view.setViewport(camera.zoom, camera.pan);
        break;
      case 'keep':
      case 'relayout':
        break;
      case 'anchor':
        this.anchor(redraw.id, before);
        break;
      case 'fit':
      case 'expand':
        this.deps.view.fit();
        break;
    }
  }

  /** The anchored folder's centre on screen before the redraw; `null` for any other redraw. */
  private anchorCentreOf(redraw: ModuleRedraw): Position | null {
    if (redraw.kind !== 'anchor') return null;

    return this.deps.view.modules.renderedCentre(redraw.id);
  }

  /** Pans by how far `id` moved on screen, so a toggled folder stays under the pointer. */
  private anchor(id: string, before: Position | null): void {
    const { view } = this.deps;
    const after = view.modules.renderedCentre(id);

    if (before === null || after === null) return;

    const { zoom, pan } = view.viewport();
    const dx = after.x - before.x;
    const dy = after.y - before.y;
    const shifted: Position = { x: pan.x - dx, y: pan.y - dy };

    view.setViewport(zoom, shifted);
  }
}
