import { execFileSync } from "child_process";

export function evaluateJq(input: unknown, expression: string): unknown {
  const json = JSON.stringify(input ?? null);


  let stdout: string;
  try {
    // IMPORTANT: execFileSync with array args avoids shell injection.
    // DO NOT switch to execSync or add shell: true — expression is unsanitized
    // and would become a critical RCE vector.
    stdout = execFileSync("jq", ["-c", expression], {
      input: json,
      encoding: "utf-8",
      maxBuffer: 10 * 1024 * 1024
    });
  } catch (err: unknown) {
    const childErr = err as NodeJS.ErrnoException & { stderr?: string };

    if (childErr.code === "ENOENT") {
      throw new Error(
        "jq is not installed. Install it from https://jqlang.github.io/jq/download/"
      );
    }

    const stderr = childErr.stderr?.trim() || childErr.message;
    throw new Error(stderr);
  }

  return parseJqOutput(stdout);
}

function parseJqOutput(output: string): unknown {
  const lines = output
    .trim()
    .split("\n")
    .filter(line => line.length > 0);

  if (lines.length === 0) {
    return null;
  }

  const values: unknown[] = [];
  for (const line of lines) {
    try {
      values.push(JSON.parse(line));
    } catch {
      throw new Error(
        `jq output is not valid JSON on this line:\n${line}`
      );
    }
  }

  return values.length === 1 ? values[0] : values;
}
