// Service worker vazio do site público, servido no www no lugar do
// arquivo do Portal. As páginas públicas não registram service worker;
// esta rota existe para quem ainda estiver com uma versão antiga da
// página em cache: em vez de o navegador bloquear o registro por causa
// do redirecionamento para o Portal, ele registra este arquivo, que se
// desregistra sozinho e não guarda nada.
const SERVICE_WORKER = `
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.registration.unregister());
});
`;

export function GET() {
  return new Response(SERVICE_WORKER, {
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Service-Worker-Allowed': '/',
    },
  });
}
