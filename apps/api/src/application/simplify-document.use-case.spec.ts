import { SimplificationResponse } from '@simplify/shared';
import { DocumentFormat } from '../domain/document/document-format';
import { DocumentTextExtractor } from '../domain/document/document-text-extractor';
import { FileSizeLimit } from '../domain/document/file-size-limit';
import { FileTooLargeError } from '../domain/document/file-too-large.error';
import { TextExtractionError } from '../domain/document/text-extraction.error';
import { UnsupportedFormatError } from '../domain/document/unsupported-format.error';
import { SimplifyDocumentUseCase } from './simplify-document.use-case';
import { SimplifyTextUseCase } from './simplify-text.use-case';

describe('SimplifyDocumentUseCase', () => {
  const content = Buffer.from('bytes do arquivo');
  const response = { marker: 'resposta' } as unknown as SimplificationResponse;

  let extractor: { extract: jest.Mock };
  let simplifyText: { execute: jest.Mock };
  let useCase: SimplifyDocumentUseCase;

  beforeEach(() => {
    extractor = { extract: jest.fn().mockResolvedValue('texto extraído') };
    simplifyText = { execute: jest.fn().mockResolvedValue(response) };
    useCase = new SimplifyDocumentUseCase(
      extractor as DocumentTextExtractor,
      simplifyText as unknown as SimplifyTextUseCase,
    );
  });

  it('extrai o texto e repassa para a simplificação', async () => {
    const result = await useCase.execute({ fileName: 'contrato.pdf', content });

    expect(simplifyText.execute).toHaveBeenCalledWith('texto extraído');
    expect(result).toBe(response);
  });

  it('envia ao extrator o formato detectado pelo nome do arquivo', async () => {
    await useCase.execute({ fileName: 'Peticao.DOCX', content });

    expect(extractor.extract).toHaveBeenCalledWith(
      DocumentFormat.DOCX,
      content,
    );
  });

  it('recusa formato não suportado sem extrair nada', async () => {
    await expect(
      useCase.execute({ fileName: 'planilha.xlsx', content }),
    ).rejects.toBeInstanceOf(UnsupportedFormatError);
    expect(extractor.extract).not.toHaveBeenCalled();
  });

  it('recusa arquivo acima de 5MB sem extrair nada', async () => {
    const bigContent = Buffer.alloc(FileSizeLimit.MAX_BYTES + 1);

    await expect(
      useCase.execute({ fileName: 'contrato.pdf', content: bigContent }),
    ).rejects.toBeInstanceOf(FileTooLargeError);
    expect(extractor.extract).not.toHaveBeenCalled();
  });

  it('não chama a simplificação quando a extração falha', async () => {
    extractor.extract.mockRejectedValue(new TextExtractionError());

    await expect(
      useCase.execute({ fileName: 'escaneado.pdf', content }),
    ).rejects.toBeInstanceOf(TextExtractionError);
    expect(simplifyText.execute).not.toHaveBeenCalled();
  });
});
