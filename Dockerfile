FROM node:22-alpine

# pnpm via corepack (lockfile v9 => pnpm 9)
RUN corepack enable && corepack prepare pnpm@9.15.9 --activate

WORKDIR /app

# Cache de dependências: só reinstala quando o lockfile/package.json mudar
COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm config set store-dir /pnpm-store && pnpm install --frozen-lockfile

COPY . .

EXPOSE 8080

# --host 0.0.0.0 para o servidor ser acessível de fora do container
CMD ["sh", "-c", "pnpm install --frozen-lockfile && pnpm dev --host 0.0.0.0 --port 8080"]
