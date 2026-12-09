import { createApp } from './app.js';

const port = Number(process.env.PORT) || 8080;
const app = createApp();

const server = app.listen(port, '0.0.0.0', () => {
  console.log(`RECLAIM AI listening on http://0.0.0.0:${port}`);
});

server.requestTimeout = 45_000;
server.headersTimeout = 20_000;

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}
