import type { StylesheetStyle } from 'cytoscape';

import { MODULE_CIRCULAR_CLASS } from '../common/graph-module.const.ts';
import { HIGHLIGHTED_EDGE_WIDTH, SELECTED_BORDER_PX, SELECTED_EDGE_WIDTH } from '../common/graph.const.ts';
import type { ThemeColors } from '../common/theme-colors.type.ts';

/**
 * The marks of a circular import: a card's frame, and a link's line, arrow and count chip, in the circular colour and
 * thicker. Cytoscape has no selector weight, the last matching rule wins, so these go after every state rule and beat the
 * blue highlight; the two `selected` rules then give a marked card or link its selected look back.
 */
export const circularRulesOf = (colors: ThemeColors): StylesheetStyle[] => {
  const { circular, edge, selected } = colors;
  const card = { 'border-width': SELECTED_BORDER_PX, 'border-color': circular };
  const selectedCard = { 'border-width': SELECTED_BORDER_PX, 'border-color': selected };
  const link = {
    width: HIGHLIGHTED_EDGE_WIDTH,
    'line-color': circular,
    'target-arrow-color': circular,
    'text-border-color': circular
  };
  const selectedLink = {
    width: SELECTED_EDGE_WIDTH,
    'line-color': selected,
    'target-arrow-color': selected,
    'text-border-color': edge
  };
  const rules: StylesheetStyle[] = [
    { selector: `node.${MODULE_CIRCULAR_CLASS}`, style: card },
    { selector: `edge.${MODULE_CIRCULAR_CLASS}`, style: link },
    { selector: `node.${MODULE_CIRCULAR_CLASS}.selected`, style: selectedCard },
    { selector: `edge.${MODULE_CIRCULAR_CLASS}.selected`, style: selectedLink }
  ];

  return rules;
};
