// Filtros opcionales de la bandeja DLT. aggregateId es el id del pedido.
export interface DeadLetterFilter {
  status?: string;
  originalTopic?: string;
  aggregateId?: string;
}
