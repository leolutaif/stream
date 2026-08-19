const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');
const crypto = require('crypto');

const app = express();
app.use(express.static(path.join(__dirname, 'public')));

// Página de quem assiste: /r/<room>
app.get('/r/:room', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'watch.html'));
});

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// rooms: Map<roomId, { host: ws, viewers: Map<viewerId, ws> }>
const rooms = new Map();

function send(ws, data) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data));
  }
}

wss.on('connection', (ws) => {
  ws.id = crypto.randomBytes(6).toString('hex');
  ws.room = null;
  ws.role = null;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    // Host cria uma sala nova
    if (msg.type === 'create-room') {
      const room = crypto.randomBytes(4).toString('hex');
      rooms.set(room, { host: ws, viewers: new Map() });
      ws.room = room;
      ws.role = 'host';
      send(ws, { type: 'room-created', room });
      return;
    }

    // Espectador entra numa sala existente
    if (msg.type === 'join') {
      const r = rooms.get(msg.room);
      if (!r) {
        send(ws, { type: 'error', message: 'Transmissão não encontrada ou já encerrada.' });
        return;
      }
      ws.room = msg.room;
      ws.role = 'viewer';
      r.viewers.set(ws.id, ws);
      send(r.host, { type: 'viewer-joined', viewerId: ws.id });
      return;
    }

    // Repassa sinalização WebRTC (offer / answer / ice) entre host e espectador
    if (['offer', 'answer', 'ice'].includes(msg.type)) {
      const r = rooms.get(ws.room);
      if (!r) return;

      if (ws.role === 'host') {
        const viewer = r.viewers.get(msg.viewerId);
        send(viewer, { ...msg, from: 'host' });
      } else if (ws.role === 'viewer') {
        send(r.host, { ...msg, viewerId: ws.id, from: 'viewer' });
      }
      return;
    }
  });

  ws.on('close', () => {
    if (!ws.room) return;
    const r = rooms.get(ws.room);
    if (!r) return;

    if (ws.role === 'host') {
      for (const viewer of r.viewers.values()) {
        send(viewer, { type: 'host-left' });
      }
      rooms.delete(ws.room);
    } else if (ws.role === 'viewer') {
      r.viewers.delete(ws.id);
      send(r.host, { type: 'viewer-left', viewerId: ws.id });
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));
