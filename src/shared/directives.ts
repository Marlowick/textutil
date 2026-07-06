export interface ParsedDirective {
  /** Display name of the directive. */
  name: string;
  /** Body of the directive (expression or pattern). */
  body: string;
  /** 0-indexed line number where the directive starts. */
  line: number;
  /** Original text of the directive. */
  raw: string;
}

interface DirectivePatterns {
  singleLine: RegExp;
  blockStart: RegExp;
  blockEnd: RegExp;
}

/**
 * Parse single-line and block-comment directives of the form:
 *
 *   // devtext:<kind> <Name> => <body>
 *   /* devtext:<kind> <Name> => <body>
 *    * continued...
 *    * /
 */
export function parseDirectives(
  text: string,
  patterns: DirectivePatterns
): ParsedDirective[] {
  const directives: ParsedDirective[] = [];
  const lines = text.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();

    const singleMatch = trimmed.match(patterns.singleLine);
    if (singleMatch) {
      directives.push({
        name: singleMatch[1].trim(),
        body: singleMatch[2].trim(),
        line: i,
        raw: trimmed
      });
      continue;
    }

    const blockMatch = trimmed.match(patterns.blockStart);
    if (blockMatch) {
      const name = blockMatch[1].trim();
      const rawLines = [lines[i]];
      const bodyLines: string[] = [];

      const leadingExpr = blockMatch[2].trim();
      if (leadingExpr) {
        bodyLines.push(leadingExpr);
      }

      let j = i + 1;
      while (j < lines.length && !patterns.blockEnd.test(lines[j].trim())) {
        const raw = lines[j];
        rawLines.push(raw);

        // Strip leading block-comment formatting: "* " prefix
        const unstyled = raw.replace(/^\s*\*\s?/, "");
        bodyLines.push(unstyled);
        j++;
      }

      if (j < lines.length) {
        rawLines.push(lines[j]); // closing */
      }

      directives.push({
        name,
        body: bodyLines.join("\n").trim(),
        line: i,
        raw: rawLines.join("\n")
      });

      i = j;
    }
  }

  return directives;
}
