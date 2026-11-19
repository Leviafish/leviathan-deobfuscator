#!/bin/bash
set -e

echo "[start] Starting Leviathan services..."

# Start Python HTTP server in background
echo "[start] Starting Python HTTP server on port ${PORT:-8080}..."
python server.py &
PYTHON_PID=$!

# Give Python server a moment to start
sleep 3

# Start Discord bot in background
echo "[start] Starting Discord bot..."
cd /app
node bot/index.js &
BOT_PID=$!

echo "[start] Both services started:"
echo "   Python API: PID $PYTHON_PID (port ${PORT:-8080})"
echo "   Discord Bot: PID $BOT_PID"

# Handle shutdown gracefully
cleanup() {
    echo "[start] Shutting down..."
    kill $PYTHON_PID $BOT_PID 2>/dev/null
    wait $PYTHON_PID $BOT_PID 2>/dev/null
    echo "[start] Shutdown complete"
    exit 0
}

trap cleanup SIGTERM SIGINT

# Wait for both processes
wait $PYTHON_PID $BOT_PID