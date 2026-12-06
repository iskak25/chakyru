/** Разделители в строке имён приглашения: «Айбек & Айгерим», «Айбек жана Айгерим», «Айбек менен Айгерим». */
const SEPARATOR = /\s*(?:&|\+|\/)\s*|\s+(?:жана|менен|и)\s+/i;

/** Делит строку `Invitation.names` на жениха и невесту; одно имя остаётся женихом, второго нет. */
export function splitNames(names: string): { first: string; second?: string } {
  const parts = names.split(SEPARATOR).map(part => part.trim()).filter(Boolean);
  return { first: parts[0] ?? "", second: parts.length > 1 ? parts.slice(1).join(" ") : undefined };
}
