FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY frontend/package*.json frontend/
RUN cd frontend && npm install
COPY backend/package*.json backend/
RUN cd backend && npm install --omit=dev
COPY . .
RUN cd frontend && npm run build
ENV PORT=3000
EXPOSE 3000
CMD ["node", "backend/src/server.js"]
