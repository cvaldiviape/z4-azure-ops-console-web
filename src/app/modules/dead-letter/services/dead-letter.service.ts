import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { DeadLetterFilter } from '../../../models/dead-letter/dead-letter-filter';
import { ResolveDeadLetterRequestDTO } from '../../../models/request/resolve-dead-letter-request-dto';
import { DeadLetterCountDTO } from '../../../models/response/dead-letter-count-dto';
import { DeadLetterDetailDTO } from '../../../models/response/dead-letter-detail-dto';
import { DeadLetterSummaryDTO } from '../../../models/response/dead-letter-summary-dto';
import { PageResponseDTO } from '../../../models/response/page-response-dto';
import { ResponseDTO } from '../../../models/response/response-dto';
import { PathRest } from '../static/path-rest';

// Bandeja DLT de ops-service: mensajes que un consumidor no pudo procesar, con replay y descarte.
@Injectable({ providedIn: 'root' })
export class DeadLetterService {
  private readonly _http = inject(HttpClient);

  search(filter: DeadLetterFilter, page: number, size: number): Observable<PageResponseDTO<DeadLetterSummaryDTO>> {
    let params = new HttpParams().set('page', page).set('size', size);
    for (const [name, value] of Object.entries(filter)) {
      if (value) {
        params = params.set(name, value);
      }
    }

    return this._http
      .get<ResponseDTO<PageResponseDTO<DeadLetterSummaryDTO>>>(PathRest.DEAD_LETTERS, { params })
      .pipe(map((response) => response.data));
  }

  stats(): Observable<DeadLetterCountDTO[]> {
    const url = `${PathRest.DEAD_LETTERS}/stats`;
    return this._http.get<ResponseDTO<DeadLetterCountDTO[]>>(url).pipe(map((response) => response.data));
  }

  get(id: number): Observable<DeadLetterDetailDTO> {
    const url = `${PathRest.DEAD_LETTERS}/${id}`;
    return this._http.get<ResponseDTO<DeadLetterDetailDTO>>(url).pipe(map((response) => response.data));
  }

  replay(id: number, note: string): Observable<DeadLetterDetailDTO> {
    const url = `${PathRest.DEAD_LETTERS}/${id}/replay`;
    return this.resolve(url, note);
  }

  discard(id: number, note: string): Observable<DeadLetterDetailDTO> {
    const url = `${PathRest.DEAD_LETTERS}/${id}/discard`;
    return this.resolve(url, note);
  }

  private resolve(url: string, note: string): Observable<DeadLetterDetailDTO> {
    const requestDto: ResolveDeadLetterRequestDTO = { note };
    return this._http.post<ResponseDTO<DeadLetterDetailDTO>>(url, requestDto).pipe(map((response) => response.data));
  }
}
