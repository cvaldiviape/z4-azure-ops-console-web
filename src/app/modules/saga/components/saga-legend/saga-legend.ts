import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { SagaDefinition } from '../../../../models/saga/saga-definition';
import { KafkaTopic } from '../../../../shared/components/kafka-topic/kafka-topic';

// Guía común a las pestañas del detalle: qué es cada flecha, caja y etiqueta de los diagramas.
@Component({
  selector: 'app-saga-legend',
  imports: [KafkaTopic],
  templateUrl: './saga-legend.html',
  styleUrl: './saga-legend.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SagaLegend {
  readonly definition = input.required<SagaDefinition>();
}
