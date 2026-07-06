import * as vscode from "vscode";
import { JsoncCodeLensProvider } from "../codelens/JsoncCodeLensProvider";

export async function toggleJsoncCodeLensCommand(
  enabledUris: Set<string>,
  provider: JsoncCodeLensProvider
): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    void vscode.window.showInformationMessage("No active editor to toggle CodeLens.");
    return;
  }

  const key = editor.document.uri.toString();
  if (enabledUris.has(key)) {
    enabledUris.delete(key);
    void vscode.window.showInformationMessage("DevText CodeLens disabled for this file.");
  } else {
    enabledUris.add(key);
    void vscode.window.showInformationMessage("DevText CodeLens enabled for this file.");
  }

  provider.refresh();
}
