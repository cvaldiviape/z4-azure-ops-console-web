import { SagaType } from './saga-type';

// Estado actual de una Saga, en un formato común para todos los tipos (compra, reserva…).
export interface SagaSummary {
  type: SagaType;
  referenceId: string;
  correlationId: string;
  sagaStatus: string;
  resultStatus: string;
  currentStep: string;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string | null;
  timedOutAt: string | null;
}
