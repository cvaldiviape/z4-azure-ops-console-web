// Filtros de la lista de Sagas: estado de la Saga y estado de su entidad (ej. OrderStatusEnum). Vacío = sin filtro.
export interface SagaQuery {
  statuses: string[];
  resultStatuses: string[];
}
