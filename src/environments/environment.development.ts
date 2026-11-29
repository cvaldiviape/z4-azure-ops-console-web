// URLs de cada microservicio en desarrollo local.
export const environment = {
  production: false,
  authUrl: 'http://localhost:8081',
  orderUrl: 'http://localhost:8082',
  opsUrl: 'http://localhost:8085',
  grafanaUrl: 'http://localhost:3000',
  // Solo en local: el login puede recordar email y contraseña para entrar más rápido.
  rememberCredentials: true,
};
