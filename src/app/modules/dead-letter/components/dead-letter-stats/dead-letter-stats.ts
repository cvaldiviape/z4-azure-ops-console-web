import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DeadLetterCountDTO } from '../../../../models/response/dead-letter-count-dto';
import { StatusInfo } from '../../../../models/saga/saga-status-info';
import { DEAD_LETTER_STATUS_CODES, DEAD_LETTER_STATUSES, TOPIC_CONSUMERS } from '../../definitions/dead-letter-status';

interface StatusTotal {
  code: string;
  info: StatusInfo;
  total: number;
}

interface TopicTotal {
  topic: string;
  consumer: string;
  total: number;
}

const STATUS_ICONS: Record<string, string> = {
  PENDING: 'report',
  REPLAYED: 'replay',
  DISCARDED: 'block',
};

// Totales de la bandeja por estado, y de los pendientes por topic: dicen de un vistazo qué servicio está fallando.
@Component({
  selector: 'app-dead-letter-stats',
  imports: [MatIconModule, MatTooltipModule],
  templateUrl: './dead-letter-stats.html',
  styleUrl: './dead-letter-stats.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeadLetterStats {
  readonly counts = input.required<DeadLetterCountDTO[]>();
  readonly selectedStatus = input.required<string>();
  readonly selectedTopic = input.required<string>();
  readonly statusSelected = output<string>();
  readonly topicSelected = output<string>();

  protected readonly icons = STATUS_ICONS;
  protected readonly statusTotals = computed<StatusTotal[]>(() => this.sumByStatus());
  protected readonly pendingByTopic = computed<TopicTotal[]>(() => this.sumPendingByTopic());

  private sumByStatus(): StatusTotal[] {
    return DEAD_LETTER_STATUS_CODES.map((code) => {
      const total = this.counts()
        .filter((count) => count.status === code)
        .reduce((sum, count) => sum + count.total, 0);
      return { code, info: DEAD_LETTER_STATUSES[code], total };
    });
  }

  private sumPendingByTopic(): TopicTotal[] {
    return this.counts()
      .filter((count) => count.status === 'PENDING' && count.total > 0)
      .map((count) => ({ topic: count.originalTopic, consumer: TOPIC_CONSUMERS[count.originalTopic] ?? '', total: count.total }))
      .sort((first, second) => second.total - first.total);
  }
}
