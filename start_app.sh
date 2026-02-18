#!/bin/bash

# Function to kill processes on exit
cleanup() {
    echo "Stopping servers..."
    kill $(jobs -p) 2>/dev/null
    exit
}

trap cleanup SIGINT SIGTERM

echo "Starting Backend..."
source backend/venv/bin/activate
python -m backend.main &
BACKEND_PID=$!

echo "Waiting for Backend to initialize..."
sleep 5

echo "Starting Frontend..."
cd frontend
npm run dev

# Wait for both processes
wait $BACKEND_PID
