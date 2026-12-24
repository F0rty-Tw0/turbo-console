import type { StylesheetStyle } from 'cytoscape';

import {
  MODULE_COUNT_BORDER_PX,
  MODULE_COUNT_FONT_PX,
  MODULE_COUNT_MIN_ZOOMED_PX,
  MODULE_COUNT_PADDING_PX,
  MODULE_LAZY_CLASS,
  MODULE_LINK_CLASS,
  MODULE_STUB_CLASS,
  MODULE_TYPE_CLASS
} from '../common/graph-module.const.ts';
import { DASHED_BORDER_PX, DASHED_LINE_PX } from '../common/graph.const.ts';
import type { ThemeColors } from '../common/theme-colors.type.ts';
import { circularRulesOf } from './graph-module-circular-style.ts';

const STUB_NODE = { 'border-style': 'dashed', 'border-dash-pattern': DASHED_BORDER_PX } as const;

const LAZY_LINK = { 'line-style': 'dotted' } as const;

const TYPE_LINK = { 'line-style': 'dashed', 'line-dash-pattern': DASHED_LINE_PX } as const;

/**
 * The modules mode rules: a stub card drawn dashed; a module link labelled with its import count in a chip of its own
 * (canvas background, padded, framed in the edge colour), so two side-by-side counts read as two numbers, the label
 * hidden below zoom 0.5 (`min-zoomed-font-size`); a lazy-only link dotted and a type-only link dashed. A chip sits on its
 * link's midpoint with no collision avoidance, so chips of links with close midpoints can still cover each other, and a
 * card drawn over a midpoint hides its chip. No rule sets a link's `curve-style` or `z-compound-depth`, so a module link
 * draws as the base edge rule's plain bezier at card depth, like a package edge. Boxes take the task folder box rule and
 * cards the base node rule. The marks of a circular import (`circularRulesOf`) go last, over every state rule.
 */
export const moduleRulesOf = (colors: ThemeColors, fontFamily: string): StylesheetStyle[] => {
  const link = {
    label: 'data(count)',
    'font-size': MODULE_COUNT_FONT_PX,
    'min-zoomed-font-size': MODULE_COUNT_MIN_ZOOMED_PX,
    'font-family': fontFamily,
    color: colors.label,
    'text-background-color': colors.background,
    'text-background-opacity': 1,
    'text-background-shape': 'roundrectangle',
    'text-background-padding': MODULE_COUNT_PADDING_PX,
    'text-border-width': MODULE_COUNT_BORDER_PX,
    'text-border-opacity': 1,
    'text-border-color': colors.edge
  } as const;
  const circularRules = circularRulesOf(colors);
  const rules: StylesheetStyle[] = [
    { selector: `node.${MODULE_STUB_CLASS}`, style: STUB_NODE },
    { selector: `edge.${MODULE_LINK_CLASS}`, style: link },
    { selector: `edge.${MODULE_LAZY_CLASS}`, style: LAZY_LINK },
    { selector: `edge.${MODULE_TYPE_CLASS}`, style: TYPE_LINK },
    ...circularRules
  ];

  return rules;
};
