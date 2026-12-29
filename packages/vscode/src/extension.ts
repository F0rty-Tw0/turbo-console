import * as vscode from 'vscode';

import { registerCodeLens } from './codelens/feature/register-codelens.ts';
import { createPanels } from './details/details-wiring.ts';
import { registerDetails } from './details/feature/register-details.ts';
import { apiOf } from './extension-api.ts';
import { createGraph, graphFeedsOf } from './graph/graph-wiring.ts';
import { runDependenciesOf } from './graph/utils/graph-dependencies.util.ts';
import type { Roots } from './roots/common/coordinator.type.ts';
import type { LoadDeps, SessionPorts, SharedLoadPorts } from './roots/common/root.type.ts';
import { coreLoadDeps } from './roots/data-access/core-load-deps.ts';
import { RootsSession } from './roots/domain-logic/roots-session.ts';
import { registerRoots } from './roots/feature/register-roots.ts';
import { editorCopyPorts } from './run/data-access/copy-ports.ts';
import { pickPackage } from './run/data-access/package-pick.ts';
import { editorRunOptionsPorts } from './run/data-access/run-options-ports.ts';
import { editorRunAllPorts, editorRunPorts, showInfo } from './run/data-access/run-ports.ts';
import { forwardRunAllEvents, forwardTaskEvents } from './run/data-access/turbo-tasks.ts';
import { RunSession } from './run/domain-logic/run-session.ts';
import { registerCopy } from './run/feature/register-copy.ts';
import { manifestFile, registerPickers } from './run/feature/register-pickers.ts';
import { registerRunAll } from './run/feature/register-run-all.ts';
import { registerRunOptions } from './run/feature/register-run-options.ts';
import { registerRuns } from './run/feature/register-runs.ts';
import type { RunCommandsUi, Timings, TimingsStart, TurboConsoleApi } from './shared/common/api.type.ts';
import type { Output } from './shared/common/output.type.ts';
import type { Span } from './shared/common/span.type.ts';
import { createOutput } from './shared/data-access/output.ts';
import { togglesDisposableOf, togglesOf } from './shared/domain-logic/toggles.ts';
import { COMMAND_ITEMS, HELP_ITEMS } from './tree/common/fixed-view.const.ts';
import type { VisibleView } from './tree/common/visible-view.type.ts';
import { editorIconThemePorts } from './tree/data-access/icon-theme-ports.ts';
import { editorOpenSpecPorts } from './tree/data-access/open-spec-ports.ts';
import { editorPackageActionPorts } from './tree/data-access/package-action-ports.ts';
import { tickerPortsOf } from './tree/data-access/ticker-ports.ts';
import { ElapsedTicker } from './tree/domain-logic/elapsed-ticker.ts';
import { IconThemeFolders } from './tree/domain-logic/icon-theme-folders.ts';
import { sharedLoadsOf } from './tree/domain-logic/shared-loads.ts';
import { TreeVisibility } from './tree/domain-logic/tree-visibility.ts';
import { FixedViewProvider, registerFixedViews } from './tree/feature/fixed-views.ts';
import { registerOpenSpec } from './tree/feature/open-spec.ts';
import { registerPackageActions } from './tree/feature/package-actions.ts';
import { PackagesTreeProvider } from './tree/feature/packages-provider.ts';
import { currentIcons, currentTreeMode, registerTree } from './tree/feature/register-tree.ts';
import { registerRunningDecoration } from './tree/feature/running-decoration.ts';
import { contextOf, treeDepsOf } from './tree/feature/tree-deps.ts';
import { registerViewOptions } from './tree/feature/view-options.ts';
import type { RootWatchers } from './watch/common/watch.type.ts';
import { watchRoot } from './watch/data-access/root-watchers.ts';
import { registerWatchers } from './watch/feature/register-watchers.ts';

/** The side panel's fixed views and the commands of its rows' inline and context menus (copy, open, reveal, open spec). */
const registerPanel = (roots: Roots, commands: FixedViewProvider, help: FixedViewProvider): vscode.Disposable => {
  const views = registerFixedViews(commands, help);
  const copy = registerCopy(roots, editorCopyPorts(), vscode.commands.registerCommand);
  const packageActions = registerPackageActions(roots, editorPackageActionPorts(), vscode.commands.registerCommand);
  const openSpec = registerOpenSpec(roots, editorOpenSpecPorts(), vscode.commands.registerCommand);

  return vscode.Disposable.from(views, copy, packageActions, openSpec);
};

const createSession = (context: vscode.ExtensionContext, output: Output): RootsSession => {
  const cacheDir = context.globalStorageUri.fsPath;
  const depsFor = (root: string, acquire: LoadDeps['acquire']): LoadDeps => {
    const shared: SharedLoadPorts = { cacheDir, log: output.error, acquire };

    return coreLoadDeps(root, shared);
  };
  const ports: SessionPorts = { depsFor, now: () => performance.now(), warn: output.warn };

  return new RootsSession(ports);
};

