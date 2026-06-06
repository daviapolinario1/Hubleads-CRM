/**
 * Converts a 0-indexed column index into alphabetical Spreadsheet column labels (e.g. 0 -> A, 1 -> B, 25 -> Z, 26 -> AA).
 */
export function colIndexToLabel(index: number): string {
  let label = "";
  let temp = index;
  while (temp >= 0) {
    label = String.fromCharCode((temp % 26) + 65) + label;
    temp = Math.floor(temp / 26) - 1;
  }
  return label;
}

/**
 * Returns a CSS class mapping for lead visual indicators
 */
export function getStatusColorClass(status: string): string {
  switch (status.toLowerCase()) {
    case "agendada":
      return "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
    case "realizada":
      return "bg-sky-500/15 text-sky-400 border-sky-500/30";
    case "pendente":
    default:
      return "bg-rose-500/15 text-rose-400 border-rose-500/30";
  }
}

/**
 * Returns current date/time adjusted to Brasília (America/Sao_Paulo) timezone
 */
export function getBrasiliaDate(): Date {
  try {
    return new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
  } catch (e) {
    // Fallback if formatting fails: Brasília is UTC-3
    const d = new Date();
    const utc = d.getTime() + (d.getTimezoneOffset() * 60000);
    return new Date(utc + (3600000 * -3));
  }
}

/**
 * Formats a Date into standard YYYY-MM-DD in Brasília timezone
 */
export function formatBrasiliaISODate(d: Date = getBrasiliaDate()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Checks proximity to visit date and labels status
 * Laranja: next 3 days, Verde:scheduled (agendada), Vermelho:pending/past (pendente)
 */
export function getVisitProximityLabel(dateStr: string, status: string): "agendada" | "pendente" | "proxima" {
  if (status.toLowerCase() === "realizada") return "agendada"; // or completed
  
  const today = getBrasiliaDate();
  today.setHours(0, 0, 0, 0);
  
  if (!dateStr) return "pendente";
  const [y, m, d] = dateStr.split("-").map(Number);
  const visitDate = new Date(y, m - 1, d);
  
  const diffTime = visitDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (status.toLowerCase() === "pendente") {
    return "pendente";
  }
  
  if (diffDays >= 0 && diffDays <= 3) {
    return "proxima"; // Laranja: visit within 3 days
  }
  
  return "agendada"; // Verde
}
