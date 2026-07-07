import * as vscode from "vscode";

export function getSelectedText(): string | undefined {
  const editor = vscode.window.activeTextEditor;
  if (!editor || editor.selection.isEmpty) {
    return undefined;
  }
  return editor.document.getText(editor.selection);
}

export interface CommandEditorTarget {
  editor: vscode.TextEditor;
  document: vscode.TextDocument;
}

export interface EditorFormatOptions {
  tabSize: number;
  insertSpaces: boolean;
}

export async function getEditorForCommand(
  uri?: vscode.Uri,
  allowedLanguages: string[] = ["jsonc"]
): Promise<CommandEditorTarget | undefined> {
  const document = await getDocumentForCommand(uri, allowedLanguages);
  if (!document) {
    return undefined;
  }

  const visibleEditor = vscode.window.visibleTextEditors.find(
    editor => editor.document.uri.toString() === document.uri.toString()
  );

  const editor =
    visibleEditor ??
    (await vscode.window.showTextDocument(document, {
      preview: false,
      preserveFocus: false
    }));

  return { editor, document };
}

export async function getDocumentForCommand(
  uri?: vscode.Uri,
  allowedLanguages: string[] = ["jsonc"]
): Promise<vscode.TextDocument | undefined> {
  const document =
    uri === undefined
      ? vscode.window.activeTextEditor?.document
      : await vscode.workspace.openTextDocument(uri);

  if (!document) {
    void vscode.window.showErrorMessage("No active editor.");
    return undefined;
  }

  if (allowedLanguages.length > 0 && !allowedLanguages.includes(document.languageId)) {
    void vscode.window.showErrorMessage(
      `devtext only supports ${allowedLanguages.join("/")} documents in this MVP.`
    );
    return undefined;
  }

  return document;
}

export function detectEol(text: string): string {
  return text.includes("\r\n") ? "\r\n" : "\n";
}

export function getEditorOptions(editor: vscode.TextEditor): EditorFormatOptions {
  const tabSize =
    typeof editor.options.tabSize === "number" ? editor.options.tabSize : 2;
  const insertSpaces =
    typeof editor.options.insertSpaces === "boolean"
      ? editor.options.insertSpaces
      : true;

  return { tabSize, insertSpaces };
}

export async function replaceFullDocument(
  editor: vscode.TextEditor,
  nextText: string
): Promise<boolean> {
  const document = editor.document;
  const fullRange = new vscode.Range(
    document.positionAt(0),
    document.positionAt(document.getText().length)
  );
  const priorSelection = editor.selection;

  const ok = await editor.edit(editBuilder => {
    editBuilder.replace(fullRange, nextText);
  });

  if (ok) {
    const restored = document.validateRange(priorSelection);
    editor.selection = new vscode.Selection(restored.start, restored.end);
  }

  return ok;
}
