import * as vscode from "vscode";
import { showParseErrors } from "../jsonc/diagnostics";
import { parseJsoncText } from "../jsonc/transform";
import { buildJsonTreePreview } from "../jsonc/treePreview";
import { TreePreviewContentProvider } from "../jsonc/treePreviewProvider";
import { getDocumentForCommand } from "./utils";

export async function openTreeViewCommand(
  provider: TreePreviewContentProvider,
  uri?: vscode.Uri
): Promise<void> {
  const document = await getDocumentForCommand(uri, ["json", "jsonc"]);
  if (!document) {
    return;
  }

  const text = document.getText();
  const result = parseJsoncText(text);

  if (!result.ok) {
    showParseErrors(document, result.errors);
    return;
  }

  const sourceName = document.uri.fsPath || document.uri.toString();
  const preview = buildJsonTreePreview(result.value, sourceName);
  const previewUri = provider.setPreview(document.uri, preview);

  const previewDocument = await vscode.workspace.openTextDocument(previewUri);
  await vscode.languages.setTextDocumentLanguage(previewDocument, "plaintext");
  await vscode.window.showTextDocument(previewDocument, {
    viewColumn: vscode.ViewColumn.Beside,
    preview: true
  });
}
