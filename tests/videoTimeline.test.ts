import { describe, expect, it } from "vitest";
import { moveItem, splitRange, trimRange } from "../src/video/timeline";

const clip = { id: "a", start: 0, end: 10, duration: 10 };

describe("video timeline helpers", () => {
  it("trims a clip within its source duration", () => {
    expect(trimRange(clip, 2, 8)).toEqual({ ...clip, start: 2, end: 8 });
  });

  it("rejects invalid or empty trim ranges", () => {
    expect(() => trimRange(clip, -1, 8)).toThrow();
    expect(() => trimRange(clip, 2, 12)).toThrow();
    expect(() => trimRange(clip, 5, 5)).toThrow();
  });

  it("splits one clip into two contiguous ranges", () => {
    expect(splitRange(clip, 4, "b")).toEqual([
      { ...clip, end: 4 },
      { ...clip, id: "b", start: 4 },
    ]);
  });

  it("rejects split points outside the clip interior", () => {
    expect(() => splitRange(clip, 0, "b")).toThrow();
    expect(() => splitRange(clip, 10, "b")).toThrow();
  });

  it("moves clips without changing the original array", () => {
    const original = ["a", "b", "c"];
    expect(moveItem(original, 1, 1)).toEqual(["a", "c", "b"]);
    expect(original).toEqual(["a", "b", "c"]);
    expect(moveItem(original, 0, -1)).toEqual(original);
  });
});
