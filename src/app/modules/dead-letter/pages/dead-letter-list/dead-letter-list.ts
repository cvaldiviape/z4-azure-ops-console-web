import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { DeadLetterFilter } from '../../../../models/dead-letter/dead-letter-filter';
import { DeadLetterCountDTO } from '../../../../models/response/dead-letter-count-dto';
import { DeadLetterSummaryDTO } from '../../../../models/response/dead-letter-summary-dto';
import { KafkaTopic } from '../../../../shared/components/kafka-topic/kafka-topic';
import { StatusTag } from '../../../../shared/components/status-tag/status-tag';
import { relativeTime } from '../../../../shared/utils/relative-time';
import { DEAD_LETTER_STATUS_CODES, DEAD_LETTER_STATUSES, TOPIC_CONSUMERS } from '../../definitions/dead-letter-status';
import { DeadLetterApiService } from '../../../../api/services/dead-letter-api.service';
import { DeadLetterStats } from '../../components/dead-letter-stats/dead-letter-stats';

const PAGE_SIZE = 20;
const ALL = 'all';
const DEFAULT_STATUS = 'PENDING';

interface QueryState {
  status: string;
  topic: string;
  orderId: string;
  page: number;
}

// Bandeja DLT. Filtros y página viajan en la URL (?status=&topic=&orderId=&page=)
// para que "Volver" desde el detalle regrese al mismo lugar. Por defecto muestra los pendientes.
@Component({
  selector: 'app-dead-letter-list',
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    MatTableModule,
    MatPaginatorModule,
    MatChipsModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatProgressBarModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    StatusTag,
    KafkaTopic,
    DeadLetterStats,
  ],
  templateUrl: './dead-letter-list.html',
  styleUrl: './dead-letter-list.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeadLetterList {
  private readonly _router = inject(Router);
  private readonly _deadLetterApiService = inject(DeadLetterApiService);

  // Llegan desde los query params gracias a withComponentInputBinding().
  readonly status = input<string | undefined>();
  readonly topic = input<string | undefined>();
  readonly orderId = input<string | undefined>();
  readonly page = input<string | undefined>();

  protected readonly statuses = DEAD_LETTER_STATUSES;
  protected readonly statusCodes = DEAD_LETTER_STATUS_CODES;
  protected readonly all = ALL;
  protected readonly displayedColumns = ['message', 'status', 'origin', 'error', 'order', 'actions'];
  protected readonly pageSize = PAGE_SIZE;

  protected readonly messages = signal<DeadLetterSummaryDTO[]>([]);
  protected readonly counts = signal<DeadLetterCountDTO[]>([]);
  protected readonly totalElements = signal(0);
  protected readonly loading = signal(false);
  protected readonly orderIdInput = signal('');
  private readonly reloadTick = signal(0);

  protected readonly query = computed<QueryState>(() => this.readQuery());
  protected readonly topics = computed<string[]>(() => this.collectTopics());

  constructor() {
    effect(() => this.orderIdInput.set(this.query().orderId));

    effect((onCleanup) => {
      const query = this.query();
      this.reloadTick();
      const filter = this.toFilter(query);
      this.loading.set(true);

      const subscription = this._deadLetterApiService.search(filter, query.page, PAGE_SIZE).subscribe({
        next: (page) => {
          this.messages.set(page.content);
          this.totalElements.set(page.totalElements);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
      onCleanup(() => subscription.unsubscribe());
    });

    this.loadStats();
  }

  onStatusChange(status: string | undefined): void {
    // Al tocar el chip ya elegido, Material lo deselecciona (undefined): se mantiene el filtro actual.
    if (status !== undefined) {
      this.navigate({ ...this.query(), status, page: 0 });
    }
  }

  onTopicChange(topic: string): void {
    this.navigate({ ...this.query(), topic, page: 0 });
  }

  searchOrder(): void {
    const orderId = this.orderIdInput().trim();
    this.navigate({ ...this.query(), orderId, page: 0 });
  }

  clearOrder(): void {
    this.navigate({ ...this.query(), orderId: '', page: 0 });
  }

  onPageChange(event: PageEvent): void {
    this.navigate({ ...this.query(), page: event.pageIndex });
  }

  refresh(): void {
    this.reloadTick.update((tick) => tick + 1);
    this.loadStats();
  }

  openDetail(message: DeadLetterSummaryDTO): void {
    // Marca que se llegó desde la lista: así "Volver" regresa al mismo filtro y página.
    void this._router.navigate(['/admin/dead-letter/detail', message.id], { state: { fromList: true } });
  }

  consumerOf(topic: string): string {
    return TOPIC_CONSUMERS[topic] ?? '';
  }

  received(message: DeadLetterSummaryDTO): string {
    return relativeTime(message.receivedAt);
  }

  shortClass(className: string | null): string {
    return className?.split('.').pop() ?? '';
  }

  private loadStats(): void {
    this._deadLetterApiService.stats().subscribe((counts) => this.counts.set(counts));
  }

  private readQuery(): QueryState {
    return {
      status: this.status() ?? DEFAULT_STATUS,
      topic: this.topic() ?? ALL,
      orderId: this.orderId() ?? '',
      page: Number(this.page() ?? 0),
    };
  }

  private toFilter(query: QueryState): DeadLetterFilter {
    return {
      status: query.status === ALL ? undefined : query.status,
      originalTopic: query.topic === ALL ? undefined : query.topic,
      aggregateId: query.orderId || undefined,
    };
  }

  // Los topics conocidos más los que aparezcan en las estadísticas (por si se agrega un consumidor nuevo).
  private collectTopics(): string[] {
    const topics = new Set([...Object.keys(TOPIC_CONSUMERS), ...this.counts().map((count) => count.originalTopic)]);
    return [...topics].sort();
  }

  private navigate(query: QueryState): void {
    const queryParams = {
      status: query.status === DEFAULT_STATUS ? undefined : query.status,
      topic: query.topic === ALL ? undefined : query.topic,
      orderId: query.orderId || undefined,
      page: query.page > 0 ? query.page : undefined,
    };
    void this._router.navigate(['/admin/dead-letter/list'], { queryParams });
  }
}
