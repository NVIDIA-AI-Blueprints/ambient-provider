# Multi-stage build for React UI
FROM node:20-alpine AS builder

# Set working directory
WORKDIR /app

# Copy package files
COPY apps/ui/package.json apps/ui/package-lock.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY apps/ui ./

# Build the application
RUN npm run build

# Production stage with nginx
FROM nginx:1.27-alpine

# Copy UI-specific nginx configuration
COPY infra/docker/ui-nginx.conf /etc/nginx/nginx.conf
COPY infra/docker/ui-default.conf /etc/nginx/conf.d/default.conf

# Copy built application
COPY --from=builder /app/dist /usr/share/nginx/html

# Set permissions for nginx user
RUN chown -R nginx:nginx /usr/share/nginx/html && \
    chown -R nginx:nginx /var/cache/nginx && \
    chown -R nginx:nginx /var/log/nginx && \
    chown -R nginx:nginx /etc/nginx/conf.d && \
    touch /tmp/nginx.pid && \
    chown nginx:nginx /tmp/nginx.pid

# Switch to nginx user
USER nginx

# Expose port
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:80/ || exit 1

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
