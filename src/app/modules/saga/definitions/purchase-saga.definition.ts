import { SagaDefinition } from '../../../models/saga/saga-definition';

const ORDER = 'order-service';
const INVENTORY = 'inventory-service';
const PAYMENT = 'payment-service';
const RESERVATION_REQUESTS = 'inventory-reservation-requests-topic';
const RESERVATION_RESULTS = 'inventory-reservation-results-topic';
const PAYMENT_REQUESTS = 'payment-processing-requests-topic';
const PAYMENT_RESULTS = 'payment-processing-results-topic';
const ORDER_STATUS_EVENTS = 'order-status-events-topic';

// PurchaseSaga: la Saga de compra. order-service la orquesta y coordina a inventory y payment por Kafka.
export const PURCHASE_SAGA: SagaDefinition = {
  type: 'purchase',
  name: 'PurchaseSaga',
  title: 'Saga de compra',
  description: 'Reserva el stock y cobra el pedido. Si el cobro falla, libera el stock y cancela el pedido.',
  orchestrator: ORDER,
  participants: [ORDER, INVENTORY, PAYMENT],
  reference: { label: 'Pedido', idName: 'orderId', statusEnum: 'OrderStatusEnum' },

  resultStatuses: {
    CREATED: { tone: 'neutral', label: 'Creado', description: 'El pedido se guardó y la Saga recién empieza.' },
    PAYMENT_PENDING: { tone: 'info', label: 'Pago pendiente', description: 'Stock reservado; falta la respuesta de payment-service.' },
    CONFIRMED: { tone: 'success', label: 'Confirmado', description: 'Stock reservado y pago aprobado: la compra se completó.' },
    CANCELLED: { tone: 'neutral', label: 'Cancelado', description: 'No había stock, o el pago fue rechazado y el stock se liberó.' },
  },

  events: {
    ORDER_CREATED: { label: 'Pedido creado, Saga iniciada', service: 'order-service', icon: 'shopping_cart' },
    STOCK_RESERVED: { label: 'Stock reservado', service: 'inventory-service', icon: 'inventory_2' },
    STOCK_NOT_AVAILABLE: { label: 'Sin stock disponible', service: 'inventory-service', icon: 'remove_shopping_cart' },
    PAYMENT_APPROVED: { label: 'Pago aprobado', service: 'payment-service', icon: 'credit_card' },
    PAYMENT_FAILED: { label: 'Pago rechazado', service: 'payment-service', icon: 'credit_card_off' },
    STOCK_RELEASED: { label: 'Stock liberado', service: 'inventory-service', icon: 'undo' },
    ORDER_CANCELLED: { label: 'Pedido cancelado', service: 'order-service', icon: 'cancel' },
    SAGA_TIMED_OUT: { label: 'Tiempo de espera agotado', service: 'order-service', icon: 'timer_off' },
  },

  waitingFor: {
    ORDER_CREATED: { service: 'inventory-service', action: 'reservar el stock (RESERVE_STOCK)' },
    STOCK_RESERVED: { service: 'payment-service', action: 'cobrar el pedido (PAYMENT_REQUESTED)' },
    PAYMENT_FAILED: { service: 'inventory-service', action: 'liberar el stock (RELEASE_STOCK)' },
  },

  // ORDER_CREATED y SAGA_TIMED_OUT quedan en el historial, pero no viajan por Kafka.
  localTriggers: {
    ORDER_CREATED: { source: 'POST /orders', description: 'Se crea el pedido y nace la Saga' },
    SAGA_TIMED_OUT: { source: 'PurchaseSagaTimeoutScheduler', description: 'Nadie respondió a tiempo: marca la Saga como vencida', trigger: 'por job programado' },
  },

  // Solo las transiciones que hoy asignan las estrategias de order-service (PurchaseSagaStateManager y el timeout).
  sagaTransitions: [
    { from: 'STARTED', to: 'IN_PROGRESS', trigger: 'STOCK_RESERVED' },
    { from: 'STARTED', to: 'COMPLETED', trigger: 'STOCK_NOT_AVAILABLE' },
    { from: 'IN_PROGRESS', to: 'COMPLETED', trigger: 'PAYMENT_APPROVED' },
    { from: 'IN_PROGRESS', to: 'COMPENSATING', trigger: 'PAYMENT_FAILED' },
    { from: 'COMPENSATING', to: 'COMPLETED', trigger: 'STOCK_RELEASED' },
    { from: 'STARTED', to: 'TIMED_OUT', trigger: 'SAGA_TIMED_OUT' },
    { from: 'IN_PROGRESS', to: 'TIMED_OUT', trigger: 'SAGA_TIMED_OUT' },
    { from: 'COMPENSATING', to: 'TIMED_OUT', trigger: 'SAGA_TIMED_OUT' },
  ],

  resultTransitions: [
    { from: 'CREATED', to: 'PAYMENT_PENDING', trigger: 'STOCK_RESERVED' },
    { from: 'CREATED', to: 'CANCELLED', trigger: 'STOCK_NOT_AVAILABLE' },
    { from: 'PAYMENT_PENDING', to: 'CONFIRMED', trigger: 'PAYMENT_APPROVED' },
    { from: 'PAYMENT_PENDING', to: 'CANCELLED', trigger: 'STOCK_RELEASED' },
  ],

  // Cada camino como secuencia de mensajes entre order-service (orquestador) y los participantes.
  // RESERVE_STOCK se publica en la misma transacción que ORDER_CREATED; por eso ambos se prueban con ORDER_CREATED.
  paths: [
    {
      id: 'success',
      title: 'Camino normal',
      kind: 'success',
      messages: [
        { kind: 'local', from: ORDER, name: 'POST /orders', description: 'Se crea el pedido y nace la Saga', doneEvent: 'ORDER_CREATED' },
        { kind: 'command', from: ORDER, to: INVENTORY, name: 'RESERVE_STOCK', description: 'Pide reservar el stock', topic: RESERVATION_REQUESTS, doneEvent: 'ORDER_CREATED' },
        { kind: 'event', from: INVENTORY, to: ORDER, name: 'STOCK_RESERVED', description: 'Responde: stock reservado', topic: RESERVATION_RESULTS, doneEvent: 'STOCK_RESERVED' },
        { kind: 'command', from: ORDER, to: PAYMENT, name: 'PAYMENT_REQUESTED', description: 'Pide cobrar el pedido', topic: PAYMENT_REQUESTS, doneEvent: 'STOCK_RESERVED' },
        { kind: 'event', from: PAYMENT, to: ORDER, name: 'PAYMENT_APPROVED', description: 'Responde: pago aprobado', topic: PAYMENT_RESULTS, doneEvent: 'PAYMENT_APPROVED' },
      ],
    },
    {
      id: 'no-stock',
      title: 'Sin stock',
      kind: 'compensation',
      messages: [
        { kind: 'local', from: ORDER, name: 'POST /orders', description: 'Se crea el pedido y nace la Saga', doneEvent: 'ORDER_CREATED' },
        { kind: 'command', from: ORDER, to: INVENTORY, name: 'RESERVE_STOCK', description: 'Pide reservar el stock', topic: RESERVATION_REQUESTS, doneEvent: 'ORDER_CREATED' },
        { kind: 'event', from: INVENTORY, to: ORDER, name: 'STOCK_NOT_AVAILABLE', description: 'Responde: no hay stock', topic: RESERVATION_RESULTS, doneEvent: 'ORDER_CANCELLED', failed: true },
        { kind: 'local', from: ORDER, name: 'ORDER_CANCELLED', description: 'Cancela el pedido y completa la Saga', trigger: 'al recibir STOCK_NOT_AVAILABLE', topic: ORDER_STATUS_EVENTS, doneEvent: 'ORDER_CANCELLED' },
      ],
    },
    {
      id: 'payment-failed',
      title: 'Pago rechazado (compensación)',
      kind: 'compensation',
      messages: [
        { kind: 'local', from: ORDER, name: 'POST /orders', description: 'Se crea el pedido y nace la Saga', doneEvent: 'ORDER_CREATED' },
        { kind: 'command', from: ORDER, to: INVENTORY, name: 'RESERVE_STOCK', description: 'Pide reservar el stock', topic: RESERVATION_REQUESTS, doneEvent: 'ORDER_CREATED' },
        { kind: 'event', from: INVENTORY, to: ORDER, name: 'STOCK_RESERVED', description: 'Responde: stock reservado', topic: RESERVATION_RESULTS, doneEvent: 'STOCK_RESERVED' },
        { kind: 'command', from: ORDER, to: PAYMENT, name: 'PAYMENT_REQUESTED', description: 'Pide cobrar el pedido', topic: PAYMENT_REQUESTS, doneEvent: 'STOCK_RESERVED' },
        { kind: 'event', from: PAYMENT, to: ORDER, name: 'PAYMENT_FAILED', description: 'Responde: pago rechazado', topic: PAYMENT_RESULTS, doneEvent: 'PAYMENT_FAILED', failed: true },
        { kind: 'command', from: ORDER, to: INVENTORY, name: 'RELEASE_STOCK', description: 'Compensa: pide liberar el stock', topic: RESERVATION_REQUESTS, doneEvent: 'PAYMENT_FAILED' },
        { kind: 'event', from: INVENTORY, to: ORDER, name: 'STOCK_RELEASED', description: 'Responde: stock liberado', topic: RESERVATION_RESULTS, doneEvent: 'ORDER_CANCELLED' },
        { kind: 'local', from: ORDER, name: 'ORDER_CANCELLED', description: 'Cancela el pedido y completa la Saga', trigger: 'al recibir STOCK_RELEASED', topic: ORDER_STATUS_EVENTS, doneEvent: 'ORDER_CANCELLED' },
      ],
    },
  ],

  // STOCK_NOT_AVAILABLE y STOCK_RELEASED quedan en el historial como ORDER_CANCELLED: se distinguen por PAYMENT_FAILED.
  resolvePath: (events) => {
    if (events.has('PAYMENT_FAILED')) {
      return 'payment-failed';
    }
    if (events.has('ORDER_CANCELLED') && !events.has('STOCK_RESERVED')) {
      return 'no-stock';
    }
    return 'success';
  },
};
