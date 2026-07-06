export function buildJsonTreePreview(value: unknown, sourceName?: string): string {
  const lines: string[] = [];

  if (sourceName) {
    lines.push(`source: ${sourceName}`);
    lines.push("");
  }

  if (isNonEmptyContainer(value)) {
    lines.push("root");
    appendChildren(lines, value, "");
  } else if (isEmptyContainer(value)) {
    lines.push(`root: ${formatContainer(value)}`);
  } else {
    lines.push(`root: ${formatPrimitive(value)}`);
  }

  return lines.join("\n");
}

function appendChildren(lines: string[], value: unknown, prefix: string): void {
  const children = getChildren(value);

  children.forEach((child, index) => {
    const isLast = index === children.length - 1;
    const branch = isLast ? "└─ " : "├─ ";
    const childPrefix = prefix + (isLast ? "   " : "│  ");

    if (isNonEmptyContainer(child.value)) {
      lines.push(`${prefix}${branch}${child.label}`);
      appendChildren(lines, child.value, childPrefix);
    } else if (isEmptyContainer(child.value)) {
      lines.push(
        `${prefix}${branch}${child.label}: ${formatContainer(child.value)}`
      );
    } else {
      lines.push(
        `${prefix}${branch}${child.label}: ${formatPrimitive(child.value)}`
      );
    }
  });
}

interface TreeChild {
  label: string;
  value: unknown;
}

function getChildren(value: unknown): TreeChild[] {
  if (Array.isArray(value)) {
    return value.map((item, index) => ({
      label: `[${index}]`,
      value: item
    }));
  }

  if (isPlainObject(value)) {
    return Object.entries(value).map(([key, item]) => ({
      label: key,
      value: item
    }));
  }

  return [];
}

function isContainer(value: unknown): boolean {
  return Array.isArray(value) || isPlainObject(value);
}

function isNonEmptyContainer(value: unknown): boolean {
  if (Array.isArray(value)) {
    return value.length > 0;
  }

  return isPlainObject(value) && Object.keys(value).length > 0;
}

function isEmptyContainer(value: unknown): boolean {
  return isContainer(value) && !isNonEmptyContainer(value);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function formatPrimitive(value: unknown): string {
  if (value === undefined) {
    return "";
  }

  if (typeof value === "string") {
    return JSON.stringify(value);
  }

  return String(value);
}

function formatContainer(value: unknown): string {
  return Array.isArray(value) ? "[]" : "{}";
}
