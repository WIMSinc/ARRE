export function parseLots(input: string, available: Set<number>) {
  const phase = new Set<number>();
  if (!input.trim()) return phase;
  for (const token of input.split(",")) {
    const m = /^\s*(\d+)(?:\s*-\s*(\d+))?\s*$/.exec(token);
    if (!m) return null;
    const start = Number(m[1]),
      end = Number(m[2] ?? m[1]);
    if (
      !Number.isSafeInteger(end) ||
      start > end ||
      end - start >= available.size
    )
      return null;
    for (let id = start; id <= end; id++) {
      if (!available.has(id)) return null;
      phase.add(id);
    }
  }
  return phase;
}
export function compactLots(ids: Set<number>) {
  const numbers = [...ids].sort((a, b) => a - b),
    parts = [];
  for (let i = 0; i < numbers.length; i++) {
    const first = numbers[i];
    while (numbers[i + 1] === numbers[i] + 1) i++;
    parts.push(first === numbers[i] ? String(first) : first + "-" + numbers[i]);
  }
  return parts.join(", ");
}
