import { DatePipe, Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { environment } from '../../../../../environments/environment';
import { SagaDefinition, SagaWaitingInfo } from '../../../../models/saga/saga-definition';
import { SagaDetailData } from '../../../../models/saga/saga-detail-data';
import { StatusInfo } from '../../../../models/saga/saga-status-info';
import { SagaType } from '../../../../models/saga/saga-type';
import { StatusTag } from '../../../../shared/components/status-tag/status-tag';
import { SnackBarService } from '../../../../shared/services/snack-bar.service';
import { relativeTime } from '../../../../shared/utils/relative-time';
import { SAGA_DEFINITIONS, SAGA_TYPES } from '../../definitions/saga-definitions';
import { SAGA_STATUSES, WAITING_SAGA_STATUSES } from '../../definitions/saga-status';
import { SagaSourceRegistry } from '../../sources/saga-source-registry';
import { SagaLegend } from '../saga-legend/saga-legend';
import { SagaMap } from '../saga-map/saga-map';
import { StateFlow } from '../state-flow/state-flow';

// Detalle de una instancia de Saga: qué Saga es, en qué estado está, por qué camino fue y sus eventos.
@Component({
  selector: 'app-saga-detail',
  imports: [
    DatePipe,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatProgressBarModule,
    MatTabsModule,
    StatusTag,
    StateFlow,
    SagaLegend,
    SagaMap,
  ],
  templateUrl: './saga-detail.html',
  styleUrl: './saga-detail.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SagaDetail {
  private readonly _router = inject(Router);
  private readonly _location = inject(Location);
  private readonly _sagaSourceRegistry = inject(SagaSourceRegistry);
  private readonly _snackBarService = inject(SnackBarService);

  // Llegan desde la ruta detail/:type/:referenceId gracias a withComponentInputBinding().
  readonly type = input.required<string>();
  readonly referenceId = input.required<string>();

  protected readonly detail = signal<SagaDetailData | null>(null);
  protected readonly loading = signal(false);
  protected readonly notFound = signal(false);

  protected readonly sagaType = computed<SagaType>(() => this.resolveType());
  protected readonly definition = computed<SagaDefinition>(() => SAGA_DEFINITIONS[this.sagaType()]);
  protected readonly sagaStatusInfo = computed<StatusInfo | undefined>(() => this.findSagaStatusInfo());
  protected readonly resultStatusInfo = computed<StatusInfo | undefined>(() => this.findResultStatusInfo());
  protected readonly waitingFor = computed<SagaWaitingInfo | null>(() => this.findWaitingFor());
  protected readonly durationInSeconds = computed(() => this.calculateDuration());
  protected readonly lastActivity = computed(() => this.calculateLastActivity());
  protected readonly grafanaUrl = computed(() => this.buildGrafanaUrl());

  constructor() {
    effect((onCleanup) => {
      const source = this._sagaSourceRegistry.get(this.sagaType());
      const referenceId = this.referenceId();
      this.loading.set(true);
      this.notFound.set(false);

      const subscription = source.getDetail(referenceId).subscribe({
        next: (detail) => {
          this.detail.set(detail);
          this.loading.set(false);
        },
        error: () => {
          this.detail.set(null);
          this.notFound.set(true);
          this.loading.set(false);
        },
      });
      onCleanup(() => subscription.unsubscribe());
    });
  }

  // Si se llegó desde la lista, vuelve atrás (mismo filtro y página); si no (buscador, enlace), va a la lista.
  goBack(): void {
    const cameFromList = (history.state as { fromList?: boolean } | null)?.fromList === true;
    if (cameFromList) {
      this._location.back();
      return;
    }
    void this._router.navigate(['/admin/saga/list'], { queryParams: { type: this.sagaType() } });
  }

  copyCorrelationId(): void {
    const correlationId = this.detail()?.summary.correlationId;
    if (!correlationId) {
      return;
    }
    void navigator.clipboard.writeText(correlationId);
    this._snackBarService.showInfo('correlationId copiado', 'bottom center', 2000);
  }

  private resolveType(): SagaType {
    const type = this.type() as SagaType;
    return SAGA_TYPES.includes(type) ? type : SAGA_TYPES[0];
  }

  private findSagaStatusInfo(): StatusInfo | undefined {
    const sagaStatus = this.detail()?.summary.sagaStatus;
    return sagaStatus ? SAGA_STATUSES[sagaStatus] : undefined;
  }

  private findResultStatusInfo(): StatusInfo | undefined {
    const resultStatus = this.detail()?.summary.resultStatus;
    return resultStatus ? (this.definition().resultStatuses[resultStatus] as StatusInfo | undefined) : undefined;
  }

  private findWaitingFor(): SagaWaitingInfo | null {
    const summary = this.detail()?.summary;
    if (!summary || !WAITING_SAGA_STATUSES.includes(summary.sagaStatus)) {
      return null;
    }
    return (this.definition().waitingFor[summary.currentStep] as SagaWaitingInfo | undefined) ?? null;
  }

  private calculateDuration(): number | null {
    const events = this.detail()?.events ?? [];
    if (events.length < 2) {
      return null;
    }
    const firstEventAt = new Date(events[0].createdAt).getTime();
    const lastEventAt = new Date(events[events.length - 1].createdAt).getTime();
    return (lastEventAt - firstEventAt) / 1000;
  }

  private calculateLastActivity(): string {
    const summary = this.detail()?.summary;
    return summary ? relativeTime(summary.updatedAt ?? summary.createdAt) : '—';
  }

  // Abre Grafana Explore con los logs de esta Saga en todos los servicios (por su correlationId).
  private buildGrafanaUrl(): string {
    const correlationId = this.detail()?.summary.correlationId ?? '';
    const query = `{service_name=~".+"} |= "${correlationId}"`;
    const panes = { logs: { datasource: 'loki', queries: [{ refId: 'A', expr: query }], range: { from: 'now-7d', to: 'now' } } };
    const encodedPanes = encodeURIComponent(JSON.stringify(panes));
    return `${environment.grafanaUrl}/explore?schemaVersion=1&panes=${encodedPanes}`;
  }
}
