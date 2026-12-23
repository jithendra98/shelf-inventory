FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY index.html ./
COPY src ./src
COPY shared ./shared
RUN npm run build

FROM mongo:7.0
WORKDIR /app
COPY --from=build /usr/local/bin/node /usr/local/bin/node
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/shared ./shared
COPY package.json ./
COPY server ./server
ENV MONGOMS_SYSTEM_BINARY=/usr/bin/mongod MONGOMS_SYSTEM_BINARY_VERSION_CHECK=false PORT=10000
USER mongodb
ENTRYPOINT ["node","server/start.js","--demo","--public"]
