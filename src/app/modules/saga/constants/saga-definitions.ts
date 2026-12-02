import { SagaDefinition } from '../../../models/saga/saga-definition';
import { SagaType } from '../../../models/saga/saga-type';
import { PURCHASE_SAGA } from './purchase-saga.definition';

// Registro de todas las Sagas que muestra la consola. Una Saga nueva = una definición más aquí.
export const SAGA_DEFINITIONS: Record<SagaType, SagaDefinition> = {
  purchase: PURCHASE_SAGA,
};

export const SAGA_TYPES = Object.keys(SAGA_DEFINITIONS) as SagaType[];
