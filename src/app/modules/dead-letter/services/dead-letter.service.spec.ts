import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { PathRest } from '../static/path-rest';
import { DeadLetterService } from './dead-letter.service';

describe('DeadLetterService', () => {
  let service: DeadLetterService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(DeadLetterService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('envía solo los filtros que tienen valor', () => {
    service.search({ status: 'PENDING', originalTopic: undefined, aggregateId: '42' }, 1, 20).subscribe();

    const request = httpTesting.expectOne((candidate) => candidate.url === PathRest.DEAD_LETTERS);
    expect(request.request.params.keys().sort()).toEqual(['aggregateId', 'page', 'size', 'status']);
    expect(request.request.params.get('aggregateId')).toBe('42');
    expect(request.request.params.get('page')).toBe('1');
    request.flush({ data: { content: [], page: 1, size: 20, totalElements: 0, totalPages: 0 } });
  });

  it('reprocesa con el motivo en el cuerpo', () => {
    service.replay(7, 'se corrigió el NPE').subscribe();

    const request = httpTesting.expectOne(`${PathRest.DEAD_LETTERS}/7/replay`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ note: 'se corrigió el NPE' });
    request.flush({ data: {} });
  });

  it('descarta con el motivo en el cuerpo', () => {
    service.discard(7, 'payload mal formado').subscribe();

    const request = httpTesting.expectOne(`${PathRest.DEAD_LETTERS}/7/discard`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ note: 'payload mal formado' });
    request.flush({ data: {} });
  });
});
