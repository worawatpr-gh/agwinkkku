export const thb = (n: number) =>
  new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    maximumFractionDigits: 0,
  }).format(n);

export const TODAY = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Bangkok",
}).format(new Date());

export const thaiDate = (iso: string) => {
  const d = new Date(iso);

  if (Number.isNaN(d.getTime())) return iso;

  return d.toLocaleDateString("th-TH", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

export const shortDate = (iso: string) => {
  const d = new Date(iso);

  if (Number.isNaN(d.getTime())) return iso;

  return d.toLocaleDateString("th-TH", {
    day: "2-digit",
    month: "2-digit",
  });
};

export const addDays = (
  iso: string,
  days: number,
) => {
  const d = new Date(iso);

  d.setDate(
    d.getDate() + days,
  );

  return d.toISOString().slice(0, 10);
};

export const isDueToday = (
  iso: string,
) => iso <= TODAY;

export const dueLabel = (
  iso: string,
) => {
  if (iso < TODAY) return "เลยกำหนดแล้ว";

  if (iso === TODAY) return "วันนี้";

  return thaiDate(iso);
};