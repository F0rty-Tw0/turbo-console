import { basename, join } from 'node:path';

import { EXPORT_SVG_START } from '@turbo-console/webview-ui';

import { logTextOf } from '../../shared/utils/log-text.util.ts';
import type { GraphImageFormat, GraphPorts } from '../common/graph.type.ts';

/** The first eight bytes of every PNG file. */
const PNG_SIGNATURE: number[] = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** 12 base64 characters decode to 9 bytes, enough for the 8-byte signature. */
const SIGNATURE_CHARS = 12;

/** VS Code's `FileSystemError` message already starts with this, which the toast would show twice. */
const ERROR_PREFIX = /^Error: /;

/**
 * Saves the PNG or the SVG a graph page posts: the start is checked first (a PNG's signature, before the rest is decoded),
 * then the user picks a file and the bytes are written.
 * One save of either format runs at a time; a post that arrives while a dialog or write is open is dropped. Never
 * rejects: a failed dialog or write is logged and shown as an error message.
 */
export class GraphImageSaver {
  private readonly root: string;
  private readonly ports: GraphPorts;
  private isSaving = false;

  public constructor(root: string, ports: GraphPorts) {
    this.root = root;
    this.ports = ports;
  }

  public async savePng(png: string): Promise<void> {
    const isDropped = this.isDropped('exportImage');

    if (isDropped) return;

    const head = Buffer.from(png.slice(0, SIGNATURE_CHARS), 'base64');
    const isPng = PNG_SIGNATURE.every((byte, index) => head[index] === byte);

    if (!isPng) {
      this.ports.log('Dropped a graph message: exportImage that is not a PNG');
      this.ports.showError('The graph image was not a PNG.');

      return;
    }

    const bytes = new Uint8Array(Buffer.from(png, 'base64'));

    await this.saveBytes(bytes, 'png');
  }

  public async saveSvg(svg: string): Promise<void> {
    const isDropped = this.isDropped('exportSvg');

    if (isDropped) return;

    const isSvg = svg.startsWith(EXPORT_SVG_START);

    if (!isSvg) {
      this.ports.log('Dropped a graph message: exportSvg that is not an SVG');
      this.ports.showError('The graph image was not an SVG.');

      return;
    }

    const bytes = new TextEncoder().encode(svg);

    await this.saveBytes(bytes, 'svg');
  }

  /** Whether a post of `type` is dropped because a save is open; a dropped one is logged. */
  private isDropped(type: string): boolean {
    if (this.isSaving) this.ports.log(`Dropped a graph message: ${type} while a save is open`);

    return this.isSaving;
  }

  private async saveBytes(bytes: Uint8Array, format: GraphImageFormat): Promise<void> {
    this.isSaving = true;

    try {
      await this.pickAndWrite(bytes, format);
    } catch (error: unknown) {
      const text = logTextOf(error);
      const shown = text.replace(ERROR_PREFIX, '');

      this.ports.log(text);
      this.ports.showError(`Could not save the graph image: ${shown}`);
    } finally {
      this.isSaving = false;
    }
  }

  private async pickAndWrite(bytes: Uint8Array, format: GraphImageFormat): Promise<void> {
    const defaultPath = join(this.root, `${basename(this.root)}-package-graph.${format}`);
    const path = await this.ports.pickSaveUri(defaultPath, format);

    if (path === null) return;

    await this.ports.writeBytes(path, bytes);
    this.ports.showInfo(`Saved the graph image to ${path}.`);
  }
}
