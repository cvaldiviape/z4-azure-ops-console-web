import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { SagaDefinition, SagaWaitingInfo } from '../../../../models/saga/saga-definition';
import { SagaSummary } from '../../../../models/saga/saga-summary';
import { SagaType } from '../../../../models/saga/saga-type';
import { StatusTag } from '../../../../shared/components/status-tag/status-tag';
import { relativeTime } from '../../../../shared/utils/relative-time';
import { SAGA_DEFINITIONS, SAGA_TYPES } from '../../definitions/saga-definitions';
import { SAGA_STATUSES, SAGA_STATUS_FILTERS, WAITING_SAGA_STATUSES } from '../../definitions/saga-status';
import { SagaSourceRegistry } from '../../sources/saga-source-registry';
import { SagaGuide } from '../saga-guide/saga-guide';

const PAGE_SIZE = 20;

// Lista de instancias de una Saga. Tipo, filtro y página viajan en la URL (?type=&status=&page=)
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
  readonly page = input<string | undefined>();

  protected readonly sagaTypes = SAGA_TYPES;
  protected readonly definitions = SAGA_DEFINITIONS;
  protected readonly statusFilters = SAGA_STATUS_FILTERS;
  protected readonly sagaStatuses = SAGA_STATUSES;
  protected readonly displayedColumns = ['reference', 'sagaStatus', 'currentStep', 'resultStatus', 'updatedAt', 'actions'];
  protected readonly pageSize = PAGE_SIZE;

  protected readonly sagas = signal<SagaSummary[]>([]);
  protected readonly totalElements = signal(0);
  protected readonly loading = signal(false);

  protected readonly selectedType = computed<SagaType>(() => this.resolveType());
  protected readonly definition = computed<SagaDefinition>(() => SAGA_DEFINITIONS[this.selectedType()]);
  protected readonly selectedFilter = computed(() => this.status() ?? 'all');
  protected readonly pageIndex = computed(() => Number(this.page() ?? 0));

  constructor() {
    effect((onCleanup) => {
      const source = this._sagaSourceRegistry.get(this.selectedType());
      const statuses = this.statusFilters.find((filter) => filter.id === this.selectedFilter())?.statuses ?? [];
      const pageIndex = this.pageIndex();
      this.loading.set(true);

      const subscription = source.search(statuses, pageIndex, PAGE_SIZE).subscribe({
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
    if (type !== undefined) {
      this.navigateToList(type, this.selectedFilter(), 0);
    }
  }

  onFilterChange(filterId: string | undefined): void {
    // Al tocar el chip ya elegido, Material lo deselecciona (undefined): se mantiene el filtro actual.
    if (filterId !== undefined) {
      this.navigateToList(this.selectedType(), filterId, 0);
    }
  }

  onPageChange(event: PageEvent): void {
    this.navigateToList(this.selectedType(), this.selectedFilter(), event.pageIndex);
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

  private resolveType(): SagaType {
    const type = this.type() as SagaType | undefined;
    return type && SAGA_TYPES.includes(type) ? type : SAGA_TYPES[0];
  }

  private navigateToList(type: SagaType, filterId: string, pageIndex: number): void {
    const queryParams = {
      type,
      status: filterId === 'all' ? undefined : filterId,
      page: pageIndex > 0 ? pageIndex : undefined,
    };
    void this._router.navigate(['/admin/saga/list'], { queryParams });
  }
}
