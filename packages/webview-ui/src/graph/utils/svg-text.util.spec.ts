import { describe, expect, it } from 'vitest';

import { familiesOf, textAnchorOf, textMarkupOf } from './svg-text.util.ts';

describe('FEATURE: svg-text', () => {
  describe('GIVEN a label with markup characters, two spaces and a control character', () => {
    it('WHEN it is written THEN the markup is escaped, the spaces stay and the control character is gone', () => {
      const markup = textMarkupOf('a  &<b>"\u0001');

      expect(markup).toBe('a  &#38;&#60;b&#62;&#34;');
    });
  });

  describe('GIVEN characters at the edge of what XML 1.0 allows', () => {
    it.each([
      ['a tab', '\t', '\t'],
      ['an emoji', '\u{1F600}', '\u{1F600}'],
      ['a codicon glyph', '\uEB29', '\uEB29'],
      ['half an emoji', '\uD83D', ''],
      ['U+FFFE', '\uFFFE', '']
    ])('WHEN %s is written THEN it is kept only when XML allows it', (_name, text, expected) => {
      expect(textMarkupOf(text)).toBe(expected);
    });
  });

  describe('GIVEN a canvas font with a quoted family', () => {
    it('WHEN its families are read THEN each is bare', () => {
      const families = familiesOf('normal 600 12.5px codicon, "Segoe WPC", sans-serif');

      expect(families).toStrictEqual(['codicon', 'Segoe WPC', 'sans-serif']);
    });
  });

  describe('GIVEN a canvas alignment', () => {
    it.each([
      ['left', 'start'],
      ['start', 'start'],
      ['center', 'middle'],
      ['right', 'end'],
      ['end', 'end']
    ] as const)('WHEN it is %s THEN the anchor is %s', (align, anchor) => {
      expect(textAnchorOf(align)).toBe(anchor);
    });
  });
});
