import * as vscode from "vscode";
import { formatJsoncText } from "../jsonc/transform";
import {
  detectEol,
  getEditorForCommand,
  getEditorOptions,
  replaceFullDocument
} from "./utils";
import { showParseErrors } from "../jsonc/diagnostics";

export async function formatJsonCommand(uri?: vscode.Uri): Promise<void> {
  const target = await getEditorForCommand(uri, ["json", "jsonc"]);
  if (!target) {
    return;
  }

  const { editor, document } = target;
  const text = document.getText();
  const result = formatJsoncText(text, {
    ...getEditorOptions(editor),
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
