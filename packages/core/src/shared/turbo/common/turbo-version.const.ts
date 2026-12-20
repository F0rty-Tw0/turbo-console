import type { TurboVersionRange } from './turbo.type.ts';

/** turbo releases whose CLI output matches the schemas in this folder. */
export const SUPPORTED_TURBO_RANGE: TurboVersionRange = { min: '2.11.7', maxExclusive: '2.12.0' };

/**
 * sha256 of `turbo query --schema` stdout with line endings normalised to LF, captured on turbo 2.11.14. The stdout is
 * introspection JSON that embeds the turbo version, so this changes on every turbo bump: re-capture it then.
 */
export const SCHEMA_SDL_SHA256 = '95b53addd209d5f3c13982b176da4d087c34a25aa24ff111f5e7adf10f8ff26d';
