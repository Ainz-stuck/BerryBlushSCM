const manilaIsoFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Manila",
});

const manilaDisplayFmt = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Manila",
  year: "numeric",
  month: "short",
  day: "numeric",
});

const manilaDateTimeFmt = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Manila",
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function formatManilaIsoDate(date: Date): string {
  return manilaIsoFmt.format(date);
}

export function manilaDateDaysFromNow(days = 0): string {
  return formatManilaIsoDate(new Date(Date.now() + days * 86400000));
}

export function formatManilaDate(iso: string): string {
  return manilaDisplayFmt.format(new Date(iso));
}

export function formatManilaDateTime(iso: string): string {
  return manilaDateTimeFmt.format(new Date(iso));
}
