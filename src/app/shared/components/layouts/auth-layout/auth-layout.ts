import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterOutlet } from '@angular/router';

interface FlowStep {
  label: string;
  service: string;
  icon: string;
}

// Pantallas sin sesión: panel con el recorrido de un pedido a la izquierda y el formulario a la derecha.
// En móvil el panel se oculta y queda solo el formulario.
@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, MatIconModule],
  templateUrl: './auth-layout.html',
  styleUrl: './auth-layout.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthLayout {
  protected readonly steps: FlowStep[] = [
    { label: 'ORDER_CREATED', service: 'order', icon: 'shopping_cart' },
    { label: 'STOCK_RESERVED', service: 'inventory', icon: 'inventory_2' },
    { label: 'PAYMENT_APPROVED', service: 'payment', icon: 'credit_card' },
    { label: 'CONFIRMED', service: 'saga', icon: 'check_circle' },
  ];
}
