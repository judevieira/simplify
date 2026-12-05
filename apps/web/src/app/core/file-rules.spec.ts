import { checkFile, MAX_FILE_BYTES } from './file-rules';

function fileOf(name: string, bytes: number): File {
  const file = new File(['x'], name);
  Object.defineProperty(file, 'size', { value: bytes });
  return file;
}

describe('checkFile', () => {
  it.each(['contrato.pdf', 'contrato.DOCX', 'foto.jpg', 'foto.jpeg', 'print.png'])(
    'aceita %s',
    (name) => expect(checkFile(fileOf(name, 1000))).toBeNull(),
  );

  it.each(['planilha.xlsx', 'texto.txt', 'sem-extensao', 'contrato.doc'])('recusa %s', (name) =>
    expect(checkFile(fileOf(name, 1000))).toContain('Formato de arquivo não suportado'),
  );

  it('aceita exatamente 5 MB e recusa um byte a mais', () => {
    expect(checkFile(fileOf('a.pdf', MAX_FILE_BYTES))).toBeNull();
    expect(checkFile(fileOf('a.pdf', MAX_FILE_BYTES + 1))).toContain('5 MB');
  });

  it('recusa arquivo vazio', () => {
    expect(checkFile(fileOf('a.pdf', 0))).toContain('vazio');
  });
});
