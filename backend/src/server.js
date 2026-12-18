import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import app from './app.js';
import { pool } from './config/db.js';
import { env } from './config/env.js';
import { expireOrders } from './services/autoCancelService.js';
import { moveRiders } from './services/movementService.js';

function everySecond(task) {
  let running = false;
  async function tick() {
    if (running) return;
    running = true;
    try {
      const result = await task();
      if (result.rowCount) io.emit('changed');
    } catch (error) {
      console.error(task.name, error);
    } finally {
      running = false;
    }
  }
  tick();
  return setInterval(tick, 1000);
}
const timers = [];
const server = app.listen(env.port, () => {
  console.log('Delivery API listening on', env.port);
  timers.push(everySecond(expireOrders), everySecond(moveRiders));
});
function shutdown() {
  timers.forEach(clearInterval);
  io.disconnectSockets();
  server.close(() => pool.end());
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

const io = new Server(server, {
  cors: { origin: env.clientUrl },
  serveClient: false,
});
io.use((socket, next) => {
  try {
    const { exp } = jwt.verify(socket.handshake.auth.token, env.jwtSecret);
    socket.data.expires = exp * 1000;
    next();
  } catch {
    next(new Error('Invalid session'));
  }
});
io.on('connection', (socket) => {
  const timer = setInterval(() => {
    if (Date.now() >= socket.data.expires) socket.disconnect();
  }, 10000);
  socket.on('disconnect', () => clearInterval(timer));
});
app.set('io', io);
