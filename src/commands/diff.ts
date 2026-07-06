import * as vscode from "vscode";
import { parseUrlToJson } from "./urlUtils";

// ── State ────────────────────────────────────────────────────────────────────

interface CompareSelection {
  text: string;
}

let compareSelection: CompareSelection | undefined;
let nextId = 0;

// ── Provider ─────────────────────────────────────────────────────────────────

export class DiffContentProvider implements vscode.TextDocumentContentProvider {
  static readonly scheme = "devtext-diff";

  private readonly contents = new Map<string, string>();
  private readonly _onDidChange = new vscode.EventEmitter<vscode.Uri>();
  readonly onDidChange = this._onDidChange.event;

  setContent(id: number, side: "left" | "right", content: string, ext: string): vscode.Uri {
    const uri = vscode.Uri.from({
      scheme: DiffContentProvider.scheme,
      path: `/${side}/${id}.${ext}`
    });
    this.contents.set(uri.toString(), content);
    this.trimContents();
    return uri;
  }

  provideTextDocumentContent(uri: vscode.Uri): string {
    return this.contents.get(uri.toString()) ?? "";
  }

  private trimContents(): void {
    const max = 30;
    while (this.contents.size > max) {
      const firstKey = this.contents.keys().next().value as string | undefined;
      if (firstKey === undefined) {
        break;
      }
      this.contents.delete(firstKey);
    }
  }
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function getSelectedText(): string | undefined {
  const editor = vscode.window.activeTextEditor;
  if (!editor || editor.selection.isEmpty) {
    return undefined;
  }
  return editor.document.getText(editor.selection);
}

function formatAsJson(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return `[Invalid JSON -- showing raw text]\n\n${text}`;
  }
}

function formatAsUrlParts(text: string): string {
  try {
    const parts = parseUrlToJson(text.trim());
    return JSON.stringify(parts, null, 2);
  } catch {
    return `[Invalid URL -- showing raw text]\n\n${text}`;
  }
}

async function openDiffView(
  provider: DiffContentProvider,
  leftText: string,
  rightText: string,
  title: string,
  ext: string
): Promise<void> {
  const id = nextId++;
  const leftUri = provider.setContent(id, "left", leftText, ext);
  const rightUri = provider.setContent(id, "right", rightText, ext);

  await vscode.commands.executeCommand("vscode.diff", leftUri, rightUri, title);
}

// ── Commands ─────────────────────────────────────────────────────────────────

export async function selectForCompareCommand(): Promise<void> {
  const text = getSelectedText();
  if (text === undefined) {
    void vscode.window.showErrorMessage("No text selected.");
    return;
  }

  compareSelection = { text };
  void vscode.window.showInformationMessage(
    `Selected ${text.length} characters for compare.`
  );
}

export async function compareWithSelectedCommand(
  provider: DiffContentProvider
): Promise<void> {
  if (!compareSelection) {
    void vscode.window.showErrorMessage(
      "No text selected for compare. Use 'Select for Compare' first."
    );
    return;
  }

  const current = getSelectedText();
  if (current === undefined) {
    void vscode.window.showErrorMessage("No text selected.");
    return;
  }

  await openDiffView(
    provider,
    compareSelection.text,
    current,
    "Diff (raw)",
    "txt"
  );
}

export async function compareWithSelectedJsonCommand(
  provider: DiffContentProvider
): Promise<void> {
  if (!compareSelection) {
    void vscode.window.showErrorMessage(
      "No text selected for compare. Use 'Select for Compare' first."
    );
    return;
  }

  const current = getSelectedText();
  if (current === undefined) {
    void vscode.window.showErrorMessage("No text selected.");
    return;
  }

  await openDiffView(
    provider,
    formatAsJson(compareSelection.text),
    formatAsJson(current),
    "Diff (Formatted JSON)",
    "json"
  );
}

export async function compareWithSelectedUrlCommand(
  provider: DiffContentProvider
): Promise<void> {
  if (!compareSelection) {
    void vscode.window.showErrorMessage(
      "No text selected for compare. Use 'Select for Compare' first."
    );
    return;
  }

  const current = getSelectedText();
  if (current === undefined) {
    void vscode.window.showErrorMessage("No text selected.");
    return;
  }

  await openDiffView(
    provider,
    formatAsUrlParts(compareSelection.text),
    formatAsUrlParts(current),
    "Diff (Parsed URL)",
    "json"
  );
}
