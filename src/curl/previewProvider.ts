import { PreviewContentProvider } from "../shared/previewProviderBase";

export class CurlPreviewContentProvider extends PreviewContentProvider {
  static readonly scheme = "devtext-curl";

  protected get scheme(): string {
    return CurlPreviewContentProvider.scheme;
  }

  protected get fileExtension(): string {
    return "curl";
  }
}
