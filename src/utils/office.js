export const effectiveStatus = (o) => (o.paused ? "Paused" : o.status);

export const acceptingQueue = (o) => !o.paused && o.status !== "Closed";

export function queueSummary(o) {
  const synced = typeof o.waitingCount === "number";
  return {
    serving: o.servingNumber || null,
    waiting: synced ? o.waitingCount : Math.max(0, (o.lastNumber || 0) - (o.servingN || 0)),
  };
}