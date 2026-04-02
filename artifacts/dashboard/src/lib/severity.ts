export type Severity = "low" | "medium" | "high" | "critical";
export type Status = "detected" | "notified" | "acknowledged" | "resolved";

export const severityColors: Record<Severity, string> = {
  low: "bg-green-100 text-green-800 border-green-200",
  medium: "bg-amber-100 text-amber-800 border-amber-200",
  high: "bg-orange-100 text-orange-800 border-orange-200",
  critical: "bg-red-100 text-red-800 border-red-200",
};

export const severityDotColors: Record<Severity, string> = {
  low: "bg-green-500",
  medium: "bg-amber-500",
  high: "bg-orange-500",
  critical: "bg-red-500",
};

export const severityBorderColors: Record<Severity, string> = {
  low: "border-l-green-500",
  medium: "border-l-amber-500",
  high: "border-l-orange-500",
  critical: "border-l-red-500",
};

export const statusColors: Record<Status, string> = {
  detected: "bg-red-100 text-red-700 border-red-200",
  notified: "bg-orange-100 text-orange-700 border-orange-200",
  acknowledged: "bg-blue-100 text-blue-700 border-blue-200",
  resolved: "bg-green-100 text-green-700 border-green-200",
};

export const statusSteps: Status[] = ["detected", "notified", "acknowledged", "resolved"];

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${meters}m`;
  return `${(meters / 1000).toFixed(1)}km`;
}

export function formatTimeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
