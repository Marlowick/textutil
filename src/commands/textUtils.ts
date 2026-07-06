import { Buffer } from "node:buffer";
import * as vscode from "vscode";
import { UrlParts, parseUrlToJson, buildUrlFromJson } from "./urlUtils";

interface EditorText {
  editor: vscode.TextEditor;
  text: string;
  range: vscode.Range;
}

function getEditorText(): EditorText | undefined {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    void vscode.window.showErrorMessage("No active editor.");
    return undefined;
  }

  if (editor.selection.isEmpty) {
    const document = editor.document;
    const fullRange = new vscode.Range(
      document.positionAt(0),
      document.positionAt(document.getText().length)
    );
    return { editor, text: document.getText(), range: fullRange };
  }

  return {
    editor,
    text: editor.document.getText(editor.selection),
    range: editor.selection
  };
}

async function replaceText(
  editor: vscode.TextEditor,
  range: vscode.Range,
  nextText: string
): Promise<void> {
  await editor.edit(editBuilder => {
    editBuilder.replace(range, nextText);
  });
}

function pad(n: number): string {
  return n.toString().padStart(2, "0");
}

function formatDate(date: Date): string {
  return [
    date.getFullYear(),
    "-",
    pad(date.getMonth() + 1),
    "-",
    pad(date.getDate()),
    " ",
    pad(date.getHours()),
    ":",
    pad(date.getMinutes()),
    ":",
    pad(date.getSeconds())
  ].join("");
}

export async function timestampToDateCommand(): Promise<void> {
  const target = getEditorText();
  if (!target) {
    return;
  }

  const trimmed = target.text.trim();
  const timestamp = parseInt(trimmed, 10);
  if (isNaN(timestamp) || !/^-?\d+$/.test(trimmed)) {
    void vscode.window.showErrorMessage("Invalid Unix timestamp (seconds).");
    return;
  }

  const date = new Date(timestamp * 1000);
  if (isNaN(date.getTime())) {
    void vscode.window.showErrorMessage("Invalid Unix timestamp.");
    return;
  }

  await replaceText(target.editor, target.range, formatDate(date));
}

export async function dateToTimestampCommand(): Promise<void> {
  const target = getEditorText();
  if (!target) {
    return;
  }

  const trimmed = target.text.trim();
  const parsed = Date.parse(trimmed);
  if (isNaN(parsed)) {
    void vscode.window.showErrorMessage(
      "Invalid date string. Try formats like '2024-05-26' or '2024-05-26 08:30:00'."
    );
    return;
  }

  const seconds = Math.floor(parsed / 1000);
  await replaceText(target.editor, target.range, seconds.toString());
}

export async function base64EncodeCommand(): Promise<void> {
  const target = getEditorText();
  if (!target) {
    return;
  }

  const encoded = Buffer.from(target.text, "utf-8").toString("base64");
  await replaceText(target.editor, target.range, encoded);
}

export async function base64DecodeCommand(): Promise<void> {
  const target = getEditorText();
  if (!target) {
    return;
  }

  const trimmed = target.text.trim();
  if (trimmed.length === 0) {
    await replaceText(target.editor, target.range, "");
    return;
  }

  // Validate input is well-formed Base64 before decoding.
  // Buffer.from silently ignores invalid characters, so we must check explicitly.
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(trimmed)) {
    void vscode.window.showErrorMessage("Invalid Base64 input.");
    return;
  }

  const decoded = Buffer.from(trimmed, "base64").toString("utf-8");
  await replaceText(target.editor, target.range, decoded);
}

export async function urlEncodeCommand(): Promise<void> {
  const target = getEditorText();
  if (!target) {
    return;
  }

  const encoded = encodeURIComponent(target.text);
  await replaceText(target.editor, target.range, encoded);
}

export async function unescapeJsonStringCommand(): Promise<void> {
  const target = getEditorText();
  if (!target) {
    return;
  }

  const trimmed = target.text.trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    void vscode.window.showErrorMessage("Invalid JSON string.");
    return;
  }

  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      // Not nested JSON — use the string value as-is
    }
  }

  const output =
    typeof parsed === "string"
      ? parsed
      : JSON.stringify(parsed, null, 2);

  await replaceText(target.editor, target.range, output);
}

export async function escapeJsonStringCommand(): Promise<void> {
  const target = getEditorText();
  if (!target) {
    return;
  }

  const trimmed = target.text.trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    void vscode.window.showErrorMessage("Invalid JSON input.");
    return;
  }

  const inner = JSON.stringify(parsed);
  const escaped = JSON.stringify(inner);
  await replaceText(target.editor, target.range, escaped);
}

export async function urlDecodeCommand(): Promise<void> {
  const target = getEditorText();
  if (!target) {
    return;
  }

  try {
    const decoded = decodeURIComponent(target.text.trim());
    await replaceText(target.editor, target.range, decoded);
  } catch {
    void vscode.window.showErrorMessage("Invalid URL-encoded input.");
  }
}


export async function urlParseCommand(): Promise<void> {
  const target = getEditorText();
  if (!target) {
    return;
  }

  const trimmed = target.text.trim();
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    void vscode.window.showErrorMessage("Invalid URL.");
    return;
  }

  const parts = parseUrlToJson(trimmed);
  await replaceText(target.editor, target.range, JSON.stringify(parts, null, 2));
}

export async function urlBuildCommand(): Promise<void> {
  const target = getEditorText();
  if (!target) {
    return;
  }

  let data: UrlParts;
  try {
    data = JSON.parse(target.text.trim());
  } catch {
    void vscode.window.showErrorMessage("Invalid JSON input.");
    return;
  }

  if (!data.protocol || !data.hostname) {
    void vscode.window.showErrorMessage("JSON must include 'protocol' and 'hostname' fields.");
    return;
  }

  try {
    const url = buildUrlFromJson(data);
    await replaceText(target.editor, target.range, url);
  } catch {
    void vscode.window.showErrorMessage("Failed to build URL from provided JSON.");
  }
}
