// Detalle de un mensaje del DLT (DeadLetterDetailDto de ops-service).
export interface DeadLetterDetailDTO {
  id: number;
  status: string; // DeadLetterStatusEnum
  dltTopic: string;
  dltPartition: number;
  dltOffset: number;
  originalTopic: string;
  originalPartition: number | null;
  originalOffset: number | null;
  consumerGroup: string | null;
  messageKey: string | null;
  payload: string | null;
  eventId: string | null;
  eventType: string | null;
  correlationId: string | null;
  aggregateId: string | null;
  exceptionClass: string | null;
  exceptionCauseClass: string | null;
  exceptionMessage: string | null;
  exceptionStacktrace: string | null;
  failedAt: string | null;
  receivedAt: string;
  replayOfId: number | null;
  resolvedBy: string | null;
  resolvedAt: string | null;
  resolutionNote: string | null;
}
