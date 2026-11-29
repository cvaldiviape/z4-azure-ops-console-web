import { SagaType } from './saga-type';
import { StatusInfo } from './saga-status-info';

// Un paso del recorrido: quién lo ejecuta y con qué evento se considera hecho.
export interface SagaPathStep {
  title: string;
  service: string;
  command?: string;
  doneEvent: string;
  failed?: boolean; // el paso respondió, pero con un resultado negativo (sin stock, pago rechazado)
}

// Un camino posible de la Saga: el normal o uno de compensación.
export interface SagaPath {
  id: string;
  title: string;
  kind: 'success' | 'compensation';
  steps: SagaPathStep[];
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
  paths: SagaPath[];
  // Elige qué camino siguió una Saga según los eventos de su historial.
  resolvePath: (events: Set<string>) => string;
}
