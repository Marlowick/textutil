import * as vscode from "vscode";
import { parseJsoncText } from "../jsonc/transform";
import { JqPreviewContentProvider } from "../jq/previewProvider";
import { getConfiguredJqCommands, NormalizedJqCommand } from "../jq/config";
import { evaluateJq } from "../jq/evaluate";

function getJqTarget():
  | { text: string; sourceUri: vscode.Uri }
  | undefined {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    void vscode.window.showErrorMessage("No active editor.");
    return undefined;
  }

  const text = editor.selection.isEmpty
    ? editor.document.getText()
    : editor.document.getText(editor.selection);

  return { text, sourceUri: editor.document.uri };
}

function formatExpressionDescription(expression: string): string {
  return expression.includes("\n")
    ? expression.slice(0, expression.indexOf("\n")).trimEnd() + " …"
    : expression;
}

type JqQuickPickItem = vscode.QuickPickItem & {
  command?: NormalizedJqCommand;
  isCustom?: boolean;
};

async function pickJqCommand(
  commands: NormalizedJqCommand[]
): Promise<NormalizedJqCommand | undefined> {
  const items: JqQuickPickItem[] = commands.map(command => ({
    label: command.name,
    description: formatExpressionDescription(command.expression),
    command
  }));

  items.push(
    {
      label: "",
      kind: vscode.QuickPickItemKind.Separator
    },
    {
      label: "$(pencil) Custom jq filter...",
      description: "Type a jq expression",
      isCustom: true
    }
  );

  const picked = await vscode.window.showQuickPick<JqQuickPickItem>(items, {
    placeHolder: "Select a jq filter to run"
  });

  if (!picked) {
    return undefined;
  }

  if (picked.command) {
    return picked.command;
  }

  const expression = await vscode.window.showInputBox({
    prompt: "jq filter expression",
    validateInput: value =>
      value && value.trim().length > 0 ? undefined : "Expression is required."
  });

  if (!expression) {
    return undefined;
  }

  return { name: "Custom", expression };
}

export async function runJqCommand(
  provider: JqPreviewContentProvider
): Promise<void> {
  const target = getJqTarget();
  if (!target) {
    return;
  }

  const parseResult = parseJsoncText(target.text);
  if (!parseResult.ok) {
    const first = parseResult.errors[0];
    const message = first
      ? `Invalid JSONC at offset ${first.offset}: ${first.error}.`
      : "Invalid JSONC.";
    void vscode.window.showErrorMessage(message);
    return;
  }

  const commands = getConfiguredJqCommands();
  const command = await pickJqCommand(commands);
  if (!command) {
    return;
  }

  let preview: string;
  try {
    const evaluated = evaluateJq(parseResult.value, command.expression);
    preview = formatJqOutput(command.name, command.expression, evaluated);
  } catch (err) {
    preview = formatJqError(
      command.name,
      command.expression,
      err instanceof Error ? err.message : String(err)
    );
  }

  const previewUri = provider.setPreview(target.sourceUri, preview);

  const previewDocument = await vscode.workspace.openTextDocument(previewUri);
  await vscode.languages.setTextDocumentLanguage(previewDocument, "plaintext");
  await vscode.window.showTextDocument(previewDocument, {
    viewColumn: vscode.ViewColumn.Beside,
    preview: true
  });
}

function formatJqOutput(
  name: string,
  expression: string,
  value: unknown
): string {
  const width = 76;
  const outerSep = "═".repeat(width);
  const sep = "─".repeat(width);

  const header = [
    outerSep,
    `JQ: ${name}`,
    sep,
    `Filter: ${expression}`,
    outerSep
  ].join("\n");

  if (Array.isArray(value)) {
    const items = value.map(item => formatJqValue(item)).join("\n");
    const footer = [sep, `Total: ${value.length} results`].join("\n");
    return `${header}\n\n${items}\n\n${footer}`;
  }

  return `${header}\n\n${formatJqValue(value)}`;
}

function formatJqError(
  name: string,
  expression: string,
  errorMessage: string
): string {
  const width = 76;
  const outerSep = "═".repeat(width);
  const sep = "─".repeat(width);

  return [
    outerSep,
    `JQ: ${name}`,
    sep,
    `Filter: ${expression}`,
    outerSep,
    "",
    `ERROR: ${errorMessage}`
  ].join("\n");
}

function formatJqValue(value: unknown): string {
  if (value === null) {
    return "null";
  }
  if (typeof value === "string") {
    return JSON.stringify(value);
  }
  if (typeof value === "object") {
    return JSON.stringify(value, null, 2);
  }
  return String(value);
}
