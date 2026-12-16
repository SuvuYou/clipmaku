import { vi } from "vitest";
import type { User } from "@linguastream/db";

import { getCurrentUser } from "@/lib/firebase/session";

const createBaseUser = () => ({
  id: "id",
  firebaseUid: "fuid",
  email: "email@gmail.com",
  displayName: "Name",
  nativeLanguage: "en",
  learningLanguage: "de",
  createdAt: new Date(),
});

const createBaseUserResponse = () =>
  ({
    ...createBaseUser(),
  }) as User;

const mockedGetCurrentUser = vi.mocked(getCurrentUser);

export const mockGetCurrentUser = {
  empty: () => mockedGetCurrentUser.mockResolvedValue(null),
  base: () => mockedGetCurrentUser.mockResolvedValue(createBaseUserResponse()),
  override: (overrides: Partial<User>) =>
    mockedGetCurrentUser.mockResolvedValue({
      ...createBaseUserResponse(),
      ...overrides,
    }),
};
