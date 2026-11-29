import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { SagaDefinition } from '../../../../models/saga/saga-definition';
import { StatusInfo } from '../../../../models/saga/saga-status-info';
import { KafkaTopic } from '../../../../shared/components/kafka-topic/kafka-topic';
import { StatusTag } from '../../../../shared/components/status-tag/status-tag';
import { SnackBarService } from '../../../../shared/services/snack-bar.service';
import { SAGA_STATUSES } from '../../definitions/saga-status';
import { SequenceMessage } from './saga-sequence-message';

// Diagrama de secuencia de la Saga: una columna por servicio y una fila por mensaje de Kafka
// (comando del orquestador, evento de respuesta) o paso local. En la columna del orquestador se dibuja,
// con su propio color, cada cambio de estado de la Saga que provocó ese mensaje.
// Lo usan el detalle (camino de una instancia) y la guía (caminos posibles, con reference).
@Component({
  selector: 'app-saga-sequence',
  imports: [DatePipe, NgTemplateOutlet, MatIconModule, MatTooltipModule, KafkaTopic, StatusTag],
  templateUrl: './saga-sequence.html',
  styleUrl: './saga-sequence.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SagaSequence {
  private readonly _snackBarService = inject(SnackBarService);

  readonly definition = input.required<SagaDefinition>();
  readonly messages = input.required<SequenceMessage[]>();
  readonly reference = input(false);

  protected readonly participants = computed(() => this.definition().participants);

  isOrchestrator(participant: string): boolean {
    return participant === this.definition().orchestrator;
  }

  orchestratorColumn(): number {
    return this.participants().indexOf(this.definition().orchestrator) + 2;
  }

  sagaStatusInfo(status: string): StatusInfo | undefined {
    return SAGA_STATUSES[status] as StatusInfo | undefined;
  }

  copyEventId(eventId: string): void {
    void navigator.clipboard.writeText(eventId);
    this._snackBarService.showInfo('eventId copiado', 'bottom center', 2000);
  }
}
