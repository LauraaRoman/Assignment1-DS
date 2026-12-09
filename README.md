# Energy Management System — Assignment 3

**Web Sockets and Load Balancing**
Distributed Systems, 2026-2027

---

## Overview

This assignment extends the EMS built in Assignments 1 and 2 with:
- Real-time overconsumption notifications via WebSocket
- Customer support chat with rule-based chatbot and AI fallback (Gemini)
- Bidirectional client ↔ admin chat
- Load-balanced monitoring pipeline with Docker Swarm replicas (consistent hashing)

---

## Architecture

```
Browser ──► NGINX :8888 (API Gateway + JWT validation)
              ├── /auth       → auth-service:8082
              ├── /users      → user-service:8080
              ├── /devices    → device-service:8081
              ├── /monitoring → monitoring-service:8083
              ├── /chat       → chat-service:8085  (REST, JWT protected)
              ├── /ws         → chat-service:8085  (WebSocket, SockJS/STOMP)
              └── /           → frontend:3000

Simulator ──► rabbitmq-data [device.data.queue]
                    │
              load-balancer-service
              (consistent hashing on deviceId)
                    ├──► rabbitmq-data [ingest.queue.1] ──► monitoring-service replica 1
                    └──► rabbitmq-data [ingest.queue.2] ──► monitoring-service replica 2
                                                                     │
                                                        rabbitmq-sync [overconsumption.alerts]
                                                                     │
                                                              chat-service
                                                                     │
                                                        WebSocket push → Browser
```

---

## Services

| Service | Port | Description |
|---|---|---|
| auth-service | 8082 | JWT authentication |
| user-service | 8080 | User CRUD |
| device-service | 8081 | Device CRUD |
| monitoring-service | 8083 | Hourly consumption aggregation, overconsumption detection |
| chat-service | 8085 | WebSocket, chatbot, client↔admin chat |
| load-balancer-service | 8086 | Consistent hashing router for monitoring replicas |
| simulator | 8084 | Device measurement simulator |
| frontend | 3000 | React SPA |

---

## Running with Docker Compose (local dev)

```bash
docker-compose up --build
```

Frontend available at: **http://localhost:8888**

Default admin credentials: `admin` / `admin123`

---

## Running with Docker Swarm (with replicas)

### Step 1 — Initialize Swarm
```bash
docker swarm init
```

### Step 2 — Build all images
```bash
bash build-images.sh
```

### Step 3 — Deploy the stack
```bash
docker stack deploy -c docker-stack.yml ems
```

### Step 4 — Verify deployment
```bash
docker stack services ems
docker service ps ems_monitoring-service   # should show 2 running tasks
```

### Step 5 — Remove the stack
```bash
docker stack rm ems
```

> **Note:** `monitoring-service` runs with 2 replicas. Each replica automatically
> determines its index from the Docker Swarm task hostname and subscribes to the
> corresponding ingest queue (`ingest.queue.1` or `ingest.queue.2`).

---

## Load Balancing Strategy

The `load-balancer-service` uses **consistent hashing** (MD5 on `deviceId`) to route
each device's measurements to a fixed monitoring replica. This ensures that all
measurements for a given device are always processed by the same replica, allowing
correct hourly accumulation without inter-replica coordination.

Formula: `replicaIndex = (MD5(deviceId)[0..3] as uint32) % N + 1`

---

## WebSocket Chat

- **Client view** (`/chat` tab): sends messages, receives bot/admin replies in real time.
  Session ID is stored in `localStorage` per user.
- **Admin view** (`/chat` tab): sees all active sessions, can reply to any user.
- **Chatbot**: 12 rule-based responses (keyword matching). If no rule matches, falls back
  to Gemini AI (requires `GEMINI_API_KEY` env var).
- **Overconsumption alerts**: pushed to the browser via WebSocket when a device exceeds
  its `maxHourlyConsumption` threshold. Visible as a notification bell in the top bar.

### WebSocket Topics

| Topic | Description |
|---|---|
| `/topic/chat/{sessionId}` | Messages for a specific chat session |
| `/topic/admin/sessions` | Notifies admin of new messages across all sessions |
| `/topic/notifications/{userId}` | Overconsumption alerts for a specific user |

---

## AI Customer Support (Gemini)

Set `GEMINI_API_KEY` before starting:

```bash
# docker-compose
GEMINI_API_KEY=your_key docker-compose up --build

# docker stack
export GEMINI_API_KEY=your_key
docker stack deploy -c docker-stack.yml ems
```

If the key is not set, the chatbot falls back to a message prompting admin assistance.

---

## RabbitMQ Management UIs

| Broker | URL | Purpose |
|---|---|---|
| rabbitmq-sync | http://localhost:15672 | Sync events, overconsumption alerts |
| rabbitmq-data | http://localhost:15673 | Device measurements, ingest queues |

Credentials: `guest` / `guest`

---

## Build Commands

**Java services** (from each service directory):
```bash
./mvnw clean package -DskipTests
./mvnw spring-boot:run
```

**Frontend** (from `frontend/`):
```bash
npm install
npm run dev    # dev server at http://localhost:5173
npm run build  # production build
```
