export interface ConfiguredJqCommand {
  name?: string;
  expression?: string;
}

export interface NormalizedJqCommand {
  name: string;
  expression: string;
}

function isValidConfiguredCommand(
  c: ConfiguredJqCommand
): c is { name: string; expression: string } {
  return (
    typeof c.name === "string" &&
    typeof c.expression === "string" &&
    c.name.length > 0 &&
    c.expression.length > 0
  );
}

export function normalizeConfiguredJqCommands(
  commands: ConfiguredJqCommand[]
): NormalizedJqCommand[] {
  return commands.filter(isValidConfiguredCommand).map(c => ({
    name: c.name,
    expression: c.expression
  }));
}
