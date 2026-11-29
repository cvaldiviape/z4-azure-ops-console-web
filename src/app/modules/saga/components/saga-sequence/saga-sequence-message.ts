import { SagaMessage } from '../../../../models/saga/saga-definition';

// done/failed/current/stopped/pending: cómo le fue al mensaje en una instancia. reference: camino de ejemplo (guía), sin instancia.
export type MessageState = 'done' | 'failed' | 'current' | 'stopped' | 'pending' | 'reference';

// Cómo cambió el estado de la Saga con este mensaje (solo eventos recibidos y pasos locales).
export interface SagaChange {
  from: string | null; // null en el estado inicial
  to: string;
  current: boolean;
}

// Fila del historial de la Saga que dejó este mensaje: cuándo pasó, cuánto tardó desde la anterior, su eventId y el error si lo hubo.
export interface HistoryRecord {
  at: string;
  elapsedSeconds: number | null; // null en la primera fila
  eventId: string;
  errorMessage: string | null;
}

// Una fila del diagrama de secuencia.
export interface SequenceMessage {
  message: SagaMessage;
  state: MessageState;
  icon: string;
  statusText: string;
  fromColumn: number;
  toColumn: number;
  sagaChange: SagaChange | null;
  record: HistoryRecord | null;
}

const STATE_ICON: Record<MessageState, string> = {
  done: 'check',
  failed: 'close',
  current: 'hourglass_top',
  stopped: 'pause',
  pending: 'radio_button_unchecked',
  reference: '',
};

// Cómo se lee el estado según el tipo de mensaje.
const STATUS_TEXT: Record<SagaMessage['kind'], Record<MessageState, string>> = {
  local: { done: 'hecho', failed: 'hecho', current: 'en curso', stopped: 'no ocurrió', pending: 'pendiente', reference: '' },
  command: { done: 'enviado', failed: 'enviado', current: 'enviando', stopped: 'no se envió', pending: 'pendiente', reference: '' },
  event: {
    done: 'recibido',
    failed: 'recibido (negativo)',
    current: 'esperando respuesta',
    stopped: 'no llegó',
    pending: 'pendiente',
    reference: '',
  },
};

// Columna de la grilla de cada servicio (la primera columna es la del estado del mensaje).
export function toSequenceMessage(participants: string[], message: SagaMessage, state: MessageState): SequenceMessage {
  const fromColumn = participants.indexOf(message.from) + 2;
  const toColumn = message.to ? participants.indexOf(message.to) + 2 : fromColumn;
  const icon = STATE_ICON[state];
  const statusText = STATUS_TEXT[message.kind][state];
  return { message, state, icon, statusText, fromColumn, toColumn, sagaChange: null, record: null };
}
