# API Documentation & Test Data

Base URL: `http://localhost:5001/api/v1`

## Authentication
The API requires a Bearer Token for most endpoints.

**To generate a test token:**
You can use the helper script or generate one using `jsonwebtoken` with your `JWT_SECRET` (default: `your_super_secret_jwt_key`).
```bash
# Helper script to verify and log a token
node src/scripts/verify-event.js
```

**Header Format:**
```
Authorization: Bearer <YOUR_JWT_TOKEN>
```

---

## Endpoints

### 1. Health Check
**URL**: `/health`
**Method**: `GET`
**Auth Required**: No

**cURL:**
```bash
curl http://localhost:5001/api/v1/health
```

**Expected Response (200 OK):**
```json
{
  "status": "success",
  "message": "Server is healthy and running 🚀",
  "timestamp": "2026-01-29T18:00:00.000Z",
  "uptime": 123.45
}
```

---

### 2. Log User Event
Log user interactions (view, like, skip, etc.) for the recommendation engine.

**URL**: `/events`
**Method**: `POST`
**Auth Required**: Yes

**Headers:**
- `Content-Type`: `application/json`
- `Authorization`: `Bearer <TOKEN>`

**Request Body:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `reel_id` | Int | Yes | ID of the reel being interacted with |
| `event_type` | String | Yes | One of: `view`, `like`, `skip`, `rewatch`, `share` |
| `watch_time` | Int | No | Duration in seconds (default 0) |
| `metadata` | JSON | No | Additional context (device, source) |

**Example Body:**
```json
{
  "reel_id": 1,
  "event_type": "view",
  "watch_time": 15,
  "metadata": {
    "device": "iphone",
    "source": "feed"
  }
}
```

**cURL:**
```bash
curl -X POST http://localhost:5001/api/v1/events \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <YOUR_TOKEN>" \
  -d '{
    "reel_id": 1,
    "event_type": "view",
    "watch_time": 15
  }'
```

**Expected Response (201 Created):**
```json
{
  "status": "success",
  "message": "Event logged successfully"
}
```

---

### 3. Get Personalized Feed
Fetch a personalized, ranked list of reels for the authenticated user, excluding previously seen content.

**URL**: `/feed`
**Method**: `GET`
**Auth Required**: Yes

**Query Parameters:**
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `page` | Int | 1 | Page number for pagination |
| `limit` | Int | 10 | Number of reels to return |

**cURL:**
```bash
curl "http://localhost:5001/api/v1/feed?page=1&limit=5" \
  -H "Authorization: Bearer <YOUR_TOKEN>"
```

**Expected Response (200 OK):**
```json
{
  "status": "success",
  "results": 5,
  "data": [
    {
      "id": 2,
      "video_url": "http://example.com/2.mp4",
      "caption": null,
      "category": "comedy",
      "tags": ["funny", "viral"],
      "popularity_score": 90,
      "created_at": "2026-01-29T18:00:00.000Z",
      "creator_username": "john_doe",
      "final_score": 0.85
    },
    ...
  ]
}
```

## Background Jobs (Workers)

### Context Aggregator
Processes raw `user_events` and updates the `user_context` table with derived preferences (top categories, tags).

**Command:**
```bash
npm run aggregate-context
```
