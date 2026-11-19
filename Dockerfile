# Leviathan - Python API + Discord Bot in one container (Render free tier)
FROM python:3.11-slim

WORKDIR /app

# Install system dependencies + Node.js
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    gnupg \
    && curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y --no-install-recommends nodejs \
    && rm -rf /var/lib/apt/lists/*

# Copy Python obfuscator
COPY leviathan.py .
COPY server.py .
COPY leviathan_bytecode_vm_test.py .
COPY leviathan_current_backup.py .
COPY leviathan_real_backup.py .

# Copy Node.js bot
COPY package*.json ./
COPY bot/ ./bot/
COPY core/ ./core/
COPY vendor/ ./vendor/

# Make luau binary executable (required for bytecode VM verification)
RUN chmod +x vendor/luraph/bin/luau vendor/luraph/bin/luau.exe vendor/luraph15/bin/luau vendor/luraph15/bin/luau.exe 2>/dev/null || true

# Install Node.js dependencies
RUN npm ci --only=production

# Expose ports
EXPOSE 8080

# Run both services using a simple process manager
COPY start.sh .
RUN chmod +x start.sh

# Create non-root user
RUN useradd -m -u 1000 leviathan && chown -R leviathan:leviathan /app
USER leviathan

ENTRYPOINT ["./start.sh"]