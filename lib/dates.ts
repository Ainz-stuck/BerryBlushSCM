const manilaIsoFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Manila",
});

const manilaDisplayFmt = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Manila",
  year: "numeric",
  month: "short",
  day: "numeric",
});

export function manilaDateDaysFromNow(days = 0): string {
  return manilaIsoFmt.format(new Date(Date.now() + days * 86400000));
}

export function formatManilaDate(iso: string): string {
  return manilaDisplayFmt.format(new Date(iso));
}
