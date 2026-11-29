import { StatusInfo } from '../../../models/saga/saga-status-info';

// SagaStatusEnum: es el mismo para todas las Sagas (lo usa el orquestador de cada una).
export const SAGA_STATUS_ENUM = 'SagaStatusEnum';

export const SAGA_STATUSES: Record<string, StatusInfo> = {
  STARTED: {
    tone: 'neutral',
    label: 'Iniciada',
    description: 'La Saga se creó y envió su primer comando; aún no responde ningún participante.',
  },
  IN_PROGRESS: {
    tone: 'info',
    label: 'En curso',
    description: 'Avanza normalmente: ya respondió al menos un participante y espera al siguiente.',
  },
  COMPENSATING: {
    tone: 'warning',
    label: 'Compensando',
    description: 'Un paso falló y la Saga está deshaciendo los pasos anteriores.',
  },
  TIMED_OUT: {
    tone: 'danger',
    label: 'Timeout',
    description: 'No llegó respuesta a tiempo. Se detuvo en su último paso y necesita revisión (reconciliación).',
  },
  COMPLETED: {
    tone: 'success',
    label: 'Completada',
    description: 'Terminó su trabajo, con éxito o tras compensar. El resultado de negocio dice cuál.',
  },
  FAILED: {
    tone: 'danger',
    label: 'Fallida',
    description: 'Terminó con un error que no pudo compensar. Necesita revisión manual.',
  },
};

// Filtros de la lista: algunos agrupan varios estados.
export interface SagaStatusFilter {
  id: string;
  label: string;
  statuses: string[];
}

export const SAGA_STATUS_FILTERS: SagaStatusFilter[] = [
  { id: 'all', label: 'Todas', statuses: [] },
  { id: 'active', label: 'En curso', statuses: ['STARTED', 'IN_PROGRESS'] },
  { id: 'compensating', label: 'Compensando', statuses: ['COMPENSATING'] },
  { id: 'timed-out', label: 'Timeout', statuses: ['TIMED_OUT'] },
  { id: 'failed', label: 'Fallidas', statuses: ['FAILED'] },
  { id: 'completed', label: 'Completadas', statuses: ['COMPLETED'] },
];

// Estados en los que la Saga todavía espera a un participante.
export const WAITING_SAGA_STATUSES = ['STARTED', 'IN_PROGRESS', 'COMPENSATING', 'TIMED_OUT'];
