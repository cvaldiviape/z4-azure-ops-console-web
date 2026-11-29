// URLs de producción: se definirán al desplegar (detrás de un gateway o dominio propio).
export const environment = {
  production: true,
  authUrl: '/api/auth',
  orderUrl: '/api/order',
  opsUrl: '/api/ops',
  grafanaUrl: '/grafana',
  // Nunca en producción: guardar la contraseña en el navegador no es seguro.
  rememberCredentials: false,
};
