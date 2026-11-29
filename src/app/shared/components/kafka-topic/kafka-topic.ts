import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';

// Nombre de un topic de Kafka, con su propia etiqueta para no confundirlo con el nombre del mensaje.
@Component({
  selector: 'app-kafka-topic',
  imports: [MatTooltipModule],
  templateUrl: './kafka-topic.html',
  styleUrl: './kafka-topic.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KafkaTopic {
  readonly name = input.required<string>();
}
