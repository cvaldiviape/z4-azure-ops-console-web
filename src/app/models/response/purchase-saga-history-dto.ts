export interface PurchaseSagaHistoryDTO {
  eventType: string;
  eventId: string;
  orderStatus: string; // OrderStatusEnum
  sagaStatus: string; // SagaStatusEnum
  errorMessage: string | null;
  createdAt: string;
}
