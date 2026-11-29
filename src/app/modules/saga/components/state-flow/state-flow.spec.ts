import { TestBed } from '@angular/core/testing';
import { SagaEvent } from '../../../../models/saga/saga-event';
import { PURCHASE_SAGA } from '../../definitions/purchase-saga.definition';
import { StateFlow } from './state-flow';

function event(eventType: string, sagaStatus: string, resultStatus: string, createdAt: string): SagaEvent {
  return { eventType, eventId: eventType, sagaStatus, resultStatus, errorMessage: null, createdAt };
}

// Compensación por pago rechazado: el pedido 'PAYMENT_PENDING' no cambia cuando llega PAYMENT_FAILED.
const COMPENSATED_EVENTS: SagaEvent[] = [
  event('ORDER_CREATED', 'STARTED', 'CREATED', '2026-11-22T15:40:30'),
  event('STOCK_RESERVED', 'IN_PROGRESS', 'PAYMENT_PENDING', '2026-11-22T15:40:31'),
  event('PAYMENT_FAILED', 'COMPENSATING', 'PAYMENT_PENDING', '2026-11-22T15:40:32'),
  event('ORDER_CANCELLED', 'COMPLETED', 'CANCELLED', '2026-11-22T15:40:33'),
];

async function renderFlow(statusField: 'sagaStatus' | 'resultStatus', events: SagaEvent[]) {
  const fixture = TestBed.createComponent(StateFlow);
  fixture.componentRef.setInput('definition', PURCHASE_SAGA);
  fixture.componentRef.setInput('events', events);
  fixture.componentRef.setInput('statusField', statusField);
  await fixture.whenStable();

  const element = fixture.nativeElement as HTMLElement;
  const rows = Array.from(element.querySelectorAll('.state-flow__row'));
  return {
    path: rows.map((row) => row.querySelector('.state-flow__to')?.textContent?.trim()),
    triggers: rows.map((row) => (row.querySelector('.state-flow__source') ?? row.querySelector('.state-flow__trigger'))?.textContent?.trim()),
    sources: rows.map((row) => {
      const eventMeta = row.querySelector('.state-flow__arrow .state-flow__meta')?.textContent?.trim();
      return eventMeta ? eventMeta.split(' · ')[0] : 'local';
    }),
    current: element.querySelector('.state-flow__state--current .state-flow__to')?.textContent?.trim(),
  };
}

describe('StateFlow · PurchaseSaga', () => {
  it('muestra cada cambio de la Saga con el evento y el servicio que lo provocó', async () => {
    const flow = await renderFlow('sagaStatus', COMPENSATED_EVENTS);

    expect(flow.path).toEqual(['STARTED', 'IN_PROGRESS', 'COMPENSATING', 'COMPLETED']);
    expect(flow.triggers).toEqual(['POST /orders', 'STOCK_RESERVED', 'PAYMENT_FAILED', 'STOCK_RELEASED']);
    expect(flow.sources).toEqual(['local', 'evento Kafka de inventory-service', 'evento Kafka de payment-service', 'evento Kafka de inventory-service']);
    expect(flow.current).toBe('COMPLETED');
  });

  it('en el pedido solo muestra los eventos que cambiaron su estado', async () => {
    const flow = await renderFlow('resultStatus', COMPENSATED_EVENTS);

    expect(flow.path).toEqual(['CREATED', 'PAYMENT_PENDING', 'CANCELLED']);
    expect(flow.triggers).toEqual(['POST /orders', 'STOCK_RESERVED', 'STOCK_RELEASED']);
  });

  it('muestra el timeout como paso local del orquestador y estado actual', async () => {
    const flow = await renderFlow('sagaStatus', [
      event('ORDER_CREATED', 'STARTED', 'CREATED', '2026-09-02T22:43:00'),
      event('SAGA_TIMED_OUT', 'TIMED_OUT', 'CREATED', '2026-09-02T22:48:00'),
    ]);

    expect(flow.path).toEqual(['STARTED', 'TIMED_OUT']);
    expect(flow.triggers).toEqual(['POST /orders', 'PurchaseSagaTimeoutScheduler']);
    expect(flow.sources).toEqual(['local', 'local']);
    expect(flow.current).toBe('TIMED_OUT');
  });
});
