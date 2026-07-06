import * as vscode from "vscode";
import { RegexPreviewContentProvider } from "../regex/previewProvider";
import { scanRegex, RegexMatch, ScanResult } from "../regex/scanner";

interface RegexRule {
  name: string;
  pattern: string;
  flags?: string;
}

type RegexQuickPickItem = vscode.QuickPickItem & {
  rule?: RegexRule;
  isCustom?: boolean;
};

function getRegexTarget():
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

async function pickRegexRule(
  rules: RegexRule[]
): Promise<RegexRule | undefined> {
  const items: RegexQuickPickItem[] = rules.map(rule => ({
    label: rule.name,
    description: rule.pattern,
    detail: rule.flags ? `flags: ${rule.flags}` : undefined,
    rule
  }));

  items.push(
    {
      label: "",
      kind: vscode.QuickPickItemKind.Separator
    },
    {
      label: "$(pencil) Custom regex...",
      description: "Type a pattern and flags",
      isCustom: true
    }
  );

  const picked = await vscode.window.showQuickPick<RegexQuickPickItem>(items, {
    placeHolder: "Select a regex rule to run"
  });

  if (!picked) {
    return undefined;
  }

  if (picked.rule) {
    return picked.rule;
  }

  const pattern = await vscode.window.showInputBox({
    prompt: "Regex pattern",
    validateInput: value =>
      value && value.trim().length > 0 ? undefined : "Pattern is required."
  });

  if (!pattern) {
    return undefined;
  }

  const flags = await vscode.window.showInputBox({
    prompt: "Regex flags",
    value: "gu"
  });

  if (flags === undefined) {
    return undefined;
  }

  return { name: "Custom", pattern, flags: flags || "gu" };
}

export async function runRegexCommand(
  provider: RegexPreviewContentProvider
): Promise<void> {
  const target = getRegexTarget();
  if (!target) {
    return;
  }

  const rules = vscode.workspace
    .getConfiguration("devtext.regex")
    .get<RegexRule[]>("rules", []);

  const rule = await pickRegexRule(rules);
  if (!rule) {
    return;
  }

  let result: ScanResult;
  try {
    result = await scanRegex(target.text, rule.pattern, rule.flags);
  } catch (err) {
    void vscode.window.showErrorMessage(
      `Regex evaluation failed: ${err instanceof Error ? err.message : String(err)}`
    );
    return;
  }

  const preview = formatRegexOutput(rule.name, rule.pattern, result);
  const previewUri = provider.setPreview(target.sourceUri, preview);

  const previewDocument = await vscode.workspace.openTextDocument(previewUri);
  await vscode.languages.setTextDocumentLanguage(previewDocument, "plaintext");
  await vscode.window.showTextDocument(previewDocument, {
    viewColumn: vscode.ViewColumn.Beside,
    preview: true
  });
}

export function formatRegexOutput(
  name: string,
  pattern: string,
  result: { byCount: RegexMatch[]; byName: RegexMatch[]; uniqueCount: number; totalMatches: number }
): string {
  const width = 76;
  const outerSep = "═".repeat(width);
  const sep = "─".repeat(width);

  const header = [
    outerSep,
    `Regex: ${name}`,
    sep,
    `Pattern: ${pattern}`,
    outerSep
  ].join("\n");

  const countSection = formatMatchSection("Sorted by count ▼", result.byCount, width);
  const nameSection = formatMatchSection("Sorted by name  A→Z", result.byName, width);

  const footer = [
    sep,
    `Total: ${result.uniqueCount} unique strings, ${result.totalMatches} matches`
  ].join("\n");

  return `${header}\n\n${countSection}\n\n${nameSection}\n\n${footer}`;
}

function formatMatchSection(
  title: string,
  matches: RegexMatch[],
  width: number
): string {
  const subSep = "─".repeat(width);
  const lines = [`── ${title} ${subSep.slice(title.length + 5)}`];

  if (matches.length === 0) {
    lines.push("\n  (no matches)");
  } else {
    const maxCount = Math.max(...matches.map(m => m.count));
    const countWidth = String(maxCount).length;

    for (const m of matches) {
      const countStr = String(m.count).padStart(countWidth);
      lines.push(`  ${countStr}   ${m.value}`);
    }
  }

  return lines.join("\n");
}
