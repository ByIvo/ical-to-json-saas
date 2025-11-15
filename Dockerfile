FROM node:25-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
COPY .env .
RUN npm ci --omit=dev

COPY index.js .

EXPOSE 3000

CMD ["node", "index.js"]
