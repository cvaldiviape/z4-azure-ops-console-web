// "hace 3 min", "hace 2 h", "hace 4 días": cuánto pasó desde una fecha.
export function relativeTime(isoDate: string | null): string {
  if (!isoDate) {
    return '—';
  }
  const elapsedSeconds = Math.max(0, (Date.now() - new Date(isoDate).getTime()) / 1000);

  if (elapsedSeconds < 60) {
    return `hace ${Math.round(elapsedSeconds)} s`;
  }
  if (elapsedSeconds < 3600) {
    return `hace ${Math.round(elapsedSeconds / 60)} min`;
  }
  if (elapsedSeconds < 86400) {
    return `hace ${Math.round(elapsedSeconds / 3600)} h`;
  }
  const days = Math.round(elapsedSeconds / 86400);
  return days === 1 ? 'hace 1 día' : `hace ${days} días`;
}
