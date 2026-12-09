# High-Level Design (HLD)

## LinkStash: Read-Later Link Saver with Smart Previews

Related documents: [PRD.md](PRD.md) · [LLD.md](LLD.md)

---

## 1. Purpose

This document describes LinkStash's architecture: its components, how they interact, the main data flows, and the key design decisions. Schemas, function logic and request/response formats are in the LLD.

## 2. System Context

```mermaid
flowchart LR
    User["Student<br/>(browser)"] --> FE["React app<br/>(Vite, port 5173)"]
    FE -- "REST + JSON" --> BE["Express API<br/>(port 4000)"]
    BE -- "Mongoose" --> DB[("MongoDB<br/>links collection")]
    BE -- "HTTPS GET ?url=" --> ML["Microlink API<br/>(3rd-party link preview)"]
```

| Part | Role |
|---|---|
| React app | UI: add, search, filter, edit, import links. Holds UI state with `useState`. |
| Express API | Business logic, validation, talks to MongoDB and Microlink. |
| MongoDB | Stores one document per saved link. |
| Microlink API | Given a URL, returns title, description, image, logo and publisher. |

## 3. Architecture Style

A **client–server** app with a **layered backend**:

```
React component → api/linksApi.js (fetch, async/await)
   → Express route → controller → service → Mongoose model → MongoDB
                                    └─ previewService → Microlink
errors → next(err) → errorHandler → JSON error
```

Frontend and backend are separate folders in one repo (`frontend/`, `backend/`) so each can be run and explained on its own.

## 4. Main Components

### Backend

| Component | Responsibility |
|---|---|
| `models/Link.js` | Mongoose schema: fields, types, validation, defaults, indexes |
| `services/linkService.js` | All CRUD and query building for links |
| `services/previewService.js` | Calls Microlink with a timeout, maps the response, returns a fallback on failure |
| `services/importService.js` | Saves many URLs as `pending`, then fills previews in the background in batches |
| `utils/urlUtils.js` | Normalizes and validates URLs (hoisting demo) |
| `middleware/validateObjectId.js` | Rejects bad ids early |
| `middleware/errorHandler.js` | Converts errors to HTTP responses |
| `scripts/seed.js` | Loads sample links from JSON (Promises vs callbacks demo) |

### Frontend

| Component | Responsibility |
|---|---|
| `App.jsx` | Holds `links`, `filters`, `loading`, `error` state; loads links when filters change |
| `AddLinkForm.jsx` | Controlled inputs for URL, tags and note |
| `FilterBar.jsx` | Debounced search box, tag dropdown, unread / favourite toggles |
| `LinkList.jsx` / `LinkCard.jsx` | Render cards; read / favourite / edit / delete actions |
| `EditLinkDialog.jsx` | Controlled form to edit note and tags |
| `ImportDialog.jsx` | Textarea of URLs, one per line |
| `api/linksApi.js` | All HTTP calls in one place |
| `utils/debounce.js` | Closure-based debounce |

## 5. Data Model (Conceptual)

One collection: **`links`**. Each document is self-contained:

```
Link
├── url            (unique, normalized)
├── title, description, imageUrl, siteName   ← from Microlink, may be empty
├── previewStatus  ("pending" | "ok" | "failed")
├── note
├── tags           [ "dsa", "exam" ]
├── isRead, isFavorite
└── createdAt, updatedAt
```

**Why embed tags as an array instead of a separate Tags collection?** Tags are just short strings that are always read together with the link. Embedding means one query returns everything, and `distinct('tags')` gives the tag list for the dropdown. A separate collection would only be worth it if tags had their own data (colour, description, owner).

## 6. Key Data Flows

### 6.1 Add a link

```mermaid
sequenceDiagram
    participant U as AddLinkForm
    participant API as Express
    participant S as linkService
    participant P as previewService
    participant ML as Microlink
    participant DB as MongoDB
    U->>API: POST /api/links {url, tags, note}
    API->>S: createLink(body)
    S->>S: normalizeUrl(url)
    S->>DB: findOne({url}) → exists? → 409
    S->>P: getPreview(url)
    P->>ML: GET ?url=... (8 s timeout)
    alt success
        ML-->>P: {title, description, image, publisher}
        P-->>S: preview, status "ok"
    else timeout / error / limit
        P-->>S: fallback {title: hostname}, status "failed"
    end
    S->>DB: Link.create({...})
    API-->>U: 201 + link
    U->>U: setLinks([newLink, ...links])
```

