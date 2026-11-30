import { DocumentFormat } from './document-format';

export abstract class DocumentTextExtractor {
  abstract extract(format: DocumentFormat, content: Buffer): Promise<string>;
}
