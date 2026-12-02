import { Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { LoginRequestDTO } from '../../../models/request/login-request-dto';
import { RememberedCredentialsKey } from '../constants/remembered-credentials-key';

// Recuerda email y contraseña del último login para no escribirlos cada vez.
// Solo funciona si environment.rememberCredentials es true (desarrollo local); en producción no guarda nada.
@Injectable({ providedIn: 'root' })
export class RememberedCredentialsService {
  readonly enabled = environment.rememberCredentials;

  load(): LoginRequestDTO | null {
    if (!this.enabled) {
      return null;
    }
    const stored = localStorage.getItem(RememberedCredentialsKey.KEY);
    if (!stored) {
      return null;
    }
    try {
      return JSON.parse(stored) as LoginRequestDTO;
    } catch {
      return null;
    }
  }

  save(credentials: LoginRequestDTO): void {
    if (!this.enabled) {
      return;
    }
    localStorage.setItem(RememberedCredentialsKey.KEY, JSON.stringify(credentials));
  }

  clear(): void {
    localStorage.removeItem(RememberedCredentialsKey.KEY);
  }
}
