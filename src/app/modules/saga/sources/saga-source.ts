import { Observable } from 'rxjs';
import { PageResponseDTO } from '../../../models/response/page-response-dto';
import { SagaDetailData } from '../../../models/saga/saga-detail-data';
import { SagaSummary } from '../../../models/saga/saga-summary';
import { SagaType } from '../../../models/saga/saga-type';

// Cada tipo de Saga se lee de su propio servicio; la fuente lo traduce al formato común de la consola.
export interface SagaSource {
  readonly type: SagaType;
  search(statuses: string[], page: number, size: number): Observable<PageResponseDTO<SagaSummary>>;
  getDetail(referenceId: string): Observable<SagaDetailData>;
}
