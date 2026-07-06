import * as vscode from "vscode";

export abstract class PreviewContentProvider
  implements vscode.TextDocumentContentProvider
{
  private readonly previews = new Map<string, string>();
  private sequence = 0;

  protected abstract get scheme(): string;
  protected abstract get fileExtension(): string;

  /**
   * Maximum number of previews to keep in memory. Older previews are evicted
   * once the limit is exceeded to avoid unbounded growth.
   */
  protected get maxPreviews(): number {
    return 20;
  }

  setPreview(sourceUri: vscode.Uri, content: string): vscode.Uri {
    const id = `${Date.now()}-${this.sequence++}`;
    const uri = vscode.Uri.from({
      scheme: this.scheme,
      path: `/preview/${id}.${this.fileExtension}`,
      query: encodeURIComponent(sourceUri.toString())
    });

    this.previews.set(uri.toString(), content);
    this.trimPreviews();
    return uri;
  }

  provideTextDocumentContent(uri: vscode.Uri): string {
    return this.previews.get(uri.toString()) ?? "";
  }

  private trimPreviews(): void {
    while (this.previews.size > this.maxPreviews) {
      const firstKey = this.previews.keys().next().value as string | undefined;
      if (firstKey === undefined) {
        break;
      }
      this.previews.delete(firstKey);
    }
  }
}
