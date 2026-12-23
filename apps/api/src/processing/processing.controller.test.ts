import { firstValueFrom, NEVER, ReplaySubject, toArray } from "rxjs";
import { ProcessingController } from "./processing.controller";
import type { ProcessingEvents } from "./processing-events";
import type { ProcessingService } from "./processing.service";

function controller(closed: ReplaySubject<void>) {
  const events = {
    forUser: () => NEVER,
    closed: closed.asObservable(),
  } as unknown as ProcessingEvents;
  const processing = {
    currentEvents: async () => [],
  } as unknown as ProcessingService;
  return new ProcessingController(processing, events);
}

describe("ProcessingController event stream", () => {
  it("ends open streams when the app shuts down, so the server can close", async () => {
    const closed = new ReplaySubject<void>(1);
    const done = firstValueFrom(
      controller(closed)
        .stream({ id: "u1", firebaseUid: "f1" })
        .pipe(toArray()),
    );
    closed.next();
    await expect(done).resolves.toEqual([]);
  });

  it("ends a stream opened after shutdown began at once", async () => {
    const closed = new ReplaySubject<void>(1);
    closed.next();
    closed.complete();
    await expect(
      firstValueFrom(
        controller(closed)
          .stream({ id: "u1", firebaseUid: "f1" })
          .pipe(toArray()),
      ),
    ).resolves.toEqual([]);
  });
});
