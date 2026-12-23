export type TimelineRange = { id: string; start: number; end: number; duration: number };

export function trimRange<T extends TimelineRange>(clip: T, start: number, end: number): T {
  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    throw new Error("Trim points must be finite numbers.");
  }
  if (start < 0 || end > clip.duration || end - start < 0.1) {
    throw new Error("Trim points must stay inside the source and leave at least 0.1 seconds.");
  }
  return { ...clip, start, end };
}

export function splitRange<T extends TimelineRange>(clip: T, point: number, secondId: string): [T, T] {
  if (!Number.isFinite(point) || point <= clip.start + 0.15 || point >= clip.end - 0.15) {
    throw new Error("The split point must be safely inside the selected clip.");
  }
  return [
    { ...clip, end: point },
    { ...clip, id: secondId, start: point },
  ];
}

export function moveItem<T>(items: T[], index: number, delta: -1 | 1): T[] {
  const target = index + delta;
  if (!Number.isInteger(index) || index < 0 || index >= items.length || target < 0 || target >= items.length) {
    return items;
  }
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
