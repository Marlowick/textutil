import * as vscode from "vscode";
import { showParseErrors } from "../jsonc/diagnostics";
import { minifyJsoncText } from "../jsonc/transform";
import { detectEol, getEditorForCommand, replaceFullDocument } from "./utils";

export async function minifyJsonCommand(uri?: vscode.Uri): Promise<void> {
  const target = await getEditorForCommand(uri, ["json", "jsonc"]);
  if (!target) {
    return;
  }

  const { editor, document } = target;
  const text = document.getText();
  const result = minifyJsoncText(text, {
    eol: detectEol(text)
  });

  if (!result.ok) {
    showParseErrors(document, result.errors);
    return;
  }

  if (result.text === text) {
    return;
  }

  const updated = await replaceFullDocument(editor, result.text);
  if (!updated) {
    void vscode.window.showErrorMessage("Failed to update document.");
  }
}
