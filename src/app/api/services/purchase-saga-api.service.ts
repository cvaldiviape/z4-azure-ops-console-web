import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponseDTO } from '../../models/response/page-response-dto';
import { PurchaseSagaDetailDTO } from '../../models/response/purchase-saga-detail-dto';
import { PurchaseSagaSummaryDTO } from '../../models/response/purchase-saga-summary-dto';
import { ResponseDTO } from '../../models/response/response-dto';

// order-service: lectura de las PurchaseSaga para la consola. La referencia es el orderId.
@Injectable({ providedIn: 'root' })
export class PurchaseSagaApiService {
  private readonly _http = inject(HttpClient);
  private readonly _baseUrl = `${environment.orderUrl}/ops/purchase-sagas`;

  // Sin estados no filtra. Varios estados se envían separados por coma (status=STARTED,IN_PROGRESS).
  search(statuses: string[], orderStatuses: string[], page: number, size: number): Observable<PageResponseDTO<PurchaseSagaSummaryDTO>> {
    const url = this._baseUrl;
    let params = new HttpParams().set('page', page).set('size', size);
    if (statuses.length > 0) {
      const status = statuses.join(',');
      params = params.set('status', status);
    }
    if (orderStatuses.length > 0) {
      const orderStatus = orderStatuses.join(',');
      params = params.set('orderStatus', orderStatus);
    }
    return this._http.get<ResponseDTO<PageResponseDTO<PurchaseSagaSummaryDTO>>>(url, { params }).pipe(map((response) => response.data));
  }

  getByOrderId(orderId: string): Observable<PurchaseSagaDetailDTO> {
    const url = `${this._baseUrl}/${orderId}`;
    return this._http.get<ResponseDTO<PurchaseSagaDetailDTO>>(url).pipe(map((response) => response.data));
  }
}
