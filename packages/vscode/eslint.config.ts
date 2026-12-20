import type { Config } from 'eslint/config';

import { workspaceConfig } from '../../eslint.config.base.ts';

/**
 * webview-ui code is for the webview page; the extension bundle may take its types, the two HTML-shell helpers, the two
 * pure duration formatters, the pure hidden-scripts hint and the icon-id pattern, tool-icon prefix and graph limit, import-site cap, module caps, SVG export cap and start, layout version and route bend limit constants only.
 */
const webviewHostImports: Config = {
  name: 'vscode/webview-host-imports',
  files: ['**/*.ts'],
  rules: {
    '@typescript-eslint/no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: '@turbo-console/webview-ui',
            allowTypeImports: true,
            allowImportNames: [
              'ENTRY_TEXT_MAX',
              'EXPORT_SVG_MAX',
              'EXPORT_SVG_START',
              'ICON_ID_PATTERN',
              'IMPORT_SITES_MAX',
              'LAYOUT_VERSION',
              'MANIFEST_ENTRIES_MAX',
              'MANIFEST_FIELDS',
              'MANIFEST_FILE_MAX',
              'MANIFEST_LINE_MAX',
              'MODULE_FILES_MAX',
              'MODULE_LINKS_MAX',
              'MODULE_STUB_NAME_MAX',
              'ROOT_TASKS_TITLE',
              'ROOT_TASK_PACKAGE',
              'ROUTE_BENDS_MAX',
              'TASK_CAP',
              'TASK_COUNT_MAX',
              'TOOL_ICON_PREFIX',
              'atomCountsText',
              'durationText',
              'edgeIdOf',
              'elapsedText',
              'graphCsp',
              'hiddenScriptsText',
              'renderWebviewHtml',
              'webviewCsp'
            ],
            message:
              'Types, HTML-shell helpers, pure text formatters, the edge-id function and the icon-id pattern, tool-icon prefix and graph limit, import-site cap, module caps, SVG export cap and start, layout version and route bend limit constants only: webview code must not enter the extension bundle.'
          }
        ]
      }
    ]
  }
};

const config: Config[] = [...workspaceConfig, webviewHostImports];

export default config;
