export type StatusTone = 'success' | 'info' | 'warning' | 'danger' | 'neutral';

// Cómo se muestra un código de estado: color, nombre corto y qué significa.
export interface StatusInfo {
  tone: StatusTone;
  label: string;
  description: string;
}
