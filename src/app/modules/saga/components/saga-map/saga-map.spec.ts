import { TestBed } from '@angular/core/testing';
import { SagaEvent } from '../../../../models/saga/saga-event';
import { PURCHASE_SAGA } from '../../definitions/purchase-saga.definition';
import { SagaMap } from './saga-map';

function event(eventType: string, sagaStatus: string, resultStatus: string): SagaEvent {
  return { eventType, eventId: eventType, sagaStatus, resultStatus, errorMessage: null, createdAt: '2026-11-22T15:40:30' };
}

// Renderiza el mapa y devuelve el camino que siguió la Saga y el estado de cada mensaje (leído de las clases CSS).
async function renderMap(events: SagaEvent[], sagaStatus: string) {
  const fixture = TestBed.createComponent(SagaMap);
  fixture.componentRef.setInput('definition', PURCHASE_SAGA);
  fixture.componentRef.setInput('events', events);
  fixture.componentRef.setInput('sagaStatus', sagaStatus);
  await fixture.whenStable();

  const element = fixture.nativeElement as HTMLElement;
  const firstSequence = element.querySelector('.sequence') as HTMLElement;
  return {
    title: element.querySelector('.saga-map__path-title')?.textContent?.trim(),
    states: Array.from(firstSequence.querySelectorAll('.sequence__row')).map((row) => row.className.match(/sequence__row--(\w+)/)?.[1]),
    sagaStates: Array.from(firstSequence.querySelectorAll('.saga-state__to')).map((tag) => tag.textContent?.trim()),
    current: firstSequence.querySelector('.saga-state--current .saga-state__to')?.textContent?.trim(),
    elapsed: Array.from(firstSequence.querySelectorAll('.record__elapsed')).map((span) => span.textContent?.trim()),
    errors: Array.from(firstSequence.querySelectorAll('.record__error')).map((span) => span.textContent?.replace('error_outline', '').trim()),
  };
}

describe('SagaMap · PurchaseSaga', () => {
  it('muestra bajo cada evento el tiempo desde el registro anterior y el error si lo hubo', async () => {
    const map = await renderMap(
      [
        { ...event('ORDER_CREATED', 'STARTED', 'CREATED'), createdAt: '2026-11-22T15:40:30.000' },
        { ...event('STOCK_RESERVED', 'IN_PROGRESS', 'PAYMENT_PENDING'), createdAt: '2026-11-22T15:40:31.500' },
        { ...event('PAYMENT_FAILED', 'COMPENSATING', 'PAYMENT_PENDING'), createdAt: '2026-11-22T15:40:34.000', errorMessage: 'Tarjeta rechazada' },
      ],
      'COMPENSATING',
    );

    // POST /orders es la primera fila: no tiene tiempo desde la anterior.
    expect(map.elapsed).toEqual(['+1.5 s', '+2.5 s']);
    expect(map.errors).toEqual(['Tarjeta rechazada']);
  });

  it('marca todos los mensajes del camino normal cuando el pago se aprobó', async () => {
    const map = await renderMap(
      [event('ORDER_CREATED', 'STARTED', 'CREATED'), event('STOCK_RESERVED', 'IN_PROGRESS', 'PAYMENT_PENDING'), event('PAYMENT_APPROVED', 'COMPLETED', 'CONFIRMED')],
      'COMPLETED',
    );

    expect(map.title).toBe('Camino normal');
    expect(map.states).toEqual(['done', 'done', 'done', 'done', 'done']);
    // Estado de la Saga junto a POST /orders, STOCK_RESERVED y PAYMENT_APPROVED (los comandos no lo cambian).
    expect(map.sagaStates).toEqual(['STARTED', 'IN_PROGRESS', 'COMPLETED']);
    expect(map.current).toBe('COMPLETED');
  });

  it('marca como esperando el evento que todavía no llega', async () => {
    const map = await renderMap([event('ORDER_CREATED', 'STARTED', 'CREATED'), event('STOCK_RESERVED', 'IN_PROGRESS', 'PAYMENT_PENDING')], 'IN_PROGRESS');

    // POST /orders, RESERVE_STOCK, STOCK_RESERVED y PAYMENT_REQUESTED hechos; PAYMENT_APPROVED esperando.
    expect(map.states).toEqual(['done', 'done', 'done', 'done', 'current']);
  });

  it('marca detenido el evento que nunca llegó cuando hubo timeout', async () => {
    const map = await renderMap([event('ORDER_CREATED', 'STARTED', 'CREATED'), event('SAGA_TIMED_OUT', 'TIMED_OUT', 'CREATED')], 'TIMED_OUT');

    // RESERVE_STOCK se envió, STOCK_RESERVED no llegó y el scheduler marcó el timeout justo después.
    expect(map.states).toEqual(['done', 'done', 'stopped', 'done', 'pending', 'pending']);
    expect(map.sagaStates).toEqual(['STARTED', 'TIMED_OUT']);
    expect(map.current).toBe('TIMED_OUT');
  });

  it('sigue la compensación cuando el pago fue rechazado', async () => {
    const map = await renderMap(
      [
        event('ORDER_CREATED', 'STARTED', 'CREATED'),
        event('STOCK_RESERVED', 'IN_PROGRESS', 'PAYMENT_PENDING'),
        event('PAYMENT_FAILED', 'COMPENSATING', 'PAYMENT_PENDING'),
        event('ORDER_CANCELLED', 'COMPLETED', 'CANCELLED'),
      ],
      'COMPLETED',
    );

    expect(map.title).toBe('Pago rechazado (compensación)');
    expect(map.states).toEqual(['done', 'done', 'done', 'done', 'failed', 'done', 'done', 'done']);
    expect(map.sagaStates).toEqual(['STARTED', 'IN_PROGRESS', 'COMPENSATING', 'COMPLETED']);
  });

  it('sigue "Sin stock" cuando se canceló sin reservar', async () => {
    const map = await renderMap([event('ORDER_CREATED', 'STARTED', 'CREATED'), event('ORDER_CANCELLED', 'COMPLETED', 'CANCELLED')], 'COMPLETED');

    expect(map.title).toBe('Sin stock');
    expect(map.states).toEqual(['done', 'done', 'failed', 'done']);
    expect(map.sagaStates).toEqual(['STARTED', 'COMPLETED']);
  });
});
