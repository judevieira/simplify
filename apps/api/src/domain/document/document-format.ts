import { UnsupportedFormatError } from './unsupported-format.error';

export enum DocumentFormat {
  PDF = 'PDF',
  DOCX = 'DOCX',
  IMAGE = 'IMAGE',
}

const FORMAT_BY_EXTENSION = new Map<string, DocumentFormat>([
  ['pdf', DocumentFormat.PDF],
  ['docx', DocumentFormat.DOCX],
  ['jpg', DocumentFormat.IMAGE],
  ['jpeg', DocumentFormat.IMAGE],
  ['png', DocumentFormat.IMAGE],
]);

export class DocumentFormatDetector {
  static detect(fileName: string): DocumentFormat {
    const extension = fileName.split('.').pop()?.toLowerCase() ?? '';
    const format = FORMAT_BY_EXTENSION.get(extension);
    if (format === undefined) {
      throw new UnsupportedFormatError();
    }
    return format;
  }
}
