# Stage 1: build
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: serve with nginx
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html

# envsubst substitutes ${API_BASE_URL} at container startup
COPY nginx.conf /etc/nginx/templates/default.conf.template

EXPOSE 80
