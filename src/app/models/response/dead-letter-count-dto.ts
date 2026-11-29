// Cantidad de mensajes por topic de origen y estado (DeadLetterCountDto de ops-service).
export interface DeadLetterCountDTO {
  originalTopic: string;
  status: string; // DeadLetterStatusEnum
  total: number;
}
