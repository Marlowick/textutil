import { PreviewContentProvider } from "../shared/previewProviderBase";

export class TreePreviewContentProvider extends PreviewContentProvider {
  static readonly scheme = "devtext-tree";

  protected get scheme(): string {
    return TreePreviewContentProvider.scheme;
  }

  protected get fileExtension(): string {
    return "tree";
  }
}
