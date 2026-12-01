FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY *.js ./
EXPOSE 3002
USER node
CMD ["node", "index.js"]
