import type { GraphEdge, GraphPackage } from '../../../bridge/common/graph-state.type.ts';
import type { NodeSize } from '../../common/node-size.type.ts';

const packageOf = (name: string, path: string): GraphPackage => {
  const pkg: GraphPackage = { name, bareName: name, path, tags: [], taskCount: 0 };

  return pkg;
};

const edgeOf = (source: string, target: string): GraphEdge => {
  const edge: GraphEdge = { source, target };

  return edge;
};

const sizeOf = (width: number): NodeSize => {
  const size: NodeSize = { width, height: 42 };

  return size;
};

/** The six packages of this repo, at their workspace paths. */
export const REPO_PACKAGES_STUB: GraphPackage[] = [
  packageOf('turbo-console', 'packages/turbo-console'),
  packageOf('webview-ui', 'packages/webview-ui'),
  packageOf('core', 'packages/core'),
  packageOf('repo-gen', 'packages/repo-gen'),
  packageOf('turbo-console-workspace', '.'),
  packageOf('tools', 'tools')
];

/** The package edges of this repo, each source depending on its target. */
export const REPO_EDGES_STUB: GraphEdge[] = [
  edgeOf('turbo-console', 'webview-ui'),
  edgeOf('turbo-console', 'core'),
  edgeOf('turbo-console', 'repo-gen'),
  edgeOf('turbo-console', 'tools'),
  edgeOf('webview-ui', 'core'),
  edgeOf('core', 'repo-gen'),
  edgeOf('core', 'tools'),
  edgeOf('repo-gen', 'tools')
];

/** Package box sizes, estimated from a screenshot of this repo's package graph. */
export const REPO_SIZES_STUB: Record<string, NodeSize> = {
  'turbo-console': sizeOf(136),
  'webview-ui': sizeOf(244),
  core: sizeOf(190),
  'repo-gen': sizeOf(228),
  'turbo-console-workspace': sizeOf(268),
  tools: sizeOf(195)
};
