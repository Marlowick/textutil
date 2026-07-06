import * as vscode from "vscode";
import { ParseError, printParseErrorCode } from "jsonc-parser";

export function showParseErrors(
  document: vscode.TextDocument,
  errors: ParseError[]
): void {
  if (errors.length === 0) {
    return;
  }

  const first = errors[0];
  const position = document.positionAt(first.offset);
  const message = `Invalid JSONC at line ${position.line + 1}, column ${
    position.character + 1
  }: ${printParseErrorCode(first.error)}.`;

  void vscode.window.showErrorMessage(message);
}
