import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { LocalTrigger, SagaDefinition, SagaEventInfo, StateTransition } from '../../../../models/saga/saga-definition';
import { SagaEvent } from '../../../../models/saga/saga-event';
import { StatusInfo } from '../../../../models/saga/saga-status-info';
import { KafkaTopic } from '../../../../shared/components/kafka-topic/kafka-topic';
import { StatusTag } from '../../../../shared/components/status-tag/status-tag';
import { SAGA_STATUS_ENUM, SAGA_STATUSES } from '../../definitions/saga-status';

// Un cambio de estado de esta instancia. Si vino de Kafka: qué evento y de qué servicio.
// Si fue local: qué lo disparó en el orquestador (una petición HTTP, un job).
interface FlowRow {
  from: string | null; // null en el estado inicial
  to: string;
  at: string;
  elapsedSeconds: number | null; // desde el cambio anterior; null en el primero
  local: LocalTrigger | null;
  event: { name: string; description: string; service: string; topic: string | null; column: number } | null;
}

// Flujo de un estado (el de la Saga o el de la entidad) dibujado por servicio, como el diagrama de mensajes.
// El estado vive en el orquestador: cada cambio se dibuja en su columna, con la flecha del evento que lo provocó.
@Component({
  selector: 'app-state-flow',
  imports: [DatePipe, NgTemplateOutlet, MatIconModule, MatTooltipModule, KafkaTopic, StatusTag],
  templateUrl: './state-flow.html',
  styleUrl: './state-flow.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StateFlow {
  readonly definition = input.required<SagaDefinition>();
  readonly events = input.required<SagaEvent[]>();
  readonly statusField = input.required<'sagaStatus' | 'resultStatus'>();

  protected readonly participants = computed(() => this.definition().participants);
  protected readonly orchestratorColumn = computed(() => this.columnOf(this.definition().orchestrator));
  protected readonly enumName = computed(() =>
    this.statusField() === 'sagaStatus' ? SAGA_STATUS_ENUM : this.definition().reference.statusEnum,
  );
  protected readonly rows = computed<FlowRow[]>(() => this.buildRows());

  statusInfo(status: string): StatusInfo | undefined {
    const statuses = this.statusField() === 'sagaStatus' ? SAGA_STATUSES : this.definition().resultStatuses;
    return statuses[status] as StatusInfo | undefined;
  }

  isOrchestrator(participant: string): boolean {
    return participant === this.definition().orchestrator;
  }

  // Recorre el historial y se queda solo con las filas donde el estado cambió.
  private buildRows(): FlowRow[] {
    const statusField = this.statusField();
    const rows: FlowRow[] = [];

    for (const event of this.events()) {
      const status = event[statusField];
      const previous = rows.at(-1);
      if (previous?.to === status) {
        continue;
      }
      const trigger = previous ? (this.findTransition(previous.to, status)?.trigger ?? event.eventType) : event.eventType;
      const elapsedSeconds = previous ? (new Date(event.createdAt).getTime() - new Date(previous.at).getTime()) / 1000 : null;
      rows.push(this.toRow(previous?.to ?? null, status, trigger, event.createdAt, elapsedSeconds));
    }
    return rows;
  }

  private toRow(from: string | null, to: string, trigger: string, at: string, elapsedSeconds: number | null): FlowRow {
    const localTrigger = this.definition().localTriggers[trigger] as LocalTrigger | undefined;
    if (localTrigger) {
      return { from, to, at, elapsedSeconds, local: localTrigger, event: null };
    }

    const eventInfo = this.definition().events[trigger] as SagaEventInfo | undefined;
    const service = eventInfo?.service ?? this.definition().orchestrator;
    const event = {
      name: trigger,
      description: eventInfo?.label ?? trigger,
      service,
      topic: this.findTopic(trigger),
      column: this.columnOf(service),
    };
    return { from, to, at, elapsedSeconds, local: null, event };
  }

  private findTransition(from: string, to: string): StateTransition | undefined {
    const transitions = this.statusField() === 'sagaStatus' ? this.definition().sagaTransitions : this.definition().resultTransitions;
    return transitions.find((transition) => transition.from === from && transition.to === to);
  }

  private findTopic(eventName: string): string | null {
    for (const path of this.definition().paths) {
      const message = path.messages.find((candidate) => candidate.kind === 'event' && candidate.name === eventName);
      if (message?.topic) {
        return message.topic;
      }
    }
    return null;
  }

  // Una columna por servicio, en el orden de la definición (el orquestador va primero).
  private columnOf(service: string): number {
    return this.participants().indexOf(service) + 1;
  }
}
