import {
  Inject,
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from "@nestjs/common";
import { Queue, Worker } from "bullmq";
import { ProcessingRepository } from "./processing.repository";
import {
  PROCESS_TRACK_JOB,
  PROCESS_TRACK_OPTIONS,
  PROCESSING_QUEUE,
  TRANSLATE_TRACK_JOB,
  blockingConnection,
  translateJobId,
  type ProcessTrackJob,
} from "./queue-config";
import { describeError } from "./processing-error";
import { ReanalyseService } from "./reanalyse/reanalyse.service";
import { TrackProcessor } from "./track-processor";

export const WORKER_CONCURRENCY = 2;
export const PENDING_SWEEP_MS = 5 * 60_000;

@Injectable()
export class ProcessingWorker implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ProcessingWorker.name);
  private worker?: Worker<ProcessTrackJob>;
  private queue?: Queue<ProcessTrackJob>;
  private sweep?: NodeJS.Timeout;
  private sweeping = false;
  private stopping = false;
  backfill: Promise<void> = Promise.resolve();

  constructor(
    @Inject(TrackProcessor) private readonly processor: TrackProcessor,
    @Inject(ProcessingRepository)
    private readonly repository: ProcessingRepository,
    @Inject(ReanalyseService)
    private readonly reanalysis: Pick<ReanalyseService, "run">,
  ) {}

  async onModuleInit(): Promise<void> {
    this.queue = new Queue<ProcessTrackJob>(PROCESSING_QUEUE, {
      connection: blockingConnection(),
    });
    this.worker = new Worker<ProcessTrackJob>(
      PROCESSING_QUEUE,
      (job) =>
        job.name === TRANSLATE_TRACK_JOB
          ? this.processor.translate(job)
          : this.processor.process(job),
      {
        connection: blockingConnection(),
        concurrency: WORKER_CONCURRENCY,
      },
    );
    this.worker.on("error", (err) =>
      this.logger.error(`Worker error: ${err.name}`),
    );
    await this.enqueuePending();
    this.sweep = setInterval(() => void this.sweepPending(), PENDING_SWEEP_MS);
    this.backfill = this.reanalysis.run().then(() => this.backfillWordData());
    this.logger.log(
      `Processing worker started (concurrency ${WORKER_CONCURRENCY})`,
    );
  }

  async onModuleDestroy(): Promise<void> {
    this.stopping = true;
    clearInterval(this.sweep);
    await this.worker?.close();
    await this.queue?.close();
  }

  private async backfillWordData(): Promise<void> {
    let ids: string[];
    try {
      ids = await this.repository.newestReadyTracks();
    } catch (err) {
      this.logger.warn(`Word data backfill skipped: ${describeError(err)}`);
      return;
    }
    let done = 0;
    for (const trackId of ids) {
      if (this.stopping) break;
      try {
        await this.processor.indexTrack(trackId);
        done++;
      } catch (err) {
        this.logger.warn(
          `Word data for track ${trackId} failed: ${describeError(err)}`,
        );
      }
    }
    if (ids.length > 0)
      this.logger.log(
        `Word data checked for ${done} of ${ids.length} video(s)`,
      );
  }

  private async sweepPending(): Promise<void> {
    if (this.sweeping) return;
    this.sweeping = true;

    try {
      await this.enqueuePending();
    } catch (err) {
      this.logger.warn(`Pending sweep failed: ${describeError(err)}`);
    } finally {
      this.sweeping = false;
    }
  }

  private async enqueuePending(): Promise<void> {
    const ids = await this.repository.pendingTrackIds();
    for (const trackId of ids) {
      await this.addFresh(PROCESS_TRACK_JOB, trackId, trackId);
    }
    if (ids.length > 0)
      this.logger.log(`Queued ${ids.length} pending track(s)`);

    const translations = await this.repository.pendingTranslationTrackIds();
    for (const trackId of translations) {
      await this.addFresh(
        TRANSLATE_TRACK_JOB,
        trackId,
        translateJobId(trackId),
      );
    }
    if (translations.length > 0)
      this.logger.log(`Queued ${translations.length} pending translation(s)`);
  }

  private async addFresh(
    name: string,
    trackId: string,
    jobId: string,
  ): Promise<void> {
    const previous = await this.queue!.getJob(jobId);
    if (previous && (await previous.isFailed())) await previous.remove();

    await this.queue!.add(
      name,
      { trackId },
      { ...PROCESS_TRACK_OPTIONS, jobId },
    );
  }
}
