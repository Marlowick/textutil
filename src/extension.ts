import * as vscode from "vscode";
import { formatJsonCommand } from "./commands/formatJson";
import { minifyJsonCommand } from "./commands/minifyJson";
import { openTreeViewCommand } from "./commands/openTreeView";
import { renderJsonAsPlantUmlCommand } from "./commands/plantUmlJson";
import { runJqCommand } from "./commands/jq";
import { runRegexCommand } from "./commands/regex";
import { generatePasswordCommand } from "./commands/passwordGenerator";
import {
  timestampToDateCommand,
  dateToTimestampCommand,
  base64EncodeCommand,
  base64DecodeCommand,
  urlEncodeCommand,
  urlDecodeCommand,
  urlParseCommand,
  urlBuildCommand,
  unescapeJsonStringCommand,
  escapeJsonStringCommand
} from "./commands/textUtils";
import { TreePreviewContentProvider } from "./jsonc/treePreviewProvider";
import { JqPreviewContentProvider } from "./jq/previewProvider";
import { RegexPreviewContentProvider } from "./regex/previewProvider";
import {
  DiffContentProvider,
  selectForCompareCommand,
  compareWithSelectedCommand,
  compareWithSelectedJsonCommand,
  compareWithSelectedUrlCommand
} from "./commands/diff";
import { CurlPreviewContentProvider } from "./curl/previewProvider";
import { compareWithSelectedCurlCommand, runCurlCommand } from "./commands/curl";

export function activate(context: vscode.ExtensionContext): void {
  const treePreviewProvider = new TreePreviewContentProvider();
  const jqPreviewProvider = new JqPreviewContentProvider();
  const regexPreviewProvider = new RegexPreviewContentProvider();
  const diffContentProvider = new DiffContentProvider();
  const curlPreviewProvider = new CurlPreviewContentProvider();

  context.subscriptions.push(
    vscode.workspace.registerTextDocumentContentProvider(
      TreePreviewContentProvider.scheme,
      treePreviewProvider
    ),
    vscode.workspace.registerTextDocumentContentProvider(
      JqPreviewContentProvider.scheme,
      jqPreviewProvider
    ),
    vscode.workspace.registerTextDocumentContentProvider(
      RegexPreviewContentProvider.scheme,
      regexPreviewProvider
    ),
    vscode.workspace.registerTextDocumentContentProvider(
      DiffContentProvider.scheme,
      diffContentProvider
    ),
    vscode.workspace.registerTextDocumentContentProvider(
      CurlPreviewContentProvider.scheme,
      curlPreviewProvider
    ),
    vscode.commands.registerCommand("devtext.noop", () => undefined),
    vscode.commands.registerCommand("devtext.formatJson", (uri?: vscode.Uri) =>
      formatJsonCommand(uri)
    ),
    vscode.commands.registerCommand("devtext.minifyJson", (uri?: vscode.Uri) =>
      minifyJsonCommand(uri)
    ),
    vscode.commands.registerCommand("devtext.openTreeView", (uri?: vscode.Uri) =>
      openTreeViewCommand(treePreviewProvider, uri)
    ),
    vscode.commands.registerCommand("devtext.renderJsonAsPlantUml", (uri?: vscode.Uri) =>
      renderJsonAsPlantUmlCommand(uri)
    ),
    vscode.commands.registerCommand("devtext.runJq", () =>
      runJqCommand(jqPreviewProvider)
    ),
    vscode.commands.registerCommand("devtext.runRegex", () =>
      runRegexCommand(regexPreviewProvider)
    ),
    vscode.commands.registerCommand("devtext.generatePassword", () =>
      generatePasswordCommand()
    ),
    vscode.commands.registerCommand("devtext.timestampToDate", () =>
      timestampToDateCommand()
    ),
    vscode.commands.registerCommand("devtext.dateToTimestamp", () =>
      dateToTimestampCommand()
    ),
    vscode.commands.registerCommand("devtext.base64Encode", () =>
      base64EncodeCommand()
    ),
    vscode.commands.registerCommand("devtext.base64Decode", () =>
      base64DecodeCommand()
    ),
    vscode.commands.registerCommand("devtext.urlEncode", () =>
      urlEncodeCommand()
    ),
    vscode.commands.registerCommand("devtext.urlDecode", () =>
      urlDecodeCommand()
    ),
    vscode.commands.registerCommand("devtext.urlParse", () =>
      urlParseCommand()
    ),
    vscode.commands.registerCommand("devtext.urlBuild", () =>
      urlBuildCommand()
    ),
    vscode.commands.registerCommand("devtext.unescapeJsonString", () =>
      unescapeJsonStringCommand()
    ),
    vscode.commands.registerCommand("devtext.escapeJsonString", () =>
      escapeJsonStringCommand()
    ),
    vscode.commands.registerCommand("devtext.selectForCompare", () =>
      selectForCompareCommand()
    ),
    vscode.commands.registerCommand("devtext.compareWithSelected", () =>
      compareWithSelectedCommand(diffContentProvider)
    ),
    vscode.commands.registerCommand("devtext.compareWithSelectedJson", () =>
      compareWithSelectedJsonCommand(diffContentProvider)
    ),
    vscode.commands.registerCommand("devtext.compareWithSelectedUrl", () =>
      compareWithSelectedUrlCommand(diffContentProvider)
    ),
    vscode.commands.registerCommand("devtext.compareWithSelectedCurl", () =>
      compareWithSelectedCurlCommand(diffContentProvider)
    ),
    vscode.commands.registerCommand("devtext.runCurl", () =>
      runCurlCommand(curlPreviewProvider)
    )
  );
}

export function deactivate(): void {
  // No resources need explicit disposal outside context subscriptions.
}
