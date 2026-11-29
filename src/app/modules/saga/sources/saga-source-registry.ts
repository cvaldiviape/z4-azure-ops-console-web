import { inject, Injectable } from '@angular/core';
import { SagaType } from '../../../models/saga/saga-type';
import { PurchaseSagaSource } from './purchase-saga.source';
import { SagaSource } from './saga-source';

// Devuelve la fuente de datos de cada tipo de Saga.
@Injectable({ providedIn: 'root' })
export class SagaSourceRegistry {
  private readonly _sources: Record<SagaType, SagaSource> = {
    purchase: inject(PurchaseSagaSource),
  };

  get(type: SagaType): SagaSource {
    return this._sources[type];
  }
}
