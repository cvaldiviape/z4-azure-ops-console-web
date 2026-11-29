export interface PurchaseSagaSummaryDTO {
  orderId: number;
  correlationId: string;
  orderStatus: string; // OrderStatusEnum
  sagaStatus: string; // SagaStatusEnum
  currentStep: string;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string | null;
  timedOutAt: string | null;
}
