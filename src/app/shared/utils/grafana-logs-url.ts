import { environment } from '../../../environments/environment';

// Abre Grafana Explore con los logs de todos los servicios que contienen el correlationId.
export function grafanaLogsUrl(correlationId: string): string {
  const query = `{service_name=~".+"} |= "${correlationId}"`;
  const panes = { logs: { datasource: 'loki', queries: [{ refId: 'A', expr: query }], range: { from: 'now-7d', to: 'now' } } };
  const encodedPanes = encodeURIComponent(JSON.stringify(panes));
  return `${environment.grafanaUrl}/explore?schemaVersion=1&panes=${encodedPanes}`;
}
