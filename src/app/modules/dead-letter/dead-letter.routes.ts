import { Routes } from '@angular/router';
import { DeadLetterDetail } from './components/dead-letter-detail/dead-letter-detail';
import { DeadLetterList } from './components/dead-letter-list/dead-letter-list';

export const DEAD_LETTER_ROUTES: Routes = [
  { path: 'list', component: DeadLetterList, title: 'Bandeja DLT · Z4 Ops' },
  { path: 'detail/:id', component: DeadLetterDetail, title: 'Mensaje del DLT · Z4 Ops' },
  { path: '**', redirectTo: 'list' },
];
