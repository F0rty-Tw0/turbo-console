import type { GraphWebviewMessage, Routes } from '@turbo-console/webview-ui';

import { parsePositions, parseRoutes } from './graph-cache.util.ts';
import { isRecord } from './record.util.ts';
import { UNPRINTABLE_MESSAGE } from '../../shared/common/panel.const.ts';
import { droppedMessageText } from '../../shared/utils/dropped-message.util.ts';
import { graphMessageSchema } from '../common/graph-message.schema.ts';
import { POSITIONS_MAX } from '../common/graph.const.ts';
import type { SchemaGraphMessage } from '../common/graph.type.ts';

type SizedField = 'positions' | 'routes';

/** The key count of `raw[field]` when it is an object, else 0. A throwing getter or proxy trap throws. */
const sizeOf = (raw: unknown, field: SizedField): number => {
  if (!isRecord(raw)) return 0;

  const value: unknown = Reflect.get(raw, field);

  if (!isRecord(value)) return 0;

  return Object.keys(value).length;
};

/** The type and character count of an `exportImage` whose `png`, or an `exportSvg` whose `svg`, is a string, else `null`. A throwing getter throws. */
const exportSizeTextOf = (raw: unknown): string | null => {
  if (!isRecord(raw)) return null;

  const type: unknown = Reflect.get(raw, 'type');

  if (type !== 'exportImage' && type !== 'exportSvg') return null;

  const field = type === 'exportImage' ? 'png' : 'svg';
  const image: unknown = Reflect.get(raw, field);

  if (typeof image !== 'string') return null;

  return `${type} with ${image.length} chars`;
};

/** The routes `parseRoutes` keeps; `{}` when `raw` is not a record or has more than `POSITIONS_MAX` keys, whose values are then never read. */
const postedRoutesOf = (raw: unknown): Routes => {
  const none: Routes = {};

  if (!isRecord(raw)) return none;

  const size = Object.keys(raw).length;

  if (size > POSITIONS_MAX) return none;

  return parseRoutes(raw) ?? none;
};

/**
 * A schema-checked message, with its `positions` record checked and copied by `parsePositions`; `null` when it fails.
 * Its `routes` never fail the message: an oversized or non-record `routes` is `{}`, a bad route is dropped alone.
 */
const checkedMessageOf = (message: SchemaGraphMessage): GraphWebviewMessage | null => {
  if (message.type !== 'positions') return message;

  const positions = parsePositions(message.positions);

  if (positions === null) return null;

  const routes = postedRoutesOf(message.routes);
  const checked: GraphWebviewMessage = { type: 'positions', hash: message.hash, positions, routes, grouping: message.grouping };

  return checked;
};

/**
 * The webview is a trust boundary: a value that fails the schema is `null`; only the keys the schema names survive.
 * A `positions` record past `POSITIONS_MAX` keys is `null` before anything walks it; a `routes` record past it is `{}`
 * the same way, with no value read. Never throws: `safeParse`
 * rethrows a throwing getter or proxy trap, which is `null` too.
 */
export const parseGraphMessage = (raw: unknown): GraphWebviewMessage | null => {
  try {
    const size = sizeOf(raw, 'positions');

    if (size > POSITIONS_MAX) return null;

    const parsed = graphMessageSchema.safeParse(raw);

    if (!parsed.success) return null;

    return checkedMessageOf(parsed.data);
  } catch {
    return null;
  }
};

/**
 * The log text of a dropped graph message: only its size when its `positions` or `routes` is past `POSITIONS_MAX` or it
 * is an `exportImage` with a string `png` or an `exportSvg` with a string `svg`, which can be 32 Mi and 64 Mi characters
 * long and are never stringified; else its cut JSON. Never throws.
 */
export const droppedGraphText = (raw: unknown): string => {
  try {
    const size = sizeOf(raw, 'positions');
    const routesSize = sizeOf(raw, 'routes');

    if (size > POSITIONS_MAX) return `positions with ${size} keys`;

    if (routesSize > POSITIONS_MAX) return `routes with ${routesSize} keys`;

    const exportSizeText = exportSizeTextOf(raw);

    if (exportSizeText !== null) return exportSizeText;
  } catch {
    return UNPRINTABLE_MESSAGE;
  }

  return droppedMessageText(raw);
};
