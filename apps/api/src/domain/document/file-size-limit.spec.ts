import { FileSizeLimit } from './file-size-limit';
import { FileTooLargeError } from './file-too-large.error';

describe('FileSizeLimit', () => {
  it('aceita arquivo de 2MB', () => {
    expect(() => FileSizeLimit.check(2 * 1024 * 1024)).not.toThrow();
  });

  it('aceita arquivo com exatamente 5MB', () => {
    expect(() => FileSizeLimit.check(FileSizeLimit.MAX_BYTES)).not.toThrow();
  });

  it('recusa arquivo 1 byte acima de 5MB', () => {
    expect(() => FileSizeLimit.check(FileSizeLimit.MAX_BYTES + 1)).toThrow(
      FileTooLargeError,
    );
  });

  it('recusa arquivo de 8MB', () => {
    expect(() => FileSizeLimit.check(8 * 1024 * 1024)).toThrow(
      FileTooLargeError,
    );
  });
});
