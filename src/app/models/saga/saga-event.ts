// Un cambio de estado de la Saga (una fila de su historial).
export interface SagaEvent {
  eventType: string;
  eventId: string;
  sagaStatus: string;
  resultStatus: string;
  errorMessage: string | null;
  createdAt: string;
}
