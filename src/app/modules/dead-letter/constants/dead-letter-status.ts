import { StatusInfo } from '../../../models/saga/saga-status-info';

// DeadLetterStatusEnum de ops-service.
export const DEAD_LETTER_STATUSES: Record<string, StatusInfo> = {
  PENDING: {
    tone: 'danger',
    label: 'Pendiente',
    description: 'Llegó al DLT y nadie lo revisó todavía.',
  },
  REPLAYED: {
    tone: 'success',
    label: 'Reprocesado',
    description: 'Se volvió a publicar en su topic original. Si falla otra vez, llega como un mensaje nuevo enlazado a este.',
  },
  DISCARDED: {
    tone: 'neutral',
    label: 'Descartado',
    description: 'Se revisó y se decidió no reprocesarlo.',
  },
};

export const DEAD_LETTER_STATUS_CODES = Object.keys(DEAD_LETTER_STATUSES);

// Servicio que consume cada topic de origen: es el que no pudo procesar el mensaje.
export const TOPIC_CONSUMERS: Record<string, string> = {
  'inventory-reservation-requests-topic': 'inventory-service',
  'payment-processing-requests-topic': 'payment-service',
  'inventory-reservation-results-topic': 'order-service',
  'payment-processing-results-topic': 'order-service',
};
