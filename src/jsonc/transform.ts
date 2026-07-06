import {
  applyEdits,
  createScanner,
  format,
  parse,
  ParseError,
  SyntaxKind
} from "jsonc-parser";

export type TransformResult =
  | { ok: true; text: string }
  | { ok: false; errors: ParseError[] };

export type ParseResult =
  | { ok: true; value: unknown }
  | { ok: false; errors: ParseError[] };

export interface FormatJsoncOptions {
  tabSize: number;
  insertSpaces: boolean;
  eol: string;
}

export interface MinifyJsoncOptions {
  eol: string;
}

export function formatJsoncText(
  text: string,
  options: FormatJsoncOptions
): TransformResult {
  const validation = parseJsoncText(text);
  if (!validation.ok) {
    return { ok: false, errors: validation.errors };
  }

  const edits = format(
    text,
    undefined,
    {
      tabSize: options.tabSize,
      insertSpaces: options.insertSpaces,
      eol: options.eol,
      keepLines: false
    }
  );

  return { ok: true, text: applyEdits(text, edits) };
}

export function minifyJsoncText(
  text: string,
  options: MinifyJsoncOptions
): TransformResult {
  const validation = parseJsoncText(text);
  if (!validation.ok) {
    return { ok: false, errors: validation.errors };
  }

  const rootRange = findJsonRootRange(text);
  if (!rootRange) {
    return { ok: true, text };
  }

  const prefix = text.slice(0, rootRange.start);
  const rootText = text.slice(rootRange.start, rootRange.end);
  const suffix = text.slice(rootRange.end);

  return {
    ok: true,
    text: prefix + minifyJsoncRootText(rootText, options) + suffix
  };
}

export function parseJsoncText(text: string): ParseResult {
  const errors: ParseError[] = [];
  const value = parse(text, errors, {
    allowTrailingComma: true,
    disallowComments: false
  });

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, value };
}

function minifyJsoncRootText(
  text: string,
  options: MinifyJsoncOptions
): string {
  const scanner = createScanner(text, false);
  const chunks: string[] = [];
  let needsLineBreak = false;

  while (true) {
    const token = scanner.scan();

    if (token === SyntaxKind.EOF) {
      break;
    }

    if (token === SyntaxKind.Trivia || token === SyntaxKind.LineBreakTrivia) {
      continue;
    }

    const raw = text.slice(
      scanner.getTokenOffset(),
      scanner.getTokenOffset() + scanner.getTokenLength()
    );

    if (token === SyntaxKind.LineCommentTrivia) {
      if (needsSpaceBeforeLineComment(chunks)) {
        chunks.push(" ");
      }
      chunks.push(raw.trimEnd());
      needsLineBreak = true;
      continue;
    }

    if (needsLineBreak) {
      trimTrailingSpaces(chunks);
      chunks.push(options.eol);
      needsLineBreak = false;
    }

    if (token === SyntaxKind.BlockCommentTrivia) {
      chunks.push(raw);
      continue;
    }

    chunks.push(raw);
  }

  return chunks.join("");
}

interface JsonRootRange {
  start: number;
  end: number;
}

function findJsonRootRange(text: string): JsonRootRange | undefined {
  const scanner = createScanner(text, false);

  while (true) {
    const token = scanner.scan();

    if (token === SyntaxKind.EOF) {
      return undefined;
    }

    if (isTriviaToken(token)) {
      continue;
    }

    const start = scanner.getTokenOffset();
    if (
      token === SyntaxKind.OpenBraceToken ||
      token === SyntaxKind.OpenBracketToken
    ) {
      return findStructuredRootEnd(text, start);
    }

    return {
      start,
      end: start + scanner.getTokenLength()
    };
  }
}

function findStructuredRootEnd(text: string, start: number): JsonRootRange {
  const scanner = createScanner(text, false);
  scanner.setPosition(start);

  let depth = 0;

  while (true) {
    const token = scanner.scan();

    if (token === SyntaxKind.EOF) {
      return { start, end: text.length };
    }

    if (
      token === SyntaxKind.OpenBraceToken ||
      token === SyntaxKind.OpenBracketToken
    ) {
      depth++;
    } else if (
      token === SyntaxKind.CloseBraceToken ||
      token === SyntaxKind.CloseBracketToken
    ) {
      depth--;
      if (depth === 0) {
        return {
          start,
          end: scanner.getTokenOffset() + scanner.getTokenLength()
        };
      }
    }
  }
}

function isTriviaToken(token: SyntaxKind): boolean {
  return (
    token === SyntaxKind.Trivia ||
    token === SyntaxKind.LineBreakTrivia ||
    token === SyntaxKind.LineCommentTrivia ||
    token === SyntaxKind.BlockCommentTrivia
  );
}

function needsSpaceBeforeLineComment(chunks: string[]): boolean {
  if (chunks.length === 0) {
    return false;
  }

  const last = chunks[chunks.length - 1];
  return last.length > 0 && !last.endsWith(" ") && !last.endsWith("\n");
}

function trimTrailingSpaces(chunks: string[]): void {
  while (chunks.length > 0) {
    const last = chunks[chunks.length - 1];
    const trimmed = last.replace(/[ \t]+$/u, "");

    if (trimmed.length > 0) {
      chunks[chunks.length - 1] = trimmed;
      return;
    }

    chunks.pop();
  }
}
