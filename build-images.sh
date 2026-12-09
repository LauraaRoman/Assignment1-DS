#!/bin/bash
# Build all Docker images and tag them for local Swarm deployment
# Run this before: docker stack deploy -c docker-stack.yml ems

set -e

SERVICES=(auth-service user-service device-service monitoring-service chat-service load-balancer-service simulator frontend)

for svc in "${SERVICES[@]}"; do
  echo "Building $svc..."
  docker build -t "ems/$svc:latest" "./$svc"
done

echo "All images built successfully."
echo "Deploy with: docker swarm init && docker stack deploy -c docker-stack.yml ems"
