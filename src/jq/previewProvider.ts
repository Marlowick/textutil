import { PreviewContentProvider } from "../shared/previewProviderBase";

export class JqPreviewContentProvider extends PreviewContentProvider {
  static readonly scheme = "devtext-jq";

  protected get scheme(): string {
    return JqPreviewContentProvider.scheme;
  }

  protected get fileExtension(): string {
    return "jq";
  }
}
