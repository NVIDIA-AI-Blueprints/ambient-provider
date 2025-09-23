# Multi-stage build for Python API
FROM python:3.11-slim as builder

# Install system dependencies for building
RUN apt-get update && apt-get install -y \
    build-essential \
    git \
    && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /app

# Copy requirements and source code for installation
COPY apps/api/pyproject.toml /app/
COPY apps/api/ambient_scribe /app/ambient_scribe/
RUN pip install --no-cache-dir --upgrade pip
RUN pip install --no-cache-dir -e .

# Production stage
FROM python:3.11-slim

# Install runtime dependencies
RUN apt-get update && apt-get install -y \
    libsndfile1 \
    ffmpeg \
    && rm -rf /var/lib/apt/lists/*

# Create non-root user
RUN groupadd -r appuser && useradd -r -g appuser appuser

# Set working directory
WORKDIR /app

# Copy installed packages from builder
COPY --from=builder /usr/local/lib/python3.11/site-packages /usr/local/lib/python3.11/site-packages
COPY --from=builder /usr/local/bin /usr/local/bin

# Copy application code
COPY apps/api /app

# Create necessary directories
RUN mkdir -p /app/uploads /app/logs /tmp/numba_cache && \
    chown -R appuser:appuser /app /tmp/numba_cache

# Set environment variables to prevent librosa/numba caching issues
ENV NUMBA_CACHE_DIR=/tmp/numba_cache
ENV NUMBA_DISABLE_CACHING=1

# Switch to non-root user
USER appuser

# Expose port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD python -c "import requests; requests.get('http://localhost:8000/api/health/', timeout=5)"

# Command to run the application
CMD ["uvicorn", "ambient_scribe.main:app", "--host", "0.0.0.0", "--port", "8000"]
