/** `s` static, `t` type-only, `l` lazy. */
export type ImportKind = 's' | 't' | 'l';

/** One import between two files, by name. */
export type ImportRow = readonly [from: string, to: string, kind: ImportKind];
