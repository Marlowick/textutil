import { PreviewContentProvider } from "../shared/previewProviderBase";

export class RegexPreviewContentProvider extends PreviewContentProvider {
  static readonly scheme = "devtext-regex";

  protected get scheme(): string {
    return RegexPreviewContentProvider.scheme;
  }

  protected get fileExtension(): string {
    return "regex";
  }
}
