# Gateway / master launcher image.
FROM node:20-bookworm-slim

WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install
COPY . .

ENV PORT=8080
EXPOSE 8080
# Dev server (the gateway is a custom server.js, so `start` runs it too).
CMD ["npm", "run", "dev"]
