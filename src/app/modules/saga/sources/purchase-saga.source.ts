import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { PageResponseDTO } from '../../../models/response/page-response-dto';
import { PurchaseSagaDetailDTO } from '../../../models/response/purchase-saga-detail-dto';
import { PurchaseSagaHistoryDTO } from '../../../models/response/purchase-saga-history-dto';
import { PurchaseSagaSummaryDTO } from '../../../models/response/purchase-saga-summary-dto';
import { ResponseDTO } from '../../../models/response/response-dto';
import { SagaDetailData } from '../../../models/saga/saga-detail-data';
import { SagaEvent } from '../../../models/saga/saga-event';
import { SagaQuery } from '../../../models/saga/saga-query';
import { SagaSummary } from '../../../models/saga/saga-summary';
import { PathRest } from '../static/path-rest';
import { SagaSource } from './saga-source';

// PurchaseSaga: se lee de order-service (/ops/purchase-sagas). La referencia es el orderId.
@Injectable({ providedIn: 'root' })
export class PurchaseSagaSource implements SagaSource {
  private readonly _http = inject(HttpClient);

  readonly type = 'purchase' as const;

  search(query: SagaQuery, page: number, size: number): Observable<PageResponseDTO<SagaSummary>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (query.statuses.length > 0) {
      params = params.set('status', query.statuses.join(','));
    }
    if (query.resultStatuses.length > 0) {
      params = params.set('orderStatus', query.resultStatuses.join(','));
    }

    return this._http
      .get<ResponseDTO<PageResponseDTO<PurchaseSagaSummaryDTO>>>(PathRest.PURCHASE_SAGAS, { params })
      .pipe(map((response) => ({ ...response.data, content: response.data.content.map((dto) => this.toSummary(dto)) })));
  }

  getDetail(referenceId: string): Observable<SagaDetailData> {
    const url = `${PathRest.PURCHASE_SAGAS}/${referenceId}`;

    return this._http.get<ResponseDTO<PurchaseSagaDetailDTO>>(url).pipe(
      map((response) => ({
        summary: this.toSummary(response.data.saga),
        events: response.data.timeline.map((dto) => this.toEvent(dto)),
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
