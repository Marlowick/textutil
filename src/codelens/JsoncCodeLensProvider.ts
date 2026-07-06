import * as vscode from "vscode";
import { TreePreviewContentProvider } from "../jsonc/treePreviewProvider";
import { JqPreviewContentProvider } from "../jq/previewProvider";
import { RegexPreviewContentProvider } from "../regex/previewProvider";
import { DiffContentProvider } from "../commands/diff";

export class JsoncCodeLensProvider implements vscode.CodeLensProvider {
  private _onDidChangeCodeLenses = new vscode.EventEmitter<void>();
  public readonly onDidChangeCodeLenses = this._onDidChangeCodeLenses.event;

  constructor(private readonly enabledUris: Set<string>) {}

  refresh(): void {
    this._onDidChangeCodeLenses.fire();
  }

  provideCodeLenses(document: vscode.TextDocument): vscode.CodeLens[] {
    const autoEnable = vscode.workspace
      .getConfiguration("devtext")
      .get<boolean>("jsoncCodeLens.autoEnable", false);

    const enabledForDocument = this.enabledUris.has(document.uri.toString());

    if (!autoEnable && !enabledForDocument) {
      return [];
    }

    const virtualSchemes = [
      TreePreviewContentProvider.scheme,
      JqPreviewContentProvider.scheme,
      RegexPreviewContentProvider.scheme,
      DiffContentProvider.scheme
    ];

    if (virtualSchemes.includes(document.uri.scheme)) {
      return [];
    }

    const range = new vscode.Range(0, 0, 0, 0);
    const args = [document.uri];

    return [
      new vscode.CodeLens(range, {
        title: "🛠️",
        command: "devtext.noop",
        arguments: args
      }),
      new vscode.CodeLens(range, {
        title: "FormatJson",
        command: "devtext.formatJson",
        arguments: args
      }),
      new vscode.CodeLens(range, {
        title: "MinifyJson",
        command: "devtext.minifyJson",
        arguments: args
      }),
      new vscode.CodeLens(range, {
        title: "TreeView",
        command: "devtext.openTreeView",
        arguments: args
      }),
      new vscode.CodeLens(range, {
        title: "PlantUML",
        command: "devtext.renderJsonAsPlantUml",
        arguments: args
      })
    ];
  }
}
