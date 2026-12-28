# PIAMS REST API & Socket.IO Documentation

Base URL: `http://localhost:5000/api`

Authentication header for protected routes:
```
Authorization: Bearer <JWT_TOKEN>
```

---

## Health
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/health` | Public | Server status and active image storage mode (`local` or `cloudinary`). |

## Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Register a new Citizen account. Returns `{ token, user }`. |
| POST | `/auth/login` | Public | Authenticate any user role. Returns `{ token, user }`. |
| GET | `/auth/me` | Auth | Retrieve current authenticated user profile. |
| PUT | `/auth/profile` | Auth | Update name, phone, address (and department for staff). |
| PUT | `/auth/change-password` | Auth | Change account password (`currentPassword`, `newPassword`). |

## Assets (`/api/assets`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/assets` | Auth | List assets with filters (`search`, `category`, `condition`, `location`, `page`, `limit`, `all=true`). |
| GET | `/assets/:id` | Auth | Get asset details by Mongo `_id` or `assetId` (`AST-RD-0001`), plus linked complaints. |
| POST | `/assets` | Admin | Register new asset (`multipart/form-data`, up to 5 images). Auto-generates `assetId`. |
| PUT | `/assets/:id` | Admin | Update asset fields and/or append images. |
| POST | `/assets/:id/maintenance` | Admin | Append a maintenance history entry and update condition & last maintenance date. |
| DELETE | `/assets/:id` | Admin | Delete asset and unlink (preserve) associated complaints. |

## Complaints (`/api/complaints`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/complaints/track/:ticketId` | Public | Track complaint progress safely (no reporter email/phone). |
| GET | `/complaints/check-duplicates` | Auth | Check active nearby complaints (`category`, `lat`, `lng`). |
| GET | `/complaints` | Auth | List complaints strictly scoped by role (Citizen: own, Worker: assigned, Admin: all). Supports `search`, `status`, `category`, `severity`, `from`, `to`, `overdue`, `duplicatesOnly`, `page`, `limit`, `all`. |
| GET | `/complaints/:id` | Auth | Full complaint detail (ownership/assignment enforced). |
| POST | `/complaints` | Citizen / Admin | Submit complaint (`multipart/form-data`, up to 5 `images`). Auto-generates `ticketId`, runs duplicate detection, notifies admins. |
| PATCH | `/complaints/:id/verify` | Admin | Move `Reported` → `Verified` with optional priority & note. |
| PATCH | `/complaints/:id/reject` | Admin | Move active complaint → `Rejected` with mandatory `reason`. |
| PATCH | `/complaints/:id/assign` | Admin | Assign worker (`workerId`, `priority`, `deadline`, `instructions`). Status becomes `Assigned`. |
| PATCH | `/complaints/:id/accept` | Worker | Assigned worker accepts work order. |
| PATCH | `/complaints/:id/progress` | Worker / Admin | Update status (`In Progress` or `Resolved`), `repairNotes`, `conditionAfter`, and upload `beforeImages` / `repairProof`. |
| DELETE | `/complaints/:id` | Admin | Delete complaint record. |

## Dashboards (`/api/dashboard`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/dashboard/public` | Public | Landing page live counters. |
| GET | `/dashboard/admin` | Admin | KPIs, monthly trends, category distribution, asset conditions, worker performance, recent activity, latest complaints. |
| GET | `/dashboard/citizen` | Citizen | Citizen stats & recent complaints. |
| GET | `/dashboard/worker` | Worker | Worker stats, upcoming deadlines, recent completed tasks. |

## Notifications (`/api/notifications`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/notifications` | Auth | List notifications & unread count. |
| PATCH | `/notifications/:id/read` | Auth | Mark one notification read. |
| PATCH | `/notifications/read-all` | Auth | Mark all notifications read. |

## Users (`/api/users`) — Admin Only
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/users` | Admin | List users with workload/report counts (`role`, `search`, `active`). |
| GET | `/users/workers` | Admin | Active field workers with open task counts. |
| POST | `/users` | Admin | Provision worker, admin, or citizen account. |
| PATCH | `/users/:id` | Admin | Activate/deactivate user or update role/department/phone. |

## Search, Reports & Activity Logs
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/search?q=...` | Auth | Global role-scoped search across assets & complaints. |
| GET | `/reports/complaints/csv` | Admin | Download filtered complaints CSV. |
| GET | `/reports/complaints/pdf` | Admin | Download filtered executive complaints PDF report. |
| GET | `/reports/assets/csv` | Admin | Download asset registry CSV. |
| GET | `/activity-logs` | Admin | Paginated admin audit trail (`entityType`, `action`, `page`, `limit`). |

---

## Socket.IO Events

Connect with JWT token in handshake:
```js
const socket = io('http://localhost:5000', { auth: { token } });
```

**Rooms joined automatically:** `user:<userId>`, `role:<role>`

**Client → Server:**
- `join:complaint` `(ticketId)` — subscribe to updates for a specific ticket.
- `leave:complaint` `(ticketId)` — unsubscribe from a specific ticket.

**Server → Client:**
- `notification:new` — emitted whenever a new DB notification is created for the user.
- `complaint:updated` — emitted to relevant roles/users/ticket room on creation or any status change.
