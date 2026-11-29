import { TestBed } from '@angular/core/testing';
import { DeadLetterCountDTO } from '../../../../models/response/dead-letter-count-dto';
import { DeadLetterStats } from './dead-letter-stats';

async function renderStats(counts: DeadLetterCountDTO[]) {
  const fixture = TestBed.createComponent(DeadLetterStats);
  fixture.componentRef.setInput('counts', counts);
  fixture.componentRef.setInput('selectedStatus', 'PENDING');
  fixture.componentRef.setInput('selectedTopic', 'all');
  await fixture.whenStable();

  const element = fixture.nativeElement as HTMLElement;
  return {
    totals: Array.from(element.querySelectorAll('.stats__total')).map((span) => span.textContent?.trim()),
    labels: Array.from(element.querySelectorAll('.stats__label')).map((span) => span.textContent?.trim()),
    topics: Array.from(element.querySelectorAll('.stats__topic')).map((button) => ({
      name: button.querySelector('.stats__topic-name')?.textContent?.trim(),
      consumer: button.querySelector('.stats__topic-consumer')?.textContent?.trim(),
      total: button.querySelector('.stats__topic-total')?.textContent?.trim(),
    })),
  };
}

describe('DeadLetterStats', () => {
  it('suma los mensajes de todos los topics por estado', async () => {
    const stats = await renderStats([
      { originalTopic: 'payment-processing-requests-topic', status: 'PENDING', total: 2 },
      { originalTopic: 'inventory-reservation-requests-topic', status: 'PENDING', total: 3 },
      { originalTopic: 'payment-processing-requests-topic', status: 'REPLAYED', total: 1 },
    ]);

    expect(stats.totals).toEqual(['5', '1', '0']);
    expect(stats.labels).toEqual(['Pendientes', 'Reprocesado', 'Descartados']);
  });

  it('lista los pendientes por topic, el de más mensajes primero, con el servicio que falló', async () => {
    const stats = await renderStats([
      { originalTopic: 'payment-processing-requests-topic', status: 'PENDING', total: 2 },
      { originalTopic: 'inventory-reservation-requests-topic', status: 'PENDING', total: 3 },
      { originalTopic: 'payment-processing-results-topic', status: 'DISCARDED', total: 4 },
    ]);

    expect(stats.topics).toEqual([
      { name: 'inventory-reservation-requests-topic', consumer: 'inventory-service', total: '3' },
      { name: 'payment-processing-requests-topic', consumer: 'payment-service', total: '2' },
    ]);
  });

  it('no muestra la fila de topics cuando no hay pendientes', async () => {
    const stats = await renderStats([{ originalTopic: 'payment-processing-requests-topic', status: 'REPLAYED', total: 1 }]);

    expect(stats.topics).toEqual([]);
  });
});
