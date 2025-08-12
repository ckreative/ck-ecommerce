#!/bin/bash

echo "🔄 Switching to full Supabase stack..."
echo "This will take a few minutes to download all services."

# Stop current containers
docker-compose -f docker-compose.simple.yml down

# Start full Supabase stack
docker-compose up -d

echo "⏳ Waiting for services to start (this may take a while)..."
sleep 30

# Check status
docker ps

echo ""
echo "📍 Supabase services will be available at:"
echo "   - Supabase Studio: http://localhost:54323"
echo "   - Supabase API: http://localhost:54321"
echo "   - Laravel App: http://localhost:8080"
echo ""
echo "Note: First time setup will take several minutes to download all images."