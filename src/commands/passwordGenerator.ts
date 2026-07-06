import * as vscode from "vscode";
import {
  buildPool,
  generatePassword,
  CharacterSetKey
} from "../shared/passwordGenerator";

interface CharacterTypeItem extends vscode.QuickPickItem {
  key: CharacterSetKey;
}

export async function generatePasswordCommand(): Promise<void> {
  const lengthInput = await vscode.window.showInputBox({
    prompt: "Password length",
    value: "16",
    validateInput: value => {
      const trimmed = value?.trim() ?? "";
      if (!/^\d+$/.test(trimmed)) {
        return "Length must be a positive integer.";
      }
      const n = parseInt(trimmed, 10);
      if (n < 1) {
        return "Length must be at least 1.";
      }
      if (n > 256) {
        return "Length must be at most 256.";
      }
      return undefined;
    }
  });

  if (lengthInput === undefined) {
    return;
  }

  const length = parseInt(lengthInput.trim(), 10);

  const typeItems: CharacterTypeItem[] = [
    { label: "Lowercase (a-z)", picked: true, key: "lower" },
    { label: "Uppercase (A-Z)", picked: true, key: "upper" },
    { label: "Digits (0-9)", picked: true, key: "digits" },
    { label: "Special (!@#$...)", picked: true, key: "special" }
  ];

  const selected = await vscode.window.showQuickPick<CharacterTypeItem>(
    typeItems,
    {
      canPickMany: true,
      placeHolder: "Select character types"
    }
  );

  if (!selected || selected.length === 0) {
    void vscode.window.showWarningMessage(
      "At least one character type must be selected."
    );
    return;
  }

  const pool = buildPool(selected.map(s => s.key));
  const password = generatePassword(length, pool);

  await vscode.env.clipboard.writeText(password);

  const editor = vscode.window.activeTextEditor;
  if (editor) {
    const success = await editor.edit(editBuilder => {
      editBuilder.insert(editor.selection.active, password);
    });
    if (success) {
      void vscode.window.showInformationMessage(
        `Generated ${length}-character password and inserted at cursor (also copied to clipboard).`
      );
    } else {
      void vscode.window.showWarningMessage(
        `Generated ${length}-character password and copied to clipboard. Failed to insert at cursor.`
      );
    }
  } else {
    void vscode.window.showInformationMessage(
      `Generated ${length}-character password and copied to clipboard.`
    );
  }
}
