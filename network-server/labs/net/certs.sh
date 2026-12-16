#!/bin/sh
# 4주차: 실습용 자체 서명 인증서를 도메인마다 하나씩 만듭니다. (브라우저는 신뢰하지 않습니다)
set -e
cd "$(dirname "$0")"
mkdir -p certs
for host in a.local b.local; do
  openssl req -x509 -newkey rsa:2048 -nodes -days 30 \
    -keyout "certs/$host-key.pem" -out "certs/$host.pem" \
    -subj "/CN=$host" -addext "subjectAltName=DNS:$host" 2>/dev/null
  echo "created certs/$host.pem"
done
