import * as vscode from "vscode";
import {
  ConfiguredJqCommand,
  NormalizedJqCommand,
  normalizeConfiguredJqCommands
} from "./jqCommands";

export { ConfiguredJqCommand, NormalizedJqCommand };

export function getConfiguredJqCommands(): NormalizedJqCommand[] {
  const config = vscode.workspace.getConfiguration("devtext.jq");
  const commands = config.get<ConfiguredJqCommand[]>("commands", []);
  return normalizeConfiguredJqCommands(commands);
}
