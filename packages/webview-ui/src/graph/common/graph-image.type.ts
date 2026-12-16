type PngImage = {
  readonly format: 'png';
  /** Base64 with no data-URI prefix. */
  readonly png: string;
};

type SvgImage = {
  readonly format: 'svg';
  /** The text of an SVG document. */
  readonly svg: string;
};

/** The exported graph: a PNG, or an SVG when the graph is too large to stay readable as one. */
export type GraphImage = PngImage | SvgImage;
