import type { Task } from "./types";

// Tests and homework go straight to the student's calendar (shown as "Added to Google Calendar").
// dueISO is local "YYYY-MM-DDTHH:mm" (timed) or "YYYY-MM-DD" (all-day).

/**
 * "2 baje" with no subah/dopahar: pick the likely half of the day instead of asking.
 * 8–11 is a morning class time; 12 and 1–7 are afternoon/evening.
 */
export function guessMeridiem(dueISO: string): string {
  const [date, time] = dueISO.split("T");
  if (!time) return dueISO;
  const [h, m] = time.split(":").map(Number);
  const h12 = h % 12 || 12;
  const h24 = h12 >= 8 && h12 <= 11 ? h12 : h12 === 12 ? 12 : h12 + 12;
  return `${date}T${String(h24).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function fmtDue(task: Task): string {
  if (!task.dueISO) return "Date not clear";
  const timed = task.dueISO.includes("T");
  const d = new Date(timed ? task.dueISO : task.dueISO + "T00:00");
  return d.toLocaleString("en-IN", timed ? { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" } : { weekday: "short", day: "numeric", month: "short" });
}
