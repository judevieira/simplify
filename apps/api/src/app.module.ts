import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AppController } from './interfaces/app.controller';
import { AppService } from './application/app.service';
import { CreateConversationUseCase } from './application/conversation/create-conversation.use-case';
import { ListConversationsUseCase } from './application/conversation/list-conversations.use-case';
import { RenameConversationUseCase } from './application/conversation/rename-conversation.use-case';
import { LoginUseCase } from './application/login.use-case';
import { RegisterUserUseCase } from './application/register-user.use-case';
import { SimplifyDocumentUseCase } from './application/simplify-document.use-case';
import { SimplifyTextUseCase } from './application/simplify-text.use-case';
import { AIEngineStrategy } from './domain/ai/ai-engine.strategy';
import { TokenService } from './domain/auth/token-service';
import { TranslationCacheRepository } from './domain/cache/translation-cache.repository';
import { ConversationRepository } from './domain/conversation/conversation.repository';
import { DocumentTextExtractor } from './domain/document/document-text-extractor';
import { OcrService } from './domain/document/ocr.service';
import { PasswordHasher } from './domain/user/password-hasher';
import { UserRepository } from './domain/user/user.repository';
import { GeminiEngine } from './infrastructure/ai/gemini.engine';
import { BcryptPasswordHasher } from './infrastructure/auth/bcrypt-password-hasher';
import { JwtTokenService } from './infrastructure/auth/jwt-token.service';
import { PrismaTranslationCacheRepository } from './infrastructure/cache/prisma-translation-cache.repository';
import { PrismaConversationRepository } from './infrastructure/conversation/prisma-conversation.repository';
import { DocxTextExtractor } from './infrastructure/extraction/docx-text-extractor';
import { LocalDocumentTextExtractor } from './infrastructure/extraction/local-document-text-extractor';
import { PdfTextExtractor } from './infrastructure/extraction/pdf-text-extractor';
import { TesseractOcrService } from './infrastructure/ocr/tesseract-ocr.service';
import { PrismaService } from './infrastructure/prisma/prisma.service';
import { PrismaUserRepository } from './infrastructure/user/prisma-user.repository';
import { AuthController } from './interfaces/auth.controller';
import { JwtAuthGuard } from './interfaces/auth/jwt-auth.guard';
import { ConversationController } from './interfaces/conversation.controller';
import { SimplificationController } from './interfaces/simplification.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: '1d' },
      }),
    }),
  ],
  controllers: [
    AppController,
    SimplificationController,
    AuthController,
    ConversationController,
  ],
  providers: [
    AppService,
    SimplifyTextUseCase,
    SimplifyDocumentUseCase,
    PrismaService,
    {
      provide: TranslationCacheRepository,
      useClass: PrismaTranslationCacheRepository,
    },
    { provide: AIEngineStrategy, useClass: GeminiEngine },
    { provide: OcrService, useClass: TesseractOcrService },
    { provide: DocumentTextExtractor, useClass: LocalDocumentTextExtractor },
    PdfTextExtractor,
    DocxTextExtractor,
    RegisterUserUseCase,
    LoginUseCase,
    { provide: UserRepository, useClass: PrismaUserRepository },
    { provide: PasswordHasher, useClass: BcryptPasswordHasher },
    { provide: TokenService, useClass: JwtTokenService },
    JwtAuthGuard,
    CreateConversationUseCase,
    ListConversationsUseCase,
    RenameConversationUseCase,
    {
      provide: ConversationRepository,
      useClass: PrismaConversationRepository,
    },
  ],
})
export class AppModule {}
