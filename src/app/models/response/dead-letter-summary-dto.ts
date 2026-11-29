// Fila de la bandeja DLT (DeadLetterSummaryDto de ops-service).
export interface DeadLetterSummaryDTO {
  id: number;
  status: string; // DeadLetterStatusEnum
  originalTopic: string;
  eventType: string | null;
  eventId: string | null;
  correlationId: string | null;
  aggregateId: string | null;
  exceptionCauseClass: string | null;
  exceptionMessage: string | null;
  failedAt: string | null;
  receivedAt: string;
}
