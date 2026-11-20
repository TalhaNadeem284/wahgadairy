export const C = {
  bg: "#f4f6f8",
  surface: "#ffffff",
  surface2: "#f8fafc",
  border: "#e2e8f0",
  text: "#0f172a",
  muted: "#64748b",
  brand: "#0b3d1f",
  primary: "#15803d",
  primarySoft: "#dcfce7",
  danger: "#dc2626",
  dangerSoft: "#fee2e2",
  amber: "#b45309",
  amberSoft: "#fef3c7",
};

let currency = "Rs";
export function setCurrency(c) { currency = c || "Rs"; }

export function money(n) {
  return currency + " " + Math.round(Number(n) || 0).toLocaleString("en-US");
}
export function litres(n) {
  return (Math.round((Number(n) || 0) * 100) / 100).toString() + " L";
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "2026-11-05" → "05-11-2026" (day-month-year, like the dairy's bills) */
export function fmtDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || "");
  return m ? `${m[3]}-${m[2]}-${m[1]}` : s || "—";
}
/** "2026-11-05" → "Thu 5" */
export function dayLabel(s) {
  const [y, m, d] = s.split("-").map(Number);
  return DAYS[new Date(y, m - 1, d).getDay()] + " " + d;
}
export function monthLabel(ym) {
  const [y, m] = ym.split("-").map(Number);
  return MONTHS[m - 1] + " " + y;
}
export function shiftMonth(ym, n) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
}

export const STATUS = {
  open: { text: "Checking", color: C.amber, bg: C.amberSoft },
  mistake: { text: "Fixed — our mistake", color: C.danger, bg: C.dangerSoft },
  correct: { text: "Entry was correct", color: C.primary, bg: C.primarySoft },
};
