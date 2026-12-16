// 3·4주차: 받은 요청을 그대로 보여 주는 백엔드. 프록시가 무엇을 바꿔 전달하는지 확인합니다.
//   NAME=a PORT=5000 node echo.mjs
//   ?delay=3000  → 3초 뒤 응답 (504 실습)   ?status=500 → 해당 상태 코드로 응답
import http from 'node:http';

const NAME = process.env.NAME ?? 'echo';
const PORT = Number(process.env.PORT ?? 5000);

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const delay = Math.min(Number(url.searchParams.get('delay') ?? 0), 30000);
  const status = Number(url.searchParams.get('status') ?? 200);
  setTimeout(() => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'X-Backend': NAME });
    res.end(JSON.stringify({
      backend: NAME,
      method: req.method,
      path: req.url,
      host: req.headers.host,
      xForwardedFor: req.headers['x-forwarded-for'] ?? null,
      xForwardedProto: req.headers['x-forwarded-proto'] ?? null,
      xRealIp: req.headers['x-real-ip'] ?? null,
      socketPeer: req.socket.remoteAddress,
    }, null, 2) + '\n');
  }, delay);
}).listen(PORT, '0.0.0.0', () => console.log(`${NAME} listening :${PORT}`));
