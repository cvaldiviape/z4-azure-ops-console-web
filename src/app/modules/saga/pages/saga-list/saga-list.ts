import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { SagaDefinition, SagaWaitingInfo } from '../../../../models/saga/saga-definition';
import { SagaQuery } from '../../../../models/saga/saga-query';
import { SagaSummary } from '../../../../models/saga/saga-summary';
import { SagaType } from '../../../../models/saga/saga-type';
import { StatusTag } from '../../../../shared/components/status-tag/status-tag';
import { relativeTime } from '../../../../shared/utils/relative-time';
import { SAGA_DEFINITIONS, SAGA_TYPES } from '../../definitions/saga-definitions';
import { SAGA_STATUSES, WAITING_SAGA_STATUSES } from '../../definitions/saga-status';
import { SagaSourceRegistry } from '../../sources/saga-source-registry';
import { SagaGuide } from '../../components/saga-guide/saga-guide';

const PAGE_SIZE = 20;
const ALL = 'all';

interface ListQuery {
  type: SagaType;
  status: string;
  result: string;
  page: number;
}

// Lista de instancias de una Saga. Los filtros usan los mismos códigos que muestra la tabla (estado de la Saga y de su entidad).
// Tipo, filtros y página viajan en la URL (?type=&status=&result=&page=)
// para que "Volver" desde el detalle regrese al mismo lugar.
@Component({
  selector: 'app-saga-list',
  imports: [
    DatePipe,
    MatTableModule,
    MatPaginatorModule,
    MatChipsModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatProgressBarModule,
    MatFormFieldModule,
    MatSelectModule,
    StatusTag,
    SagaGuide,
  ],
  templateUrl: './saga-list.html',
  styleUrl: './saga-list.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SagaList {
  private readonly _router = inject(Router);
  private readonly _sagaSourceRegistry = inject(SagaSourceRegistry);

  // Llegan desde los query params gracias a withComponentInputBinding().
  readonly type = input<string | undefined>();
  readonly status = input<string | undefined>();
  readonly result = input<string | undefined>();
  readonly page = input<string | undefined>();

  protected readonly sagaTypes = SAGA_TYPES;
  protected readonly definitions = SAGA_DEFINITIONS;
  protected readonly sagaStatusCodes = Object.keys(SAGA_STATUSES);
  protected readonly all = ALL;
  protected readonly sagaStatuses = SAGA_STATUSES;
  protected readonly displayedColumns = ['reference', 'sagaStatus', 'currentStep', 'resultStatus', 'updatedAt', 'actions'];
  protected readonly pageSize = PAGE_SIZE;

  protected readonly sagas = signal<SagaSummary[]>([]);
  protected readonly totalElements = signal(0);
  protected readonly loading = signal(false);

  protected readonly selectedType = computed<SagaType>(() => this.resolveType());
  protected readonly definition = computed<SagaDefinition>(() => SAGA_DEFINITIONS[this.selectedType()]);
  protected readonly resultStatusCodes = computed(() => Object.keys(this.definition().resultStatuses));
  protected readonly selectedStatus = computed(() => this.status() ?? ALL);
  protected readonly selectedResult = computed(() => this.result() ?? ALL);
  protected readonly pageIndex = computed(() => Number(this.page() ?? 0));

  constructor() {
    effect((onCleanup) => {
      const source = this._sagaSourceRegistry.get(this.selectedType());
      const query = this.buildQuery();
      const pageIndex = this.pageIndex();
      this.loading.set(true);

      const subscription = source.search(query, pageIndex, PAGE_SIZE).subscribe({
        next: (page) => {
          this.sagas.set(page.content);
          this.totalElements.set(page.totalElements);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
      onCleanup(() => subscription.unsubscribe());
    });
  }

  onTypeChange(type: SagaType | undefined): void {
    // Cada tipo de Saga tiene su propia entidad: el filtro de resultado no aplica al cambiar de tipo.
    if (type !== undefined) {
      this.navigateToList({ type, status: this.selectedStatus(), result: ALL, page: 0 });
    }
  }

  onStatusChange(status: string): void {
    this.navigateToList({ ...this.currentQuery(), status, page: 0 });
  }

  onResultChange(result: string): void {
    this.navigateToList({ ...this.currentQuery(), result, page: 0 });
  }

  onPageChange(event: PageEvent): void {
    this.navigateToList({ ...this.currentQuery(), page: event.pageIndex });
  }

  openDetail(saga: SagaSummary): void {
    // Marca que se llegó desde la lista: así "Volver" regresa al mismo filtro y página.
    void this._router.navigate(['/admin/saga/detail', saga.type, saga.referenceId], { state: { fromList: true } });
  }

  waitingFor(saga: SagaSummary): SagaWaitingInfo | null {
    const isWaiting = WAITING_SAGA_STATUSES.includes(saga.sagaStatus);
    return isWaiting ? (this.definition().waitingFor[saga.currentStep] ?? null) : null;
  }

  eventService(eventType: string): string {
    const eventInfo = this.definition().events[eventType] as SagaDefinition['events'][string] | undefined;
    return eventInfo?.service ?? '';
  }

  lastActivity(saga: SagaSummary): string {
    return relativeTime(saga.updatedAt ?? saga.createdAt);
  }

  private buildQuery(): SagaQuery {
    const statuses = this.selectedStatus() === ALL ? [] : [this.selectedStatus()];
    const resultStatuses = this.selectedResult() === ALL ? [] : [this.selectedResult()];
    return { statuses, resultStatuses };
  }

  private currentQuery(): ListQuery {
    return { type: this.selectedType(), status: this.selectedStatus(), result: this.selectedResult(), page: this.pageIndex() };
  }

  private resolveType(): SagaType {
    const type = this.type() as SagaType | undefined;
    return type && SAGA_TYPES.includes(type) ? type : SAGA_TYPES[0];
  }

  private navigateToList(query: ListQuery): void {
    const queryParams = {
      type: query.type,
      status: query.status === ALL ? undefined : query.status,
      result: query.result === ALL ? undefined : query.result,
      page: query.page > 0 ? query.page : undefined,
    };
    void this._router.navigate(['/admin/saga/list'], { queryParams });
  }
}
