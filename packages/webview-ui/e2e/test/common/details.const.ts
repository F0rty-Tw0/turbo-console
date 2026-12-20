/** The chip a continuous card carries. */
export const CONTINUOUS_CHIP = 'Continuous · runs until stopped';

/** The inline colour of a running card's status icon: the page's own running variable, since the host sends none. */
export const RUNNING_ICON_COLOR = 'var(--vscode-progressBar-background)';

/** A turbo card's facts, in order. */
export const FULL_TERMS: string[] = ['Cache', 'Inputs', 'Outputs', 'Depends on', 'Env', 'Dependents'];

/** A script card's facts, in order. */
export const SCRIPT_TERMS: string[] = ['Script', 'Dependents'];

/** The buttons a new state must leave focused, each with its test title and step titles. */
export const FOCUS_KEPT_CASES = [
  {
    label: 'Refresh',
    title: 'GIVEN focus on Refresh, a new state keeps it there',
    focusStep: 'AND Refresh is focused',
    keptStep: 'THEN Refresh still has focus'
  },
  {
    label: 'Run build',
    title: 'GIVEN focus on Run build, a new state keeps it there',
    focusStep: 'AND Run build is focused',
    keptStep: 'THEN Run build still has focus'
  },
  {
    label: 'Copy command for build',
    title: 'GIVEN focus on Copy command for build, a new state keeps it there',
    focusStep: 'AND Copy command for build is focused',
    keptStep: 'THEN Copy command for build still has focus'
  }
];
