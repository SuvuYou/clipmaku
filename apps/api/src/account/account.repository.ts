import { Injectable } from "@nestjs/common";
import { db } from "@linguastream/db";

export const DELETE_TIMEOUT_MS = 60_000;

export interface PendingSignInDeletion {
  firebaseUid: string;
  attempts: number;
}

@Injectable()
export class AccountRepository {
  async deleteUser(userId: string, firebaseUid: string): Promise<boolean> {
    return db.$transaction(
      async (tx) => {
        const { count } = await tx.user.deleteMany({ where: { id: userId } });
        if (count === 0) return false;

        await tx.deletionLog.create({ data: { userId } });

        await tx.signInDeletion.upsert({
          where: { firebaseUid },
          create: { firebaseUid },
          update: {},
        });

        return true;
      },
      { timeout: DELETE_TIMEOUT_MS },
    );
  }

  async dueSignInDeletions(
    now: Date,
    limit: number,
  ): Promise<PendingSignInDeletion[]> {
    return db.signInDeletion.findMany({
      where: { nextAttemptAt: { lte: now } },
      orderBy: { nextAttemptAt: "asc" },
      take: limit,
      select: { firebaseUid: true, attempts: true },
    });
  }

  async finishSignInDeletion(firebaseUid: string): Promise<void> {
    await db.signInDeletion.deleteMany({ where: { firebaseUid } });
  }

  async postponeSignInDeletion(
    firebaseUid: string,
    nextAttemptAt: Date,
    error: string,
  ): Promise<number> {
    const row = await db.signInDeletion.update({
      where: { firebaseUid },
      data: {
        attempts: { increment: 1 },
        nextAttemptAt,
        lastError: error,
      },
      select: { attempts: true },
    });

    return row.attempts;
  }
}
