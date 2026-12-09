export function randInt(n: number): number {
  return Math.floor(Math.random() * n);
}
export function pick<T>(arr: readonly T[]): T {
  return arr[randInt(arr.length)];
}
export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
