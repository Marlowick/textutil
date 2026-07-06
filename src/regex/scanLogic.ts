export interface RegexMatch {
  value: string;
  count: number;
}

export interface ScanResult {
  byCount: RegexMatch[];
  byName: RegexMatch[];
  uniqueCount: number;
  totalMatches: number;
}

/**
 * Synchronous regex scan. This can be CPU-bound and should only be invoked from
 * a worker thread when running on user-provided input.
 */
export function scanRegexSync(text: string, pattern: string, flags = "gu"): ScanResult {
  const effectiveFlags = flags.includes("g") ? flags : flags + "g";

  let regex: RegExp;
  try {
    regex = new RegExp(pattern, effectiveFlags);
  } catch {
    throw new Error(`Invalid regular expression: ${pattern}`);
  }

  const counter = new Map<string, number>();
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const key = match[0];
    counter.set(key, (counter.get(key) ?? 0) + 1);

    // Avoid infinite loop on zero-width matches (e.g. ^$, \d*, lookahead).
    if (key.length === 0) {
      regex.lastIndex++;
    }
  }

  const entries: RegexMatch[] = [];
  for (const [value, count] of counter) {
    entries.push({ value, count });
  }

  const byCount = [...entries].sort(
    (a, b) => b.count - a.count || a.value.localeCompare(b.value)
  );
  const byName = [...entries].sort((a, b) => a.value.localeCompare(b.value));

  return {
    byCount,
    byName,
    uniqueCount: entries.length,
    totalMatches: entries.reduce((sum, e) => sum + e.count, 0)
  };
}
