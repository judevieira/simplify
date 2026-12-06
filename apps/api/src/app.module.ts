import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { ScheduleModule } from '@nestjs/schedule';
import { PurgeExpiredCacheUseCase } from './application/cache/purge-expired-cache.use-case';
import { CacheCleanupJob } from './infrastructure/cache/cache-cleanup.job';
import { DatabaseProbe } from './domain/health/database-probe';
import { PrismaDatabaseProbe } from './infrastructure/health/prisma-database-probe';
import { HealthController } from './interfaces/health.controller';
import { AppController } from './interfaces/app.controller';
import { AppService } from './application/app.service';
import { CreateConversationUseCase } from './application/conversation/create-conversation.use-case';
import { ListConversationsUseCase } from './application/conversation/list-conversations.use-case';
import { RenameConversationUseCase } from './application/conversation/rename-conversation.use-case';
import { DeleteConversationUseCase } from './application/conversation/delete-conversation.use-case';
import { GetDocumentUseCase } from './application/document/get-document.use-case';
import { ListDocumentsUseCase } from './application/document/list-documents.use-case';
import { SaveDocumentUseCase } from './application/document/save-document.use-case';
import { DocumentController } from './interfaces/document.controller';
import { ConsumeAnonymousQuotaUseCase } from './application/consume-anonymous-quota.use-case';
import { DeleteAccountUseCase } from './application/delete-account.use-case';
import { RateDocumentUseCase } from './application/document/rate-document.use-case';
import { FeedbackRepository } from './domain/document/feedback.repository';
import { ClarificationQueryRepository } from './domain/clarification/clarification-query.repository';
import { PrismaClarificationQueryRepository } from './infrastructure/clarification/prisma-clarification-query.repository';
import { AskClarificationUseCase } from './application/clarification/ask-clarification.use-case';
import { ClarificationContextBuilder } from './application/clarification/clarification-context.builder';
import { ListClarificationsUseCase } from './application/clarification/list-clarifications.use-case';
import { ClarificationController } from './interfaces/clarification.controller';
import { AnonymousUsageRepository } from './domain/quota/anonymous-usage.repository';
import { IpHasher } from './domain/quota/ip-hasher';
import { PrismaFeedbackRepository } from './infrastructure/document/prisma-feedback.repository';
import { HmacIpHasher } from './infrastructure/quota/hmac-ip-hasher';
import { PrismaAnonymousUsageRepository } from './infrastructure/quota/prisma-anonymous-usage.repository';
import { AccountController } from './interfaces/account.controller';
import { AnonymousQuotaGuard } from './interfaces/auth/anonymous-quota.guard';
import { SimplifyAndSaveUseCase } from './application/document/simplify-and-save.use-case';
import { SavedDocumentRepository } from './domain/document/saved-document.repository';
import { DataEncryptor } from './domain/security/data-encryptor';
import { PrismaSavedDocumentRepository } from './infrastructure/document/prisma-saved-document.repository';
import { AesGcmDataEncryptor } from './infrastructure/security/aes-gcm-data-encryptor';
import { OptionalJwtAuthGuard } from './interfaces/auth/optional-jwt-auth.guard';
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
    ScheduleModule.forRoot(),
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
    HealthController,
    SimplificationController,
    AuthController,
    ConversationController,
    DocumentController,
    AccountController,
    ClarificationController,
  ],
  providers: [
    AppService,
    { provide: DatabaseProbe, useClass: PrismaDatabaseProbe },
    PurgeExpiredCacheUseCase,
    CacheCleanupJob,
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
    DeleteConversationUseCase,
    {
      provide: ConversationRepository,
      useClass: PrismaConversationRepository,
    },
    SaveDocumentUseCase,
    SimplifyAndSaveUseCase,
    ListDocumentsUseCase,
    GetDocumentUseCase,
    OptionalJwtAuthGuard,
    {
      provide: SavedDocumentRepository,
      useClass: PrismaSavedDocumentRepository,
    },
    { provide: DataEncryptor, useClass: AesGcmDataEncryptor },
    DeleteAccountUseCase,
    RateDocumentUseCase,
    { provide: FeedbackRepository, useClass: PrismaFeedbackRepository },
    {
      provide: ClarificationQueryRepository,
      useClass: PrismaClarificationQueryRepository,
    },
    ClarificationContextBuilder,
    AskClarificationUseCase,
    ListClarificationsUseCase,
    ConsumeAnonymousQuotaUseCase,
    AnonymousQuotaGuard,
    {
      provide: AnonymousUsageRepository,
      useClass: PrismaAnonymousUsageRepository,
    },
    { provide: IpHasher, useClass: HmacIpHasher },
  ],
})
export class AppModule {}