/** The run, pick and run-all commands, the forwarding of turbo task events and the package.json CodeLens. */
const registerRunCommands = (session: RootsSession, runSession: RunSession, ui: RunCommandsUi, output: Output): vscode.Disposable => {
  const register = vscode.commands.registerCommand;
  const runs = registerRuns({ control: runSession, tree: ui.tree, roots: session.store, register, info: showInfo });
  const pickers = registerPickers({ control: runSession, roots: session.store, register, scripts: ui.scripts, pickPackage });
  const runAll = registerRunAll(session.store, editorRunAllPorts(session.store, output), forwardRunAllEvents, register);
  const runOptions = registerRunOptions(session.store, editorRunOptionsPorts(runSession), register);

  return vscode.Disposable.from(
    runs,
    pickers,
    runAll,
    runOptions,
    forwardTaskEvents(runSession),
    registerCodeLens(session.store, ui.scripts)
  );
};

/** The activation start and the timing records `activate` fills in. */
const startTimings = (): TimingsStart => {
  const start = performance.now();
  const activation: Span = { start, end: null };
  const timings: Timings = { activation, activationResume: activation, treeVisible: new Map(), runs: [] };
  const started: TimingsStart = { start, timings };

  return started;
};

/** Hands the Packages view to the visibility reader and the ticker; the returned binding stops the ticker following it. */
const bindViews = (view: VisibleView, visibility: TreeVisibility, ticker: ElapsedTicker): vscode.Disposable => {
  visibility.bind(view);

  return ticker.bind(view);
};

/** A registry of per-root panels: `pruneRoots` closes the panels of roots that left the store. */
type RootsPruner = {
  readonly pruneRoots: () => void;
};

/** What a roots change does: the tree redraws, the watchers drop gone roots and each panel registry closes its gone roots' panels. */
const rootsChangedOf = (
  tree: Pick<PackagesTreeProvider, 'rootsChanged'>,
  watchers: Pick<RootWatchers, 'prune'>,
  panels: RootsPruner[]
): (() => void) => {
  const onRoots = (): void => {
    tree.rootsChanged();
    watchers.prune();

    for (const panel of panels) panel.pruneRoots();
  };

  return onRoots;
};

/** The span from when the roots were found to now; a zero-length span at now when they were never found. */
const resumeSpanOf = (rootsFoundAt: number | null): Span => {
  const end = performance.now();
  const span: Span = { start: rootsFoundAt ?? end, end };

  return span;
};

/**
 * Spec §3 activation: registers the view, commands and listeners, finds the roots and sets the context key. No turbo
 * spawn and no load: the first load starts when the view asks for its children or turns visible. In an untrusted
 * workspace it returns the API with no roots.
 */
export const activate = async (context: vscode.ExtensionContext): Promise<TurboConsoleApi> => {
  const { start, timings } = startTimings();
  const output = createOutput();
  const session = createSession(context, output);
  const runSession = new RunSession(editorRunPorts(output, runDependenciesOf(session.store)), timings.runs);
  const toggles = togglesOf(context.workspaceState, output);
  const loads = sharedLoadsOf(session.store, output, toggles.prediction, toggles.affected);
  const treeDeps = treeDepsOf({ runs: runSession.runs, timings, scripts: toggles.scripts, loads, log: output.error });
  const tree = new PackagesTreeProvider(session.store, currentTreeMode(), currentIcons(), treeDeps);
  const commands = new FixedViewProvider(COMMAND_ITEMS);
  const help = new FixedViewProvider(HELP_ITEMS);
  const panels = createPanels(context, session, { runs: runSession.runs, scripts: toggles.scripts }, output);
  const graph = createGraph({ context, session, details: panels, output, feeds: graphFeedsOf(runSession, loads, toggles) });
  const treeVisibility = new TreeVisibility();
  const ticker = new ElapsedTicker(runSession.runs, tickerPortsOf(tree));
  const api = apiOf({ tree, commands, help, timings, session, runSession, panels, graph, visibility: treeVisibility, ticker });

  context.subscriptions.push(output, tree, session, ticker, togglesDisposableOf(toggles), loads);

  if (vscode.workspace.isTrusted) {
    const treeContext = contextOf(context, toggles, new IconThemeFolders(editorIconThemePorts()), loads.affected);

    context.subscriptions.push(bindViews(registerTree(treeContext, session, tree, output), treeVisibility, ticker));

    const watchers = registerWatchers(session, watchRoot);

    context.subscriptions.push(
      watchers,
      registerDetails(panels, vscode.commands.registerCommand, manifestFile),
      graph.register(),
      registerRunCommands(session, runSession, { tree, scripts: toggles.scripts }, output),
      registerPanel(session.store, commands, help),
      registerViewOptions(session.store, toggles, currentTreeMode),
      registerRunningDecoration()
    );

    const rootsFound = registerRoots(context, session, rootsChangedOf(tree, watchers, [panels, graph]), output.error);

    // Two spans of this extension's own work, split at the wait for the roots' stat results: with that wait inside,
    // CI runners logged 10–470 ms for identical code, so the wait is left out of the budget.
    timings.activation = { start, end: performance.now() };
    await rootsFound;
  } else {
    timings.activation = { start, end: performance.now() };
  }

  timings.activationResume = resumeSpanOf(session.rootsFoundAt);

  return api;
};
