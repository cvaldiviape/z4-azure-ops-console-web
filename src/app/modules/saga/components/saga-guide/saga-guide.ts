import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { SagaDefinition, SagaMessage, SagaPath } from '../../../../models/saga/saga-definition';
import { SAGA_STATUS_ENUM, SAGA_STATUSES } from '../../definitions/saga-status';
import { StatusTag } from '../../../../shared/components/status-tag/status-tag';
import { SagaLegend } from '../saga-legend/saga-legend';
import { SagaSequence } from '../saga-sequence/saga-sequence';
import { SagaChange, SequenceMessage, toSequenceMessage } from '../saga-sequence/saga-sequence-message';

interface GuidePath {
  path: SagaPath;
  messages: SequenceMessage[];
}

const INITIAL_SAGA_STATUS = 'STARTED';

// Guía plegable de la Saga: qué es y quién participa; en pestañas, qué significa cada estado y por qué caminos puede ir.
@Component({
  selector: 'app-saga-guide',
  imports: [MatExpansionModule, MatIconModule, MatTabsModule, StatusTag, SagaLegend, SagaSequence],
  templateUrl: './saga-guide.html',
  styleUrl: './saga-guide.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SagaGuide {
  readonly definition = input.required<SagaDefinition>();

  protected readonly sagaStatusEnum = SAGA_STATUS_ENUM;
  protected readonly sagaStatuses = Object.entries(SAGA_STATUSES);
  protected readonly paths = computed<GuidePath[]>(() => this.buildPaths());

  resultStatuses(): [string, SagaDefinition['resultStatuses'][string]][] {
    return Object.entries(this.definition().resultStatuses);
  }

  private buildPaths(): GuidePath[] {
    return this.definition().paths.map((path) => {
      const messages = path.messages.map((message, index) => this.toGuideMessage(message, index));
      return { path, messages };
    });
  }

  // Camino de ejemplo: sin instancia, pero con el cambio de estado de la Saga que provoca cada mensaje.
  private toGuideMessage(message: SagaMessage, index: number): SequenceMessage {
    const state = message.failed ? 'failed' : 'reference';
    const sequenceMessage = toSequenceMessage(this.definition().participants, message, state);
    const sagaChange = this.findSagaChange(message, index);
    return { ...sequenceMessage, sagaChange };
  }

  private findSagaChange(message: SagaMessage, index: number): SagaChange | null {
    if (index === 0) {
      return { from: null, to: INITIAL_SAGA_STATUS, current: false };
    }
    if (message.kind !== 'event') {
      return null;
    }
    const transition = this.definition().sagaTransitions.find((candidate) => candidate.trigger === message.name);
    return transition ? { from: transition.from, to: transition.to, current: false } : null;
  }
}
