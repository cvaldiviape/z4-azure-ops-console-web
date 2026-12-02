import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { PurchaseSagaApiService } from '../../../api/services/purchase-saga-api.service';
import { PageResponseDTO } from '../../../models/response/page-response-dto';
import { PurchaseSagaHistoryDTO } from '../../../models/response/purchase-saga-history-dto';
import { PurchaseSagaSummaryDTO } from '../../../models/response/purchase-saga-summary-dto';
import { SagaDetailData } from '../../../models/saga/saga-detail-data';
import { SagaEvent } from '../../../models/saga/saga-event';
import { SagaQuery } from '../../../models/saga/saga-query';
import { SagaSummary } from '../../../models/saga/saga-summary';
import { SagaSource } from './saga-source';

// PurchaseSaga: la lee de order-service (PurchaseSagaApiService) y la traduce al formato común de la consola.
@Injectable({ providedIn: 'root' })
export class PurchaseSagaSource implements SagaSource {
  private readonly _purchaseSagaApiService = inject(PurchaseSagaApiService);

  readonly type = 'purchase' as const;

  search(query: SagaQuery, page: number, size: number): Observable<PageResponseDTO<SagaSummary>> {
    return this._purchaseSagaApiService
      .search(query.statuses, query.resultStatuses, page, size)
      .pipe(map((pageDto) => ({ ...pageDto, content: pageDto.content.map((dto) => this.toSummary(dto)) })));
  }

  getDetail(referenceId: string): Observable<SagaDetailData> {
    return this._purchaseSagaApiService.getByOrderId(referenceId).pipe(
      map((detailDto) => ({
        summary: this.toSummary(detailDto.saga),
        events: detailDto.timeline.map((dto) => this.toEvent(dto)),
      })),
    );
  }

  private toSummary(dto: PurchaseSagaSummaryDTO): SagaSummary {
    return {
      type: this.type,
      referenceId: String(dto.orderId),
      correlationId: dto.correlationId,
      sagaStatus: dto.sagaStatus,
      resultStatus: dto.orderStatus,
      currentStep: dto.currentStep,
      errorMessage: dto.errorMessage,
      createdAt: dto.createdAt,
      updatedAt: dto.updatedAt,
      timedOutAt: dto.timedOutAt,
    };
  }

  private toEvent(dto: PurchaseSagaHistoryDTO): SagaEvent {
    return {
      eventType: dto.eventType,
      eventId: dto.eventId,
      sagaStatus: dto.sagaStatus,
      resultStatus: dto.orderStatus,
      errorMessage: dto.errorMessage,
      createdAt: dto.createdAt,
    };
  }
}
