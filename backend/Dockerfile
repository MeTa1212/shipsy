FROM node:22-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
USER node
CMD export JWT_SECRET=$(node -p "require('crypto').randomBytes(32).toString('hex')") && npm run migrate && npm run seed && exec node src/server.js
