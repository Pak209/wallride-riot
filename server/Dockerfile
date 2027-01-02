# The game server. From the project's folder, after `npm run build`:
#   docker build -f server/Dockerfile -t game .
FROM node:22-slim
WORKDIR /game
COPY package.json Wallride-Riot-Demo.html ./
COPY src ./src
COPY server ./server
ENV NODE_ENV=production
USER node
EXPOSE 8080
CMD ["node", "server/main.js"]
