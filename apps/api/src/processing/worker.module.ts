import { Module } from "@nestjs/common";
import { AccountRepository } from "../account/account.repository";
import { SignInDeletionSweep } from "../account/sign-in-deletion-sweep";
import { SignInDeletions } from "../account/sign-in-deletions";
import { GeminiClient } from "../ai/gemini.client";
import { firebaseAuthProvider } from "../auth/firebase-auth.provider";
import { DbShutdown } from "../db/db-shutdown";
import { DictionaryRepository } from "../dictionary/dictionary.repository";
import { GeminiWordAi, WORD_AI } from "../dictionary/word-ai";
import { WordPackRepository } from "../dictionary/word-pack.repository";
import { WordPackService } from "../dictionary/word-pack.service";
import { VocabularyRepository } from "../vocabulary/vocabulary.repository";
import { SpendLimiter, clockProvider } from "../usage/spend-limiter";
import { UsageCounter } from "../usage/usage-counter";
import { UsageStore } from "../usage/usage-store";
import { RedisModule } from "../redis/redis.module";
import { ProcessingRepository } from "./processing.repository";
import { ProcessingWorker } from "./processing-worker";
import { WorkerHeartbeat } from "./worker-heartbeat";
import {
  ReanalyseService,
  lineAnalyserProvider,
} from "./reanalyse/reanalyse.service";
import { TrackProcessor, stepHandlersProvider } from "./track-processor";

@Module({
  imports: [RedisModule],
  providers: [
    ProcessingRepository,
    TrackProcessor,
    stepHandlersProvider,
    ProcessingWorker,
    ReanalyseService,
    lineAnalyserProvider,
    UsageStore,
    clockProvider,
    SpendLimiter,
    UsageCounter,
    GeminiClient,
    DictionaryRepository,
    WordPackRepository,
    WordPackService,
    VocabularyRepository,
    { provide: WORD_AI, useClass: GeminiWordAi },
    DbShutdown,
    { provide: WorkerHeartbeat, useFactory: () => new WorkerHeartbeat() },
    firebaseAuthProvider,
    AccountRepository,
    SignInDeletions,
    SignInDeletionSweep,
  ],
})
export class WorkerModule {}
