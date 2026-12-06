/** Сетка месяца с понедельника: `null` — пустая ячейка до первого числа и после последнего. */
export function monthGrid(date: string): { year: number; month: number; day: number; cells: (number | null)[] } {
  const [year, month, day] = date.split("-").map(Number);
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay(); // 0 = воскресенье
  const lead = (first + 6) % 7;
  const length = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: (number | null)[] = [...Array<null>(lead).fill(null), ...Array.from({ length }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return { year, month: month - 1, day, cells };
}
