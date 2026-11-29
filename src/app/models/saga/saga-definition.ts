import { SagaType } from './saga-type';
import { StatusInfo } from './saga-status-info';

// Un mensaje de la Saga, como en un diagrama de secuencia:
// - local:   algo que el orquestador hace solo (guardar, confirmar, cancelar), sin pasar por Kafka.
// - command: el orquestador le pide algo a un participante (publica en Kafka).
// - event:   el participante responde al orquestador (publica en Kafka).
export interface SagaMessage {
  kind: 'local' | 'command' | 'event';
  from: string;
  to?: string; // solo command y event
  name: string; // RESERVE_STOCK, STOCK_RESERVED, ORDER_CREATED…
  description: string;
  topic?: string;
  doneEvent: string; // evento del historial de la Saga que prueba que este mensaje ya ocurrió
  failed?: boolean; // respuesta negativa (sin stock, pago rechazado)
  trigger?: string; // solo local: qué lo disparó (al recibir STOCK_RELEASED, por job programado…); se omite si el nombre ya lo dice
}

// Un camino posible de la Saga: el normal o uno de compensación.
export interface SagaPath {
  id: string;
  title: string;
  kind: 'success' | 'compensation';
  messages: SagaMessage[];
}

// Un cambio de estado posible: de un estado a otro, provocado por un evento.
export interface StateTransition {
  from: string;
  to: string;
  trigger: string; // evento que la provoca (ej. STOCK_RESERVED)
}

// Algo que cambia el estado sin venir de Kafka: una petición HTTP o un job del orquestador.
export interface LocalTrigger {
  source: string; // POST /orders, PurchaseSagaTimeoutScheduler…
  description: string;
  trigger?: string; // por job programado… (se omite si el nombre ya lo dice, como POST /orders)
}

export interface SagaEventInfo {
  label: string;
  service: string;
  icon: string;
}

// A quién espera la Saga según su último paso (para "esperando a …").
export interface SagaWaitingInfo {
  service: string;
  action: string;
}

// Todo lo que la consola necesita saber de un tipo de Saga para mostrarlo y explicarlo.
export interface SagaDefinition {
  type: SagaType;
  name: string;
  title: string;
  description: string;
  orchestrator: string;
  participants: string[];
  reference: { label: string; idName: string; statusEnum: string };
  resultStatuses: Record<string, StatusInfo>;
  events: Record<string, SagaEventInfo>;
  waitingFor: Record<string, SagaWaitingInfo>;
  localTriggers: Record<string, LocalTrigger>; // eventos del historial que no son mensajes de Kafka
  sagaTransitions: StateTransition[]; // transiciones de SagaStatusEnum que usa esta Saga
  resultTransitions: StateTransition[]; // transiciones del estado de la entidad (ej. OrderStatusEnum)
  paths: SagaPath[];
  // Elige qué camino siguió una Saga según los eventos de su historial.
  resolvePath: (events: Set<string>) => string;
}
