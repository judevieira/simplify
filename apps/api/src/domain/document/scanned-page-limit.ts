import { TooManyScannedPagesError } from './too-many-scanned-pages.error';

export class ScannedPageLimit {
  static readonly MAX_PAGES = 20;

  static check(scannedPages: number): void {
    if (scannedPages > ScannedPageLimit.MAX_PAGES) {
      throw new TooManyScannedPagesError(ScannedPageLimit.MAX_PAGES);
    }
  }
}
