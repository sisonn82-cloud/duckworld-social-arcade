import { describe, expect, it } from "vitest";

import { ageInYears, checkAge, MIN_AGE } from "@/lib/age";
import { parseAvatar, DEFAULT_AVATAR } from "@/lib/avatar";
import { canPlayHere, isPreviewHost } from "@/lib/client-gate";

const today = new Date(2026, 11, 25);

describe("age limit", () => {
  it("is 5 years", () => {
    expect(MIN_AGE).toBe(5);
  });
  it("accepts a child who turned 5 today and refuses one who turns 5 tomorrow", () => {
    expect(checkAge("2021-12-25", today)).toBe("ok");
    expect(checkAge("2021-12-26", today)).toBe("too_young");
    expect(ageInYears("2021-12-26", today)).toBe(4);
  });
  it("refuses impossible dates", () => {
    expect(checkAge("2021-02-31", today)).toBe("invalid");
    expect(checkAge("2030-01-01", today)).toBe("invalid");
    expect(checkAge("", today)).toBe("invalid");
  });
});

describe("avatar", () => {
  it("starts as the default figure with the removable hair", () => {
    expect(parseAvatar({})).toEqual(DEFAULT_AVATAR);
    expect(DEFAULT_AVATAR.slots.hair).toBe("hair-classic");
  });
  it("lets every item be removed", () => {
    const bare = parseAvatar({
      slots: { hair: null, hat: null, face: null, shirt: null, pants: null },
    });
    expect(Object.values(bare.slots).every((v) => v === null)).toBe(true);
  });
});

describe("games run in the client, not on the published site", () => {
  const browser = "Mozilla/5.0 Chrome/130";
  it("blocks a normal browser on the published site", () => {
    expect(canPlayHere("duck.lovable.app", browser)).toBe(false);
    expect(canPlayHere("www.duck.com", browser)).toBe(false);
    expect(canPlayHere("project--0fc76e38-073e-4265-b6a3-6c826e741cea.lovable.app", browser)).toBe(false);
  });
  it("allows the Duck Player client anywhere", () => {
    expect(canPlayHere("duck.lovable.app", `${browser} DuckClient/1.0`)).toBe(true);
  });
  it("allows previews so the owner can test", () => {
    expect(isPreviewHost("id-preview--0fc76e38-073e-4265-b6a3-6c826e741cea.lovable.app")).toBe(true);
    expect(isPreviewHost("project--0fc76e38-073e-4265-b6a3-6c826e741cea-dev.lovable.app")).toBe(true);
    expect(isPreviewHost("localhost")).toBe(true);
  });
});
