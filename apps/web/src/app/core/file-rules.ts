/**
 * Mesmas regras da API (DocumentFormatDetector e FileSizeLimit), checadas no
 * navegador para avisar na hora, sem esperar o envio (RF-03, RF-04).
 */
export const ALLOWED_EXTENSIONS = ['pdf', 'docx', 'jpg', 'jpeg', 'png'];
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

/** Valor para o atributo `accept` do campo de arquivo. */
export const FILE_ACCEPT = ALLOWED_EXTENSIONS.map((extension) => `.${extension}`).join(',');

/** Devolve o motivo da recusa, ou null se o arquivo pode ser enviado. */
export function checkFile(file: File): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED_EXTENSIONS.includes(extension)) {
    return 'Formato de arquivo não suportado. Envie um arquivo PDF, DOCX, JPG ou PNG.';
  }
  if (file.size > MAX_FILE_BYTES) {
    return 'O arquivo passa de 5 MB. Envie um arquivo menor ou cole o texto na caixa.';
  }
  if (file.size === 0) {
    return 'O arquivo está vazio.';
  }
  return null;
}
