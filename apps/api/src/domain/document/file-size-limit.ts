import { FileTooLargeError } from './file-too-large.error';

export class FileSizeLimit {
  static readonly MAX_BYTES = 5 * 1024 * 1024;

  static check(sizeInBytes: number): void {
    if (sizeInBytes > FileSizeLimit.MAX_BYTES) {
      throw new FileTooLargeError();
    }
  }
}
