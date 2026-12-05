import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableShutdownHooks();

  // Em produção, o site (Vercel) e a API (Render) ficam em endereços diferentes:
  // CORS_ORIGIN diz de quais endereços o navegador pode chamar a API.
  // Em desenvolvimento fica vazio, porque o proxy do Angular evita o CORS.
  const origins = process.env.CORS_ORIGIN?.split(',').map((origin) =>
    origin.trim(),
  );
  if (origins !== undefined && origins.length > 0) {
    app.enableCors({ origin: origins });
  }

  // Atrás de um proxy (Render), o IP de quem acessa vem no cabeçalho
  // X-Forwarded-For. TRUST_PROXY = quantos proxies confiar (1 no Render).
  // Sem isso, a cota anônima (RF-16) contaria todo mundo como um IP só.
  const trustedProxies = Number(process.env.TRUST_PROXY ?? 0);
  if (trustedProxies > 0) {
    app.set('trust proxy', trustedProxies);
  }

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
