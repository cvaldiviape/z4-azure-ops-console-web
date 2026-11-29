import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { SagaDefinition, SagaPath, SagaPathStep } from '../../../../models/saga/saga-definition';
import { SagaEvent } from '../../../../models/saga/saga-event';

type StepState = 'done' | 'failed' | 'current' | 'stopped' | 'pending';

interface MapStep {
  step: SagaPathStep;
  state: StepState;
}

interface MapPath {
  path: SagaPath;
  taken: boolean;
  steps: MapStep[];
}

const RUNNING_STATUSES = ['STARTED', 'IN_PROGRESS', 'COMPENSATING'];
const STOPPED_STATUSES = ['TIMED_OUT', 'FAILED'];

const STATE_ICON: Record<StepState, string> = {
  done: 'check',
  failed: 'close',
  current: 'more_horiz',
  stopped: 'pause',
  pending: 'radio_button_unchecked',
};

const STATE_TEXT: Record<StepState, string> = {
  done: 'Hecho',
  failed: 'Respondió con error',
  current: 'En curso: esperando respuesta',
  stopped: 'Detenido aquí',
  pending: 'Pendiente',
};

// Mapa de la Saga: todos los caminos que define su tipo, con el que siguió esta instancia resaltado
// y cada paso marcado (hecho, con error, en curso, detenido o pendiente).
@Component({
  selector: 'app-saga-map',
  imports: [MatIconModule, MatTooltipModule],
  templateUrl: './saga-map.html',
  styleUrl: './saga-map.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SagaMap {
  readonly definition = input.required<SagaDefinition>();
  readonly events = input.required<SagaEvent[]>();
  readonly sagaStatus = input.required<string>();

  protected readonly stateIcon = STATE_ICON;
  protected readonly stateText = STATE_TEXT;
  protected readonly paths = computed<MapPath[]>(() => this.buildPaths());

  private buildPaths(): MapPath[] {
    const eventTypes = new Set(this.events().map((event) => event.eventType));
    const takenPathId = this.definition().resolvePath(eventTypes);

    const paths = this.definition().paths.map((path) => {
      const taken = path.id === takenPathId;
      const steps = taken ? this.markSteps(path, eventTypes) : path.steps.map((step) => ({ step, state: 'pending' as StepState }));
      return { path, taken, steps };
    });

    // El camino que siguió va primero; los demás quedan como referencia.
    return paths.sort((first, second) => Number(second.taken) - Number(first.taken));
  }

  private markSteps(path: SagaPath, eventTypes: Set<string>): MapStep[] {
    let foundFirstPending = false;

    return path.steps.map((step) => {
      if (eventTypes.has(step.doneEvent)) {
        return { step, state: step.failed ? 'failed' : 'done' };
      }
      if (foundFirstPending) {
        return { step, state: 'pending' };
      }
      foundFirstPending = true;
      return { step, state: this.stateOfNextStep() };
    });
  }

  private stateOfNextStep(): StepState {
    const sagaStatus = this.sagaStatus();
    if (RUNNING_STATUSES.includes(sagaStatus)) {
      return 'current';
    }
    if (STOPPED_STATUSES.includes(sagaStatus)) {
      return 'stopped';
    }
    return 'pending';
  }
}
