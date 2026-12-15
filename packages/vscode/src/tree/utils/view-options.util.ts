import {
  AFFECTED_OPTIONS,
  FOLDERS_OPTION,
  LIST_OPTION,
  PREDICTION_OPTIONS,
  SCOPE_OPTIONS,
  SCRIPTS_OPTIONS
} from '../common/view-options.const.ts';
import type { ToggleOptions, ViewOption, ViewOptionGroups, ViewState } from '../common/view-options.type.ts';

const optionOf = (options: ToggleOptions, isShown: boolean): ViewOption => (isShown ? options.hide : options.show);

const scriptsOptionsOf = (state: ViewState): ViewOption[] => {
  if (!state.hasScripts) return [];

  return [optionOf(SCRIPTS_OPTIONS, state.scriptsShown)];
};

/** The picker's rows for `state`: one per choice, naming what a pick does next. Scripts have a row only when a root has scripts. */
export const viewOptionsOf = (state: ViewState): ViewOptionGroups => {
  const layout = state.mode === 'list' ? FOLDERS_OPTION : LIST_OPTION;
  const scripts = scriptsOptionsOf(state);
  const scope = optionOf(SCOPE_OPTIONS, state.scopeShown);
  const prediction = optionOf(PREDICTION_OPTIONS, state.predictionShown);
  const affected = optionOf(AFFECTED_OPTIONS, state.affectedShown);
  const groups: ViewOptionGroups = { view: [layout, ...scripts, scope], overlays: [prediction, affected] };

  return groups;
};
