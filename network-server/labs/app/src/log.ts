// 5·12주차: 한 줄에 JSON 하나. 사람이 아니라 로그 수집기가 읽기 쉬운 형식입니다.
export function log(level: 'info' | 'warn' | 'error', event: string, fields: Record<string, unknown> = {}): void {
  const line = JSON.stringify({ time: new Date().toISOString(), level, event, ...fields });
  if (level === 'error') console.error(line);
  else console.log(line);
}
