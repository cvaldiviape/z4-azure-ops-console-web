import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DeadLetterFilter } from '../../models/dead-letter/dead-letter-filter';
import { ResolveDeadLetterRequestDTO } from '../../models/request/resolve-dead-letter-request-dto';
import { DeadLetterCountDTO } from '../../models/response/dead-letter-count-dto';
import { DeadLetterDetailDTO } from '../../models/response/dead-letter-detail-dto';
import { DeadLetterSummaryDTO } from '../../models/response/dead-letter-summary-dto';
import { PageResponseDTO } from '../../models/response/page-response-dto';
import { ResponseDTO } from '../../models/response/response-dto';

// ops-service: bandeja DLT, mensajes que un consumidor no pudo procesar, con replay y descarte.
@Injectable({ providedIn: 'root' })
export class DeadLetterApiService {
  private readonly _http = inject(HttpClient);
  private readonly _baseUrl = `${environment.opsUrl}/ops/dead-letters`;

  search(filter: DeadLetterFilter, page: number, size: number): Observable<PageResponseDTO<DeadLetterSummaryDTO>> {
    const url = this._baseUrl;
    const listFilterEntries = Object.entries(filter);
    let params = new HttpParams().set('page', page).set('size', size);
    for (const [name, value] of listFilterEntries) {
      if (value) {
        params = params.set(name, value);
      }
    }
    return this._http.get<ResponseDTO<PageResponseDTO<DeadLetterSummaryDTO>>>(url, { params }).pipe(map((response) => response.data));
  }

  stats(): Observable<DeadLetterCountDTO[]> {
    const url = `${this._baseUrl}/stats`;
    return this._http.get<ResponseDTO<DeadLetterCountDTO[]>>(url).pipe(map((response) => response.data));
  }

  get(id: number): Observable<DeadLetterDetailDTO> {
    const url = `${this._baseUrl}/${id}`;
    return this._http.get<ResponseDTO<DeadLetterDetailDTO>>(url).pipe(map((response) => response.data));
  }

  replay(id: number, note: string): Observable<DeadLetterDetailDTO> {
    const url = `${this._baseUrl}/${id}/replay`;
    return this.resolve(url, note);
  }

  discard(id: number, note: string): Observable<DeadLetterDetailDTO> {
    const url = `${this._baseUrl}/${id}/discard`;
    return this.resolve(url, note);
  }

  private resolve(url: string, note: string): Observable<DeadLetterDetailDTO> {
    const requestDto: ResolveDeadLetterRequestDTO = { note };
    return this._http.post<ResponseDTO<DeadLetterDetailDTO>>(url, requestDto).pipe(map((response) => response.data));
  }
}
