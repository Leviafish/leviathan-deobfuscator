# Leviathan Obfuscator - Python Docker Image
FROM python:3.11-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Copy Python obfuscator and server
COPY leviathan.py .
COPY server.py .
COPY leviathan_bytecode_vm_test.py .
COPY leviathan_current_backup.py .
COPY leviathan_real_backup.py .

# Create non-root user
RUN useradd -m -u 1000 leviathan && chown -R leviathan:leviathan /app
USER leviathan

# Expose port
EXPOSE 8080

# Default command - run HTTP server
ENTRYPOINT ["python", "server.py"]