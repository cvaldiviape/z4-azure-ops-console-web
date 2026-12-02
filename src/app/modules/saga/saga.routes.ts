import { Routes } from '@angular/router';
import { SagaDetail } from './pages/saga-detail/saga-detail';
import { SagaList } from './pages/saga-list/saga-list';

export const SAGA_ROUTES: Routes = [
  { path: 'list', component: SagaList, title: 'Sagas · Z4 Ops' },
  { path: 'detail/:type/:referenceId', component: SagaDetail, title: 'Detalle de Saga · Z4 Ops' },
  { path: '**', redirectTo: 'list' },
];
