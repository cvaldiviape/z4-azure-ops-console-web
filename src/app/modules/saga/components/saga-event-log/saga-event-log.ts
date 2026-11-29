import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { SagaDefinition } from '../../../../models/saga/saga-definition';
import { SagaEvent } from '../../../../models/saga/saga-event';
import { StatusInfo } from '../../../../models/saga/saga-status-info';
import { StatusTag } from '../../../../shared/components/status-tag/status-tag';
import { SAGA_STATUSES } from '../../definitions/saga-status';

interface LogEntry {
  event: SagaEvent;
  label: string;
  service: string;
  icon: string;
  previousSagaStatus: string | null;
  elapsedSeconds: number;
}

// Registro técnico de la Saga: cada evento que la hizo cambiar de estado, quién lo produjo
// y cómo quedaron el estado de la Saga y el resultado.
@Component({
  selector: 'app-saga-event-log',
  imports: [DatePipe, MatIconModule, StatusTag],
  templateUrl: './saga-event-log.html',
  styleUrl: './saga-event-log.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SagaEventLog {
  readonly definition = input.required<SagaDefinition>();
  readonly events = input.required<SagaEvent[]>();

  protected readonly sagaStatuses = SAGA_STATUSES;
  protected readonly entries = computed<LogEntry[]>(() => this.buildEntries());

  resultInfo(code: string): StatusInfo | undefined {
    return this.definition().resultStatuses[code] as StatusInfo | undefined;
  }

  private buildEntries(): LogEntry[] {
    const events = this.events();
    const startedAt = events.length > 0 ? new Date(events[0].createdAt).getTime() : 0;

    return events.map((event, index) => {
      const eventInfo = this.definition().events[event.eventType] as SagaDefinition['events'][string] | undefined;
      const createdAt = new Date(event.createdAt).getTime();
      return {
        event,
        label: eventInfo?.label ?? event.eventType,
        service: eventInfo?.service ?? '—',
        icon: eventInfo?.icon ?? 'radio_button_checked',
        previousSagaStatus: index > 0 ? events[index - 1].sagaStatus : null,
        elapsedSeconds: (createdAt - startedAt) / 1000,
      };
    });
  }
}
