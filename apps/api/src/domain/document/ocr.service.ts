export abstract class OcrService {
  abstract recognize(image: Buffer): Promise<string>;
}
