import { db } from "@linguastream/db";
import { AccountRepository } from "./account.repository";

const repo = new AccountRepository();

let n = 0;
async function userWithData() {
  n++;
  const user = await db.user.create({
    data: {
      firebaseUid: `account-${n}`,
      email: `account-${n}@example.com`,
      nativeLanguage: "en",
      learningLanguage: "de",
    },
  });
  const video = await db.video.create({
    data: {
      userId: user.id,
      youtubeVideoId: `acc-${n}`,
      title: "Video",
      language: "de",
    },
  });
  const word = await db.vocabularyWord.create({
    data: {
      userId: user.id,
      language: "de",
      lemma: "anfangen",
      status: "learning",
      statusSource: "save",
    },
  });
  await db.deck.create({ data: { userId: user.id, name: "Deck" } });
  return { user, video, word };
}

describe("AccountRepository (Postgres)", () => {
  it("deletes the user and everything they own, logs the deletion and queues the sign-in deletion", async () => {
    const mine = await userWithData();
    const other = await userWithData();

    expect(await repo.deleteUser(mine.user.id, mine.user.firebaseUid)).toBe(
      true,
    );

    expect(
      await db.user.findUnique({ where: { id: mine.user.id } }),
    ).toBeNull();
    expect(await db.video.count({ where: { userId: mine.user.id } })).toBe(0);
    expect(
      await db.vocabularyWord.count({ where: { userId: mine.user.id } }),
    ).toBe(0);
    expect(await db.deck.count({ where: { userId: mine.user.id } })).toBe(0);
    expect(
      await db.deletionLog.findUnique({ where: { userId: mine.user.id } }),
    ).not.toBeNull();
    expect(
      await db.signInDeletion.findUnique({
        where: { firebaseUid: mine.user.firebaseUid },
      }),
    ).toMatchObject({ attempts: 0 });
    expect(await db.video.count({ where: { userId: other.user.id } })).toBe(1);
  });

  it("reports a user that no longer exists and queues nothing", async () => {
    expect(
      await repo.deleteUser("00000000-0000-4000-8000-00000000dead", "nobody"),
    ).toBe(false);
    expect(
      await db.signInDeletion.findUnique({ where: { firebaseUid: "nobody" } }),
    ).toBeNull();
  });

  it("hands out due sign-in deletions, postpones and finishes them", async () => {
    const now = new Date("2026-12-19T10:00:00Z");
    await db.signInDeletion.createMany({
      data: [
        { firebaseUid: "due", nextAttemptAt: new Date(now.getTime() - 1000) },
        { firebaseUid: "later", nextAttemptAt: new Date(now.getTime() + 1000) },
      ],
    });

    expect(await repo.dueSignInDeletions(now, 10)).toEqual([
      { firebaseUid: "due", attempts: 0 },
    ]);

    const next = new Date(now.getTime() + 60_000);
    expect(
      await repo.postponeSignInDeletion("due", next, "app/network-error"),
    ).toBe(1);
    expect(
      await db.signInDeletion.findUnique({ where: { firebaseUid: "due" } }),
    ).toMatchObject({
      attempts: 1,
      nextAttemptAt: next,
      lastError: "app/network-error",
    });
    expect(await repo.dueSignInDeletions(now, 10)).toEqual([]);

    await repo.finishSignInDeletion("due");
    await repo.finishSignInDeletion("due");
    expect(
      await db.signInDeletion.findUnique({ where: { firebaseUid: "due" } }),
    ).toBeNull();
  });
});