### 6.2 Search as you type

1. User types in the search box. Each keystroke updates `searchText` state (controlled input).
2. The `debouncedSearch` function (made once with `debounce`) restarts its 300 ms timer on every keystroke.
3. Only when the user stops typing for 300 ms does it update `filters.search`.
4. `App` reloads links with `GET /api/links?search=...`.
5. Backend builds a Mongo query with a case-insensitive regex on `title` and `note`.

### 6.3 Bulk import (event loop)

```mermaid
sequenceDiagram
    participant FE as ImportDialog
    participant API as Express
    participant I as importService
    participant DB as MongoDB
    participant ML as Microlink
    FE->>API: POST /api/links/import {urls: [20 urls]}
    API->>I: startImport(urls)
    I->>DB: insertMany(new urls, previewStatus "pending")
    I->>I: setImmediate(processPending)  ← scheduled, not awaited
    API-->>FE: 202 Accepted {queued: 18, skipped: 2}
    Note over I,ML: after the response is sent
    loop batches of 5
        I->>ML: 5 preview fetches (Promise.allSettled)
        I->>DB: updateOne per link (ok / failed)
    end
```

The user gets a response almost instantly. The frontend shows the new cards as "Loading preview…" and refreshes the list after a few seconds.

## 7. Key Design Decisions

| Decision | Choice | Alternatives | Why |
|---|---|---|---|
| Database | MongoDB | PostgreSQL | Each link is one independent document with optional fields. No relations to JOIN. |
| Preview source | Microlink API | Scrape HTML with cheerio | Free tier, no key needed, handles YouTube/GitHub/etc. Less code to maintain. |
| Preview failure | Save link anyway with `failed` status | Reject the save | Saving the link matters more than the thumbnail. |
| Import style | `202` + background processing | Wait for all previews then respond | 20 previews × up to 8 s could take minutes. The request would time out. |
| Import concurrency | Batches of 5 | All at once | Avoids hitting Microlink's rate limit and avoids opening too many sockets. |
| Search | Regex on `title` + `note` | MongoDB text index | Regex supports "search as you type" on partial words. Fine for a few thousand links. |
| Debounce | Hand-written closure | lodash | Small, and it shows the closure clearly. |
| Auth | None (single user, local) | JWT | Out of scope for this project. |

## 8. Error Handling Strategy

- Mongoose `ValidationError` → 400 with the list of invalid fields.
- Mongo duplicate key error (`code 11000`) → 409 "Link already saved".
- Invalid `:id` → 400 from `validateObjectId` (before Mongoose).
- Missing document → 404.
- Microlink errors are **contained** in `previewService`; they never become HTTP errors.
- Frontend: every API call is wrapped in `try/catch`; errors show in an error banner and the loading state is always cleared in `finally`.

## 9. Non-Functional Requirements

| Area | Target | How |
|---|---|---|
| Responsiveness | Save < 9 s even if Microlink is down | `AbortController` timeout of 8 s |
| Server availability | Import never blocks other requests | Async I/O + `setImmediate` + batching |
| API efficiency | Max ~3 search requests per second of typing | 300 ms debounce |
| Data quality | No duplicate links | URL normalization + unique index |
| Security | No secrets in Git, body size limit | `.env` ignored, `express.json({ limit })`, CORS origin whitelist |

## 10. Deployment View (local)

```
Terminal 1: cd backend  && npm run dev    → http://localhost:4000
Terminal 2: cd frontend && npm run dev    → http://localhost:5173
MongoDB:    Atlas free cluster (MONGO_URI) or local mongod
Seed data:  cd backend && npm run seed
```

## 11. Future Improvements

- User accounts so several people can use one deployment.
- Browser extension: "save this tab".
- Server-Sent Events to push import progress instead of the frontend refreshing.
- Reading-time estimate and "read next" suggestions.
