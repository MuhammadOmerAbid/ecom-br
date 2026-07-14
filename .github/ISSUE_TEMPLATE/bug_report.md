---
name: Bug Report
about: Report a reproducible bug in the API or backend services
title: "[Bug] "
labels: bug
assignees: ""
---

## Summary

<!-- A clear and concise description of what the bug is. -->

## Affected Endpoint

| Field       | Value                        |
|-------------|------------------------------|
| Method      | e.g. `POST`                  |
| Endpoint    | e.g. `/api/inventory/adjust` |
| Auth role   | e.g. Staff, Admin, Customer  |

## Steps to Reproduce

1. Send request to `...` with body `...`
2. Observe response `...`

## Expected Behaviour

<!-- What you expected the API to return or do. -->

## Actual Behaviour

<!-- What actually happened. Include the full response body and status code. -->

## Request / Response

**Request:**
```json
{
  "example": "payload"
}
```

**Response (status: ???):**
```json
{
  "error": "..."
}
```

## Environment

| Field           | Value              |
|-----------------|--------------------|
| App version/commit | e.g. `v0.1.0` or commit SHA |
| Node.js version | e.g. 18.20.x       |
| PostgreSQL      | e.g. 16.x          |
| Prisma version  | e.g. 5.14.x        |

## Server Logs

```
Paste relevant server-side error output here.
```

## Additional Context

<!-- Any other context, e.g. whether this happens under concurrent load, with specific data states, etc. -->
