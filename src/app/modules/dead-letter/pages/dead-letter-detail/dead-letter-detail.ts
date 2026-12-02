import { DatePipe, Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { DeadLetterDetailDTO } from '../../../../models/response/dead-letter-detail-dto';
import { StatusInfo } from '../../../../models/saga/saga-status-info';
import { KafkaTopic } from '../../../../shared/components/kafka-topic/kafka-topic';
import { StatusTag } from '../../../../shared/components/status-tag/status-tag';
import { SnackBarService } from '../../../../shared/services/snack-bar.service';
import { grafanaLogsUrl } from '../../../../shared/utils/grafana-logs-url';
import { DEAD_LETTER_STATUSES, TOPIC_CONSUMERS } from '../../definitions/dead-letter-status';
import { DeadLetterApiService } from '../../../../api/services/dead-letter-api.service';

type Resolution = 'replay' | 'discard';

const NOTE_MAX_LENGTH = 1000;

// Detalle de un mensaje del DLT: qué mensaje era, dónde falló, con qué error, y la acción para resolverlo.
@Component({
  selector: 'app-dead-letter-detail',
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatExpansionModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatTooltipModule,
    StatusTag,
    KafkaTopic,
  ],
  templateUrl: './dead-letter-detail.html',
  styleUrl: './dead-letter-detail.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeadLetterDetail {
  private readonly _router = inject(Router);
  private readonly _location = inject(Location);
  private readonly _deadLetterApiService = inject(DeadLetterApiService);
  private readonly _snackBarService = inject(SnackBarService);

  // Llega desde la ruta detail/:id gracias a withComponentInputBinding().
  readonly id = input.required<string>();

  protected readonly noteMaxLength = NOTE_MAX_LENGTH;
  protected readonly message = signal<DeadLetterDetailDTO | null>(null);
  protected readonly loading = signal(false);
  protected readonly notFound = signal(false);
  protected readonly note = signal('');
  protected readonly resolving = signal<Resolution | null>(null);

  protected readonly statusInfo = computed<StatusInfo | undefined>(() => this.findStatusInfo());
  protected readonly consumer = computed(() => this.findConsumer());
  protected readonly prettyPayload = computed(() => this.formatPayload());
  protected readonly canResolve = computed(() => this.note().trim().length > 0 && this.resolving() === null);
  protected readonly grafanaUrl = computed(() => grafanaLogsUrl(this.message()?.correlationId ?? ''));

  constructor() {
    effect((onCleanup) => {
      const id = Number(this.id());
      this.loading.set(true);
      this.notFound.set(false);
      this.note.set('');

      const subscription = this._deadLetterApiService.get(id).subscribe({
        next: (message) => {
          this.message.set(message);
          this.loading.set(false);
        },
        error: () => {
          this.message.set(null);
          this.notFound.set(true);
          this.loading.set(false);
        },
      });
      onCleanup(() => subscription.unsubscribe());
    });
  }

  // Si se llegó desde la lista, vuelve atrás (mismo filtro y página); si no (enlace directo), va a la lista.
  goBack(): void {
    const cameFromList = (history.state as { fromList?: boolean } | null)?.fromList === true;
    if (cameFromList) {
      this._location.back();
      return;
    }
    void this._router.navigate(['/admin/dead-letter/list']);
  }

  replay(): void {
    const id = Number(this.id());
    const note = this.note().trim();
    this.resolve('replay', this._deadLetterApiService.replay(id, note), 'Mensaje reprocesado: se volvió a publicar en su topic');
  }

  discard(): void {
    const id = Number(this.id());
    const note = this.note().trim();
    this.resolve('discard', this._deadLetterApiService.discard(id, note), 'Mensaje descartado');
  }

  copy(value: string | null, label: string): void {
    if (!value) {
      return;
    }
    void navigator.clipboard.writeText(value);
    this._snackBarService.showInfo(`${label} copiado`, 'bottom center', 2000);
  }

  shortClass(className: string | null): string {
    return className?.split('.').pop() ?? '';
  }

  private resolve(resolution: Resolution, request: Observable<DeadLetterDetailDTO>, successMessage: string): void {
    this.resolving.set(resolution);
    request.subscribe({
      next: (message) => {
        this.message.set(message);
        this.resolving.set(null);
        this._snackBarService.showInfo(successMessage, 'bottom center', 3000);
      },
      error: () => this.resolving.set(null),
    });
  }

  private findStatusInfo(): StatusInfo | undefined {
    const status = this.message()?.status;
    return status ? DEAD_LETTER_STATUSES[status] : undefined;
  }

  private findConsumer(): string {
    const originalTopic = this.message()?.originalTopic;
    return originalTopic ? (TOPIC_CONSUMERS[originalTopic] ?? '') : '';
  }

  // El payload se guarda tal cual llegó: si es JSON se indenta; si no (justo puede ser el motivo del fallo), se muestra crudo.
  private formatPayload(): string {
    const payload = this.message()?.payload ?? '';
    try {
      return JSON.stringify(JSON.parse(payload), null, 2);
    } catch {
      return payload;
    }
  }
}
