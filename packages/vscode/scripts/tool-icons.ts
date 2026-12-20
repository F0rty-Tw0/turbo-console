import { join } from 'node:path';

import { TOOLS } from '../src/tool/common/tool.const.ts';
import { buildToolIcons } from './tool-icons.util.ts';

await buildToolIcons(TOOLS, join(import.meta.dirname, '../dist/webview/details'));
