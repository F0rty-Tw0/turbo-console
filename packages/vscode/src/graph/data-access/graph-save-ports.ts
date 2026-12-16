import * as vscode from 'vscode';

import type { GraphImageFormat } from '../common/graph.type.ts';

/** The save dialog's title for the graph image. */
const SAVE_TITLE = 'Export Package Graph Image';

const PNG_FILTERS: Record<string, string[]> = { 'PNG image': ['png'] };

const SVG_FILTERS: Record<string, string[]> = { 'SVG image': ['svg'] };

/** The path the user picked in the save dialog, which lists only `format` files, or `null` when they cancelled. */
export const pickSaveUri = async (defaultPath: string, format: GraphImageFormat): Promise<string | null> => {
  const filters = format === 'png' ? PNG_FILTERS : SVG_FILTERS;
  const defaultUri = vscode.Uri.file(defaultPath);
  const uri = await vscode.window.showSaveDialog({ defaultUri, filters, title: SAVE_TITLE });

  return uri?.fsPath ?? null;
};

export const writeBytes = async (path: string, bytes: Uint8Array): Promise<void> => {
  const uri = vscode.Uri.file(path);

  await vscode.workspace.fs.writeFile(uri, bytes);
};

export const showInfo = (text: string): void => {
  void vscode.window.showInformationMessage(text);
};

export const showError = (text: string): void => {
  void vscode.window.showErrorMessage(text);
};
