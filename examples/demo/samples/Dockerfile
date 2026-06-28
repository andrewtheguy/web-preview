# sample Dockerfile for the web-preview demo
FROM oven/bun:1 AS base
WORKDIR /app
COPY package.json ./
RUN bun install
COPY . .
CMD ["bun", "run", "examples/demo/server.ts"]
