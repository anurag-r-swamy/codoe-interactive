# Stage 1: Build the React + Vite frontend
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: Serve with Nginx
FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html

# Provide custom Nginx config for client-side routing & API reverse proxy
RUN echo 'server {' \
  '  listen 5173;' \
  '  location / {' \
  '    root /usr/share/nginx/html;' \
  '    index index.html index.htm;' \
  '    try_files $uri $uri/ /index.html;' \
  '  }' \
  '  location /api/ {' \
  '    proxy_pass http://server:5000/api/;' \
  '    proxy_http_version 1.1;' \
  '    proxy_set_header Upgrade $http_upgrade;' \
  '    proxy_set_header Connection "upgrade";' \
  '    proxy_set_header Host $host;' \
  '  }' \
  '  location /socket.io/ {' \
  '    proxy_pass http://server:5000/socket.io/;' \
  '    proxy_http_version 1.1;' \
  '    proxy_set_header Upgrade $http_upgrade;' \
  '    proxy_set_header Connection "upgrade";' \
  '    proxy_set_header Host $host;' \
  '  }' \
  '}' > /etc/nginx/conf.d/default.conf

EXPOSE 5173

CMD ["nginx", "-g", "daemon off;"]

