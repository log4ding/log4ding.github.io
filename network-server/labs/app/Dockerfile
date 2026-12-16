# 12주차: 주문 API 이미지. 빌드 단계 없이 Node의 타입 제거 기능으로 .ts를 실행합니다.
FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src
COPY migrations ./migrations
USER node
ENV HOST=0.0.0.0 PORT=3000
EXPOSE 3000
CMD ["node", "--experimental-strip-types", "--no-warnings", "src/server.ts"]
