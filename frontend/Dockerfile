FROM node:22-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY index.html vite.config.js ./
COPY src ./src
COPY public ./public
ARG VITE_API_URL
RUN npm run build && mkdir -p node_modules/.vite-temp && chown node:node node_modules/.vite-temp
USER node
CMD ["npm","run","preview","--","--host","0.0.0.0","--port","5173"]
