import { SagaDefinition } from '../../../models/saga/saga-definition';

// PurchaseSaga: la Saga de compra. order-service la orquesta y coordina a inventory y payment por Kafka.
export const PURCHASE_SAGA: SagaDefinition = {
  type: 'purchase',
  name: 'PurchaseSaga',
  title: 'Saga de compra',
  description: 'Reserva el stock y cobra el pedido. Si el cobro falla, libera el stock y cancela el pedido.',
  orchestrator: 'order-service',
  participants: ['order-service', 'inventory-service', 'payment-service'],
  reference: { label: 'Pedido', idName: 'orderId', statusEnum: 'OrderStatusEnum' },

  resultStatuses: {
    CREATED: { tone: 'neutral', label: 'Creado', description: 'El pedido se guardó y la Saga recién empieza.' },
    STOCK_RESERVED: { tone: 'info', label: 'Stock reservado', description: 'El stock está apartado (estado reservado para uso futuro).' },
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

  paths: [
    {
      id: 'success',
      title: 'Camino normal',
      kind: 'success',
      steps: [
        { title: 'Crear pedido', service: 'order-service', doneEvent: 'ORDER_CREATED' },
        { title: 'Reservar stock', service: 'inventory-service', command: 'RESERVE_STOCK', doneEvent: 'STOCK_RESERVED' },
        { title: 'Cobrar', service: 'payment-service', command: 'PAYMENT_REQUESTED', doneEvent: 'PAYMENT_APPROVED' },
        { title: 'Confirmar pedido', service: 'order-service', doneEvent: 'PAYMENT_APPROVED' },
      ],
    },
    {
      id: 'no-stock',
      title: 'Sin stock',
      kind: 'compensation',
      steps: [
        { title: 'Crear pedido', service: 'order-service', doneEvent: 'ORDER_CREATED' },
        { title: 'Reservar stock', service: 'inventory-service', command: 'RESERVE_STOCK', doneEvent: 'ORDER_CANCELLED', failed: true },
        { title: 'Cancelar pedido', service: 'order-service', doneEvent: 'ORDER_CANCELLED' },
      ],
    },
    {
      id: 'payment-failed',
      title: 'Pago rechazado (compensación)',
      kind: 'compensation',
      steps: [
        { title: 'Crear pedido', service: 'order-service', doneEvent: 'ORDER_CREATED' },
        { title: 'Reservar stock', service: 'inventory-service', command: 'RESERVE_STOCK', doneEvent: 'STOCK_RESERVED' },
        { title: 'Cobrar', service: 'payment-service', command: 'PAYMENT_REQUESTED', doneEvent: 'PAYMENT_FAILED', failed: true },
        { title: 'Liberar stock', service: 'inventory-service', command: 'RELEASE_STOCK', doneEvent: 'ORDER_CANCELLED' },
        { title: 'Cancelar pedido', service: 'order-service', doneEvent: 'ORDER_CANCELLED' },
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
