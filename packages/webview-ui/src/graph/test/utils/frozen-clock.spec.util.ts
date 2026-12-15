/** A clock that never moves, so a time budget never runs out and a result does not hang on machine load. */
export const frozenNow = (): number => 0;
