
FROM node:20-alpine

WORKDIR /app

# Copy root workspace configuration
COPY package.json package-lock.json ./

# Copy workspace package definitions
COPY protocol/package.json protocol/
COPY backend/package.json backend/

# Install dependencies including devDependencies
# Required for Vitest, TypeScript and testing tools
RUN npm ci --include=dev \
    --workspace backend \
    --workspace protocol

# Copy application source
COPY protocol protocol
COPY backend backend

WORKDIR /app/backend

EXPOSE 4000

CMD ["npx", "tsx", "src/index.ts"]
