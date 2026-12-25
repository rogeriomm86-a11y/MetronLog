FROM node:22-alpine

RUN corepack enable && corepack prepare pnpm@9.15.9 --activate

WORKDIR /app

COPY package.json pnpm-lock.yaml* ./
RUN pnpm install

COPY tsconfig.json ./
COPY src ./src

EXPOSE 8787

# O docker-compose monta ./src: depois de editar, rode "docker compose restart assistant".
CMD ["pnpm", "start"]
