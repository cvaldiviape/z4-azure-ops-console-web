import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginRequestDTO } from '../../models/request/login-request-dto';
import { ResponseDTO } from '../../models/response/response-dto';
import { TokenResponseDTO } from '../../models/response/token-response-dto';

// auth-service: inicio de sesión.
@Injectable({ providedIn: 'root' })
export class AuthApiService {
  private readonly _http = inject(HttpClient);
  private readonly _baseUrl = `${environment.authUrl}/auth`;

  login(loginRequestDTO: LoginRequestDTO): Observable<TokenResponseDTO> {
    const url = `${this._baseUrl}/login`;
    return this._http.post<ResponseDTO<TokenResponseDTO>>(url, loginRequestDTO).pipe(map((response) => response.data));
  }
}
