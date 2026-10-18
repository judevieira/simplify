import { SimplificationResult } from '@simplify/shared';
import { PrismaTranslationCacheRepository } from '../src/infrastructure/cache/prisma-translation-cache.repository';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';

const TEST_HASH_PREFIX = 'teste-';

const result: SimplificationResult = {
  isJuridico: true,
  citizenTranslation: 'Você deve pagar o aluguel até o dia 5.',
  executiveSummary: 'Contrato de aluguel.',
  actionsAndDeadlines: [
    { description: 'Pagar o aluguel', deadline: 'todo dia 5' },
  ],
  glossary: [{ term: 'Locador', definition: 'Dono do imóvel' }],
};

describe('PrismaTranslationCacheRepository (integração com o banco)', () => {
  let prisma: PrismaService;
  let repository: PrismaTranslationCacheRepository;

  beforeAll(async () => {
    prisma = new PrismaService();
    await prisma.$connect();
    repository = new PrismaTranslationCacheRepository(prisma);
  });

  afterAll(async () => {
    await prisma.translationCache.deleteMany({
      where: { contentHash: { startsWith: TEST_HASH_PREFIX } },
    });
    await prisma.$disconnect();
  });

  it('retorna null quando o hash não existe', async () => {
    expect(
      await repository.findValidByHash(TEST_HASH_PREFIX + 'inexistente'),
    ).toBeNull();
  });

  it('salva e depois encontra pelo hash', async () => {
    const hash = TEST_HASH_PREFIX + 'salvo';

    await repository.save(hash, 'texto anonimizado', result);

    expect(await repository.findValidByHash(hash)).toEqual(result);
  });

  it('retorna null quando a entrada está expirada', async () => {
    const hash = TEST_HASH_PREFIX + 'expirado';
    await repository.save(hash, 'texto anonimizado', result);
    await prisma.translationCache.update({
      where: { contentHash: hash },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    expect(await repository.findValidByHash(hash)).toBeNull();
  });

  it('salvar de novo o mesmo hash renova a entrada expirada', async () => {
    const hash = TEST_HASH_PREFIX + 'renovado';
    await repository.save(hash, 'texto anonimizado', result);
    await prisma.translationCache.update({
      where: { contentHash: hash },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    await repository.save(hash, 'texto anonimizado', result);

    expect(await repository.findValidByHash(hash)).toEqual(result);
  });
});
