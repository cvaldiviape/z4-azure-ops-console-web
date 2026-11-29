import { TestBed } from '@angular/core/testing';
import { SagaEvent } from '../../../../models/saga/saga-event';
import { PURCHASE_SAGA } from '../../definitions/purchase-saga.definition';
import { SagaMap } from './saga-map';

function event(eventType: string, sagaStatus: string, resultStatus: string): SagaEvent {
  return { eventType, eventId: eventType, sagaStatus, resultStatus, errorMessage: null, createdAt: '2026-11-22T15:40:30' };
}

// Renderiza el mapa y devuelve, por camino, el estado de cada paso leído desde las clases CSS.
async function renderMap(events: SagaEvent[], sagaStatus: string) {
  const fixture = TestBed.createComponent(SagaMap);
  fixture.componentRef.setInput('definition', PURCHASE_SAGA);
  fixture.componentRef.setInput('events', events);
  fixture.componentRef.setInput('sagaStatus', sagaStatus);
  await fixture.whenStable();

  const element = fixture.nativeElement as HTMLElement;
  const paths = Array.from(element.querySelectorAll('.saga-map__path'));
  return paths.map((path) => ({
    title: path.querySelector('.saga-map__path-title')?.textContent?.trim(),
    taken: path.classList.contains('saga-map__path--taken'),
    states: Array.from(path.querySelectorAll('.saga-map__step')).map((step) => step.className.match(/saga-map__step--(\w+)/)?.[1]),
  }));
}

describe('SagaMap · PurchaseSaga', () => {
  it('marca el camino normal completo cuando el pago se aprobó', async () => {
    const paths = await renderMap(
      [event('ORDER_CREATED', 'STARTED', 'CREATED'), event('STOCK_RESERVED', 'IN_PROGRESS', 'PAYMENT_PENDING'), event('PAYMENT_APPROVED', 'COMPLETED', 'CONFIRMED')],
      'COMPLETED',
    );

    expect(paths[0]).toEqual({ title: 'Camino normal', taken: true, states: ['done', 'done', 'done', 'done'] });
  });

  it('muestra en curso el paso que espera respuesta', async () => {
    const paths = await renderMap([event('ORDER_CREATED', 'STARTED', 'CREATED'), event('STOCK_RESERVED', 'IN_PROGRESS', 'PAYMENT_PENDING')], 'IN_PROGRESS');

    expect(paths[0].states).toEqual(['done', 'done', 'current', 'pending']);
  });

  it('marca detenido el paso donde ocurrió el timeout', async () => {
    const paths = await renderMap([event('ORDER_CREATED', 'STARTED', 'CREATED'), event('SAGA_TIMED_OUT', 'TIMED_OUT', 'CREATED')], 'TIMED_OUT');

    expect(paths[0].states).toEqual(['done', 'stopped', 'pending', 'pending']);
  });

  it('elige la compensación cuando el pago fue rechazado', async () => {
    const paths = await renderMap(
      [
        event('ORDER_CREATED', 'STARTED', 'CREATED'),
        event('STOCK_RESERVED', 'IN_PROGRESS', 'PAYMENT_PENDING'),
        event('PAYMENT_FAILED', 'COMPENSATING', 'PAYMENT_PENDING'),
        event('ORDER_CANCELLED', 'COMPLETED', 'CANCELLED'),
      ],
      'COMPLETED',
    );

    expect(paths[0]).toEqual({ title: 'Pago rechazado (compensación)', taken: true, states: ['done', 'done', 'failed', 'done', 'done'] });
  });

  it('elige "Sin stock" cuando se canceló sin reservar', async () => {
    const paths = await renderMap([event('ORDER_CREATED', 'STARTED', 'CREATED'), event('ORDER_CANCELLED', 'COMPLETED', 'CANCELLED')], 'COMPLETED');

    expect(paths[0]).toEqual({ title: 'Sin stock', taken: true, states: ['done', 'failed', 'done'] });
  });
});
