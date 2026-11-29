import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { StatusInfo } from '../../../models/saga/saga-status-info';

// Etiqueta con el código real del enum (IN_PROGRESS, CONFIRMED…); el tooltip dice qué significa.
@Component({
  selector: 'app-status-tag',
  imports: [MatTooltipModule],
  templateUrl: './status-tag.html',
  styleUrl: './status-tag.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusTag {
  readonly code = input.required<string>();
  readonly info = input<StatusInfo | undefined>();

  protected readonly tone = computed(() => this.info()?.tone ?? 'neutral');
  protected readonly tooltip = computed(() => this.buildTooltip());

  private buildTooltip(): string {
    const info = this.info();
    return info ? `${info.label}: ${info.description}` : this.code();
  }
}
