import { config as loadEnv } from 'dotenv';
import express from 'express';
import { createServer } from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import { registerSocketHandlers } from './handlers/socketHandlers.js';

loadEnv({ quiet: true });

const PORT = Number(process.env.PORT ?? 4000);
const configuredOrigins = (process.env.CLIENT_URL ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const CLIENT_ORIGINS =
  configuredOrigins.length > 0 ? configuredOrigins : ['http://localhost:3000'];

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error(`Invalid PORT: ${process.env.PORT}`);
}

const app = express();
const httpServer = createServer(app);

const io = new SocketIOServer(httpServer, {
  cors: {
    origin: CLIENT_ORIGINS,
    methods: ['GET', 'POST'],
  },
  pingInterval: 25000,
  pingTimeout: 20000,
});

app.use(cors({ origin: CLIENT_ORIGINS }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

registerSocketHandlers(io);

httpServer.listen(PORT, () => {
  console.log(`Empire Tycoon server running on port ${PORT}`);
});
