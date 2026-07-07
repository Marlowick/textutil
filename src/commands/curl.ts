import * as vscode from "vscode";
import type { CurlPreviewContentProvider } from "../curl/previewProvider";
import { parseCurl, type CurlRequest } from "../shared/curlParser";
import { getSelectedText } from "./utils";
import { DiffContentProvider, getCompareSelection, getNextId } from "./diff";

// ── Types ────────────────────────────────────────────────────────────────────

interface CurlResponse {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
}

// ── Executor ─────────────────────────────────────────────────────────────────

export async function executeCurl(req: CurlRequest): Promise<{
  request: CurlRequest;
  response: CurlResponse | null;
  error: string | null;
  elapsed: number;
}> {
  const startTime = Date.now();
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  try {
    const fetchHeaders = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      fetchHeaders.set(key, value);
    }

    const controller = new AbortController();
    timeoutId = setTimeout(() => controller.abort(), 30000);

    const init: RequestInit = {
      method: req.method,
      headers: fetchHeaders,
      signal: controller.signal
    };

    if (req.body !== undefined && req.method !== "GET" && req.method !== "HEAD") {
      init.body = req.body;
    }

    const res = await fetch(req.url, init);

    const resHeaders: Record<string, string> = {};
    res.headers.forEach((value, key) => {
      resHeaders[key] = value;
    });

    const resBody = await res.text();
    const elapsed = Date.now() - startTime;

    return {
      request: req,
      response: {
        status: res.status,
        statusText: res.statusText,
        headers: resHeaders,
        body: resBody
      },
      error: null,
      elapsed
    };
  } catch (err: unknown) {
    const message =
      err instanceof DOMException && err.name === "AbortError"
        ? "Request timed out after 30 seconds."
        : err instanceof Error
          ? err.message
          : String(err);

    return {
      request: req,
      response: null,
      error: message,
      elapsed: Date.now() - startTime
    };
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}

// ── Formatter ────────────────────────────────────────────────────────────────

function formatHeaders(headers: Record<string, string>): string {
  const entries = Object.entries(headers);
  if (entries.length === 0) {
    return "  (none)";
  }
  return entries.map(([k, v]) => `  ${k}: ${v}`).join("\n");
}

export function formatCurlOutput(
  req: CurlRequest,
  res: CurlResponse | null,
  error: string | null,
  elapsed: number
): string {
  const outer = "═".repeat(72);
  const sep = "─".repeat(72);

  const lines: string[] = [];
  lines.push(outer);
  lines.push("cURL Request");
  lines.push(sep);
  lines.push(`Method: ${req.method}`);
  lines.push(`URL:    ${req.url}`);
  lines.push("Headers:");
  lines.push(formatHeaders(req.headers));
  if (req.body !== undefined) {
    lines.push("Body:");
    lines.push(req.body);
  }
  lines.push(outer);
  lines.push("");

  if (error) {
    lines.push(sep);
    lines.push("Error");
    lines.push(sep);
    lines.push(error);
    lines.push(outer);
  } else if (res) {
    lines.push(sep);
    lines.push(`Response (${elapsed}ms)`);
    lines.push(sep);
    lines.push(`Status: ${res.status} ${res.statusText}`);
    lines.push("Headers:");
    lines.push(formatHeaders(res.headers));
    lines.push("Body:");
    lines.push(res.body);
    lines.push(outer);
  }

  return lines.join("\n");
}

// ── Command ──────────────────────────────────────────────────────────────────

export async function runCurlCommand(
  provider: CurlPreviewContentProvider
): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    void vscode.window.showErrorMessage("No active editor.");
    return;
  }

  const text = editor.document.getText(
    editor.selection.isEmpty
      ? new vscode.Range(
          editor.document.positionAt(0),
          editor.document.positionAt(editor.document.getText().length)
        )
      : editor.selection
  );

  const trimmed = text.trim();
  if (trimmed.length === 0) {
    void vscode.window.showErrorMessage("No cURL command selected.");
    return;
  }

  let request: CurlRequest;
  try {
    request = parseCurl(trimmed);
  } catch (err: unknown) {
    void vscode.window.showErrorMessage(
      `Failed to parse cURL command: ${err instanceof Error ? err.message : String(err)}`
    );
    return;
  }

  if (!request.url) {
    void vscode.window.showErrorMessage("No URL found in cURL command.");
    return;
  }

  const urlPreview =
    request.url.length > 60
      ? request.url.slice(0, 57) + "..."
      : request.url;

  const confirmed = await vscode.window.showWarningMessage(
    `Execute ${request.method} ${urlPreview}?`,
    { modal: true },
    "Execute"
  );

  if (confirmed !== "Execute") {
    return;
  }

  const { response, error, elapsed } = await executeCurl(request);
  const preview = formatCurlOutput(request, response, error, elapsed);

  const previewUri = provider.setPreview(
    editor.document.uri,
    preview
  );
  const previewDocument = await vscode.workspace.openTextDocument(previewUri);
  await vscode.languages.setTextDocumentLanguage(previewDocument, "plaintext");
  await vscode.window.showTextDocument(previewDocument, {
    viewColumn: vscode.ViewColumn.Beside,
    preview: true
  });
}

// ── Diff Command ─────────────────────────────────────────────────────────────

export async function compareWithSelectedCurlCommand(
  provider: DiffContentProvider
): Promise<void> {
  const stored = getCompareSelection();
  if (!stored) {
    void vscode.window.showErrorMessage(
      "No text selected for compare. Use 'Select for Compare' first."
    );
    return;
  }

  const current = getSelectedText();
  if (current === undefined) {
    void vscode.window.showErrorMessage("No text selected.");
    return;
  }

  let leftReq: CurlRequest;
  let rightReq: CurlRequest;
  try {
    leftReq = parseCurl(stored.text);
  } catch (err: unknown) {
    void vscode.window.showErrorMessage(
      `Failed to parse stored cURL: ${err instanceof Error ? err.message : String(err)}`
    );
    return;
  }
  try {
    rightReq = parseCurl(current);
  } catch (err: unknown) {
    void vscode.window.showErrorMessage(
      `Failed to parse current cURL: ${err instanceof Error ? err.message : String(err)}`
    );
    return;
  }

  if (!leftReq.url || !rightReq.url) {
    void vscode.window.showErrorMessage("Both cURL commands must include a URL.");
    return;
  }

  const leftUrlPreview = leftReq.url.length > 40
    ? leftReq.url.slice(0, 37) + "..."
    : leftReq.url;
  const rightUrlPreview = rightReq.url.length > 40
    ? rightReq.url.slice(0, 37) + "..."
    : rightReq.url;

  const confirmed = await vscode.window.showWarningMessage(
    `Execute ${leftReq.method} ${leftUrlPreview} vs ${rightReq.method} ${rightUrlPreview}?`,
    { modal: true },
    "Execute"
  );

  if (confirmed !== "Execute") {
    return;
  }

  const [leftResult, rightResult] = await Promise.all([
    executeCurl(leftReq),
    executeCurl(rightReq)
  ]);

  const leftPreview = formatCurlOutput(
    leftReq, leftResult.response, leftResult.error, leftResult.elapsed
  );
  const rightPreview = formatCurlOutput(
    rightReq, rightResult.response, rightResult.error, rightResult.elapsed
  );

  const id = getNextId();
  const leftUri = provider.setContent(id, "left", leftPreview, "txt");
  const rightUri = provider.setContent(id, "right", rightPreview, "txt");

  await vscode.commands.executeCommand(
    "vscode.diff",
    leftUri,
    rightUri,
    "Diff (cURL)"
  );
}
