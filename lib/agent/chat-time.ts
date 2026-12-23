// Times of the chat. Ivorian time, the same on the server and on the phone.
const TZ = "Africa/Abidjan";
const day = new Intl.DateTimeFormat("fr-FR", {
  timeZone: TZ,
  day: "numeric",
  month: "long",
  year: "numeric",
});
const time = new Intl.DateTimeFormat("fr-FR", {
  timeZone: TZ,
  hour: "2-digit",
  minute: "2-digit",
});

export function timeLabel(at: string | undefined): string {
  return at ? time.format(new Date(at)) : "";
}

/** « Aujourd’hui », « Hier » or the date, to separate the days of a conversation. */
export function dayLabel(at: string | undefined, now = new Date()): string {
  if (!at) return "";
  const value = day.format(new Date(at));
  if (value === day.format(now)) return "Aujourd’hui";
  if (value === day.format(new Date(now.getTime() - 86_400_000))) return "Hier";
  return value;
}
