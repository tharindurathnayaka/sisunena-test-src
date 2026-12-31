const day = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Colombo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function colomboDay(now = new Date()) {
  return day.format(now);
}

export function activeOn(start: string, end: string, today: string) {
  return start <= today && today <= end;
}
