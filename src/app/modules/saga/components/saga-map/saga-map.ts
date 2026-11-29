import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { LocalTrigger, SagaDefinition, SagaMessage, SagaPath } from '../../../../models/saga/saga-definition';
import { SagaEvent } from '../../../../models/saga/saga-event';
import { SagaSequence } from '../saga-sequence/saga-sequence';
import { HistoryRecord, MessageState, SagaChange, SequenceMessage, toSequenceMessage } from '../saga-sequence/saga-sequence-message';

interface TakenPath {
  path: SagaPath;
  messages: SequenceMessage[];
}

const RUNNING_STATUSES = ['STARTED', 'IN_PROGRESS', 'COMPENSATING'];
const STOPPED_STATUSES = ['TIMED_OUT', 'FAILED'];

// Camino que siguió una instancia de la Saga: marca cada mensaje según su historial
// y le pega el cambio de estado de la Saga y la fila del historial que dejó.
@Component({
  selector: 'app-saga-map',
  imports: [MatIconModule, SagaSequence],
  templateUrl: './saga-map.html',
  styleUrl: './saga-map.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SagaMap {
  readonly definition = input.required<SagaDefinition>();
  readonly events = input.required<SagaEvent[]>();
  readonly sagaStatus = input.required<string>();

  protected readonly takenPath = computed<TakenPath>(() => this.buildTakenPath());

  private buildTakenPath(): TakenPath {
    const eventTypes = this.eventTypes();
    const takenPathId = this.definition().resolvePath(eventTypes);
    const path = this.definition().paths.find((candidate) => candidate.id === takenPathId) ?? this.definition().paths[0];
    const messages = this.addRecords(this.markMessages(path, eventTypes));
    return { path, messages: this.addTimeout(messages) };
  }

  private eventTypes(): Set<string> {
    return new Set(this.events().map((event) => event.eventType));
  }

  private markMessages(path: SagaPath, eventTypes: Set<string>): SequenceMessage[] {
    let foundFirstPending = false;

    return path.messages.map((message) => {
      if (eventTypes.has(message.doneEvent)) {
        return this.toMessage(message, message.failed ? 'failed' : 'done');
      }
      if (foundFirstPending) {
        return this.toMessage(message, 'pending');
      }
      foundFirstPending = true;
      return this.toMessage(message, this.stateOfNextMessage());
    });
  }

  // Une cada fila del historial con el primer mensaje recibido o local que la produjo: así el cambio de estado,
  // la hora, el eventId y el error aparecen junto al evento de Kafka que los provocó. Los comandos no dejan fila.
  private addRecords(messages: SequenceMessage[]): SequenceMessage[] {
    const events = this.events();
    const usedRows = new Set<number>();

    return messages.map((item) => {
      const index = events.findIndex((event) => event.eventType === item.message.doneEvent);
      const receivesOrIsLocal = item.message.kind !== 'command';
      if (index < 0 || !receivesOrIsLocal || usedRows.has(index) || item.state === 'pending') {
        return item;
      }
      usedRows.add(index);
      const record = this.toRecord(index);
      const sagaChange = this.toSagaChange(index);
      return { ...item, record, sagaChange };
    });
  }

  private toRecord(index: number): HistoryRecord {
    const events = this.events();
    const event = events[index];
    const previous = index > 0 ? events[index - 1] : null;
    const elapsedSeconds = previous ? (new Date(event.createdAt).getTime() - new Date(previous.createdAt).getTime()) / 1000 : null;
    return { at: event.createdAt, elapsedSeconds, eventId: event.eventId, errorMessage: event.errorMessage };
  }

  private toSagaChange(index: number): SagaChange | null {
    const events = this.events();
    const from = index > 0 ? events[index - 1].sagaStatus : null;
    const to = events[index].sagaStatus;
    const current = index === events.length - 1;
    return from === to ? null : { from, to, current };
  }

  // El timeout no es un mensaje de Kafka: lo marca un job del orquestador. Se dibuja justo después del evento que no llegó.
  private addTimeout(messages: SequenceMessage[]): SequenceMessage[] {
    const events = this.events();
    const index = events.findIndex((event) => event.eventType === 'SAGA_TIMED_OUT');
    const trigger = this.definition().localTriggers['SAGA_TIMED_OUT'] as LocalTrigger | undefined;
    if (index < 0 || !trigger) {
      return messages;
    }

    const timeoutMessage: SagaMessage = {
      kind: 'local',
      from: this.definition().orchestrator,
      name: trigger.source,
      description: trigger.description,
      trigger: trigger.trigger,
      doneEvent: 'SAGA_TIMED_OUT',
    };
    const record = this.toRecord(index);
    const sagaChange = this.toSagaChange(index);
    const timeoutRow: SequenceMessage = { ...this.toMessage(timeoutMessage, 'done'), record, sagaChange };

    const stoppedIndex = messages.findIndex((item) => item.state === 'stopped');
    const insertAt = stoppedIndex >= 0 ? stoppedIndex + 1 : messages.length;
    return [...messages.slice(0, insertAt), timeoutRow, ...messages.slice(insertAt)];
  }

  private stateOfNextMessage(): MessageState {
    const sagaStatus = this.sagaStatus();
    if (RUNNING_STATUSES.includes(sagaStatus)) {
      return 'current';
    }
    if (STOPPED_STATUSES.includes(sagaStatus)) {
      return 'stopped';
    }
    return 'pending';
  }

  private toMessage(message: SagaMessage, state: MessageState): SequenceMessage {
    return toSequenceMessage(this.definition().participants, message, state);
  }
}
