import * as vscode from "vscode";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { parseJsoncText } from "../jsonc/transform";
import { buildPlantUmlJsonSource } from "../shared/plantUmlJson";

const execFileAsync = promisify(execFile);

let panel: vscode.WebviewPanel | undefined;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function showPlantUmlWebview(
  sourceUri: vscode.Uri,
  svg: string,
  plantUmlSource: string
): void {
  const title = `PlantUML: ${path.basename(sourceUri.fsPath)}`;

  if (panel) {
    panel.title = title;
    panel.webview.html = getWebviewContent(svg, plantUmlSource);
    panel.reveal(vscode.ViewColumn.Beside);
    return;
  }

  panel = vscode.window.createWebviewPanel(
    "devtext.plantUml",
    title,
    vscode.ViewColumn.Beside,
    { enableScripts: false }
  );

  panel.webview.html = getWebviewContent(svg, plantUmlSource);
  panel.onDidDispose(() => {
    panel = undefined;
  });
}

function getWebviewContent(svg: string, source: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { padding: 16px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
    svg { max-width: 100%; height: auto; }
    pre { background: #f3f3f3; padding: 12px; overflow: auto; border-radius: 4px; }
    details { margin-top: 16px; }
  </style>
</head>
<body>
  <h2>PlantUML JSON Diagram</h2>
  ${svg}
  <details>
    <summary>PlantUML Source</summary>
    <pre>${escapeHtml(source)}</pre>
  </details>
</body>
</html>`;
}

export async function renderJsonAsPlantUmlCommand(
  uri?: vscode.Uri
): Promise<void> {
  const document = uri
    ? await vscode.workspace.openTextDocument(uri)
    : vscode.window.activeTextEditor?.document;

  if (!document) {
    void vscode.window.showErrorMessage("No active JSON/JSONC document.");
    return;
  }

  if (document.languageId !== "json" && document.languageId !== "jsonc") {
    void vscode.window.showErrorMessage(
      "PlantUML JSON rendering only supports JSON/JSONC files."
    );
    return;
  }

  const parseResult = parseJsoncText(document.getText());
  if (!parseResult.ok) {
    const first = parseResult.errors[0];
    const message = first
      ? `Invalid JSONC at offset ${first.offset}: ${first.error}.`
      : "Invalid JSONC.";
    void vscode.window.showErrorMessage(message);
    return;
  }

  const jarPath = vscode.workspace
    .getConfiguration("devtext.plantUml")
    .get<string>("jarPath", "")
    .trim();

  if (!jarPath) {
    void vscode.window.showErrorMessage(
      "Set devtext.plantUml.jarPath to your local plantuml.jar in settings."
    );
    return;
  }

  const source = buildPlantUmlJsonSource(parseResult.value);
  const tmpDir = os.tmpdir();
  const id = `devtext-${Date.now()}`;
  const pumlPath = path.join(tmpDir, `${id}.puml`);
  const svgPath = path.join(tmpDir, `${id}.svg`);

  try {
    await fs.writeFile(pumlPath, source, "utf-8");

    await execFileAsync(
      "java",
      ["-jar", jarPath, "-tsvg", pumlPath],
      { timeout: 30000 }
    );

    const svg = await fs.readFile(svgPath, "utf-8");
    showPlantUmlWebview(document.uri, svg, source);
  } catch (err) {
    const childErr = err as NodeJS.ErrnoException & { stderr?: string };
    const message = childErr.stderr?.trim() || childErr.message || String(err);
    void vscode.window.showErrorMessage(`PlantUML rendering failed: ${message}`);
  } finally {
    await Promise.all([
      fs.unlink(pumlPath).catch(() => undefined),
      fs.unlink(svgPath).catch(() => undefined)
    ]);
  }
}
