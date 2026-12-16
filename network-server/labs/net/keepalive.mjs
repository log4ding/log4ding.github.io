// 2주차: TCP 연결마다 번호를 붙여, 요청과 연결이 다르다는 것을 확인합니다.
//   node keepalive.mjs
//   curl -s localhost:4100 localhost:4100 localhost:4100     → 한 연결로 요청 3개 (connection 같음)
//   for i in 1 2 3; do curl -s localhost:4100; done          → 연결 3개 (connection 다름)
import http from 'node:http';

let nextConn = 0;
const server = http.createServer((req, res) => {
  const s = req.socket;
  s.requests = (s.requests ?? 0) + 1;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ connection: s.connId, requestOnThisConnection: s.requests, clientPort: s.remotePort }) + '\n');
});
server.on('connection', socket => {
  socket.connId = ++nextConn;
  console.log(`[open ] connection #${socket.connId} from port ${socket.remotePort}`);
  socket.on('close', () => console.log(`[close] connection #${socket.connId} (${socket.requests ?? 0} requests)`));
});
server.keepAliveTimeout = 5000; // 5초 동안 요청이 없으면 연결을 닫습니다.
server.listen(4100, () => console.log('listening :4100 (keepAliveTimeout 5s)'));
