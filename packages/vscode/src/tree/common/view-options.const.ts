import type { ToggleOptions, ViewOption } from './view-options.type.ts';

export const FOLDERS_OPTION: ViewOption = {
  label: 'Show as Folders',
  command: 'turboConsole.showFolders',
  icon: 'list-tree',
  isOn: false
};

export const LIST_OPTION: ViewOption = { label: 'Show as List', command: 'turboConsole.showList', icon: 'list-flat', isOn: false };

const SHOW_SCRIPTS: ViewOption = { label: 'Show Scripts', command: 'turboConsole.showScripts', icon: 'list-filter', isOn: false };

const HIDE_SCRIPTS: ViewOption = { label: 'Hide Scripts', command: 'turboConsole.hideScripts', icon: 'filter-filled', isOn: true };

export const SCRIPTS_OPTIONS: ToggleOptions = { show: SHOW_SCRIPTS, hide: HIDE_SCRIPTS };

const SHOW_SCOPE: ViewOption = { label: 'Show Package Scopes', command: 'turboConsole.showScope', icon: 'eye', isOn: false };

const HIDE_SCOPE: ViewOption = { label: 'Hide Package Scopes', command: 'turboConsole.hideScope', icon: 'eye-closed', isOn: true };

export const SCOPE_OPTIONS: ToggleOptions = { show: SHOW_SCOPE, hide: HIDE_SCOPE };

const SHOW_PREDICTION: ViewOption = {
  label: 'Show Cache Prediction',
  command: 'turboConsole.showPrediction',
  icon: 'history',
  isOn: false
};

const HIDE_PREDICTION: ViewOption = {
  label: 'Hide Cache Prediction',
  command: 'turboConsole.hidePrediction',
  icon: 'history',
  isOn: true
};

export const PREDICTION_OPTIONS: ToggleOptions = { show: SHOW_PREDICTION, hide: HIDE_PREDICTION };

const SHOW_AFFECTED: ViewOption = { label: 'Show Affected', command: 'turboConsole.showAffected', icon: 'git-compare', isOn: false };

const HIDE_AFFECTED: ViewOption = { label: 'Hide Affected', command: 'turboConsole.hideAffected', icon: 'git-compare', isOn: true };

export const AFFECTED_OPTIONS: ToggleOptions = { show: SHOW_AFFECTED, hide: HIDE_AFFECTED };
