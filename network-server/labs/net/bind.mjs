// 1주차: 같은 컨테이너 안에서 127.0.0.1과 0.0.0.0에 각각 서버를 띄워 차이를 봅니다.
//   docker run --rm -p 4001:4001 -p 4002:4002 -v "$PWD":/lab node:22-alpine node /lab/bind.mjs
//   curl localhost:4001   → 실패 (컨테이너 안의 127.0.0.1에만 열려 있음)
//   curl localhost:4002   → 성공 (모든 네트워크 인터페이스에서 받음)
import http from 'node:http';
import os from 'node:os';

const handler = name => (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ server: name, remote: req.socket.remoteAddress, local: `${req.socket.localAddress}:${req.socket.localPort}` }) + '\n');
};

http.createServer(handler('loopback-only')).listen(4001, '127.0.0.1', () => console.log('listening 127.0.0.1:4001'));
http.createServer(handler('all-interfaces')).listen(4002, '0.0.0.0', () => console.log('listening 0.0.0.0:4002'));

const addrs = Object.entries(os.networkInterfaces()).flatMap(([n, list]) => (list ?? []).filter(a => a.family === 'IPv4').map(a => `${n}=${a.address}`));
console.log('이 환경의 IPv4 주소:', addrs.join(', '));
