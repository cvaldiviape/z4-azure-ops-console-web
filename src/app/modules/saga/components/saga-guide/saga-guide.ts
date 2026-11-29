import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { SagaDefinition } from '../../../../models/saga/saga-definition';
import { SAGA_STATUS_ENUM, SAGA_STATUSES } from '../../definitions/saga-status';
import { StatusTag } from '../../../../shared/components/status-tag/status-tag';

// Guía plegable: qué es la Saga, quién participa y qué significa cada estado que aparece en la tabla.
@Component({
  selector: 'app-saga-guide',
  imports: [MatExpansionModule, MatIconModule, StatusTag],
  templateUrl: './saga-guide.html',
  styleUrl: './saga-guide.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SagaGuide {
  readonly definition = input.required<SagaDefinition>();

  protected readonly sagaStatusEnum = SAGA_STATUS_ENUM;
  protected readonly sagaStatuses = Object.entries(SAGA_STATUSES);

  resultStatuses(): [string, SagaDefinition['resultStatuses'][string]][] {
    return Object.entries(this.definition().resultStatuses);
  }
}
