import { SagaEvent } from './saga-event';
import { SagaSummary } from './saga-summary';

export interface SagaDetailData {
  summary: SagaSummary;
  events: SagaEvent[];
}
