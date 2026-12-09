# Product Requirements Document (PRD)

## LinkStash: Read-Later Link Saver with Smart Previews

Prepared for Project Score viva · Viva 2 of 3 · Concepts claimed: **10** · Points: **1.6** (1.1 mandatory + 0.5 optional)

---

## 1. Problem Statement

Students save useful links all day: a YouTube tutorial, a docs page, a LeetCode problem, an article someone shared in the class group. These links end up scattered across WhatsApp "message to self", browser tabs left open for weeks, and random notes. When you actually need the link, you can't find it, and a bare URL tells you nothing about what it was.

LinkStash is a personal read-later app. You paste a URL, and LinkStash automatically fetches the page's title, description, thumbnail and site name from a third-party link-preview API, so every saved link looks like a readable card. You can add tags and a short note, search instantly, filter by tag or unread, mark links as read or favourite, and bulk-import a list of URLs at once. Data is stored in MongoDB because each link is a self-contained document with a flexible shape (preview fields are sometimes missing, tags vary in number).

## 2. Project Goals

### Business Goals

- Give students one place to save and find links in seconds.
- Make saved links readable at a glance through automatic previews.
- Help users actually finish their reading list (unread filter, mark as read).

### Technical Goals

- Model link data in MongoDB with a Mongoose schema that includes validation and indexes.
- Implement full CRUD on links through a REST API.
- Integrate a third-party API (Microlink link preview) with timeouts and graceful fallback.
- Build a React UI using `useState` and controlled form inputs.
- Use core JavaScript concepts deliberately and visibly: async/await, Promises vs callbacks, closures, hoisting and the event loop.
- Follow a clean Git workflow and keep secrets in environment variables.

## 3. Stakeholders & Users

### Student (primary user)

- Saves links with tags and notes
- Searches and filters saved links
- Marks links as read / favourite
- Edits tags and notes
- Deletes links
- Bulk-imports links

### Future Scope

- **Study groups:** share a tag collection with friends.
- **Browser extension users:** save the current tab in one click.

## 4. User Stories

- As a student, I want to paste a URL and have the title and thumbnail filled in automatically so I don't type anything extra.
- As a student, I want my link to still save even if the preview can't be fetched, so a slow website never blocks me.
- As a student, I want to add tags like `dsa`, `react`, `exam` so I can group links.
- As a student, I want to write a short note ("watch from 12:30") so I remember why I saved it.
- As a student, I want to search as I type, across titles and notes, so I find links instantly.
- As a student, I want to filter by tag and by "unread only" so I can focus.
- As a student, I want to mark a link as read or favourite with one click.
- As a student, I want to edit or delete a link.
- As a student, I want to paste 20 URLs at once and have them all imported in the background so I can move my old notes in quickly.
- As a student, I want to be warned if I try to save a link I already saved.

## 5. Scope & Workflow

### In Scope

- Add link with automatic preview (Microlink API)
- List, search, filter (tag, unread, favourite) and sort links
- Edit note, tags, read and favourite status
- Delete link
- Refresh a failed preview
- Bulk import of URLs (processed in the background)
- List of all tags in use
- Duplicate URL detection
- Seed script that loads sample links from a JSON file

### Out of Scope (v1)

- User accounts / login (single-user app running locally)
- Browser extension
- Sharing links with others
- Full-text search of page content
- Mobile app

### Workflow

1. Student opens LinkStash in the browser.
2. Types or pastes a URL, optional tags and note, into the Add Link form.
3. Frontend sends `POST /api/links`.
4. Backend normalizes the URL and checks for duplicates.
5. Backend calls the Microlink API (8-second timeout).
6. The link is saved in MongoDB with the preview, or with `previewStatus: "failed"` and a fallback title if the API fails.
7. The new card appears at the top of the list.
8. Student searches, filters, marks as read, edits or deletes links.
9. For bulk import, backend replies `202 Accepted` immediately, saves the links as `pending`, and fills in previews in the background.

## 6. Technical Overview

### Proposed Technology Stack

| Layer | Choice |
|---|---|
| Frontend | React 18 (Vite), plain CSS |
| Backend | Node.js 20, Express.js |
| Database | MongoDB (Atlas free tier or local), Mongoose |
| Third-party API | Microlink (`https://api.microlink.io`) for link previews |
| HTTP client | `fetch` (browser and Node 20) |
| Version control | Git & GitHub |

### Core Modules

- Links Module (CRUD)
- Preview Module (third-party API integration)
- Import Module (bulk import, background processing)
- Tags Module
- Frontend: Add Link form, Filter bar, Link list, Edit dialog, Import dialog

### Major Functionalities

- Mongoose schema with validation, defaults, enum and indexes
- CRUD with Mongoose (`create`, `find`, `findById`, `findByIdAndUpdate`, `findByIdAndDelete`, `distinct`)
- Third-party API call with timeout and fallback
- Background processing of imports without blocking the server
- Debounced live search (closure)
- Controlled React forms with `useState`

### High-Level System Architecture

```
Student (Browser)
      |
      v
React Frontend (Vite)
  ├── AddLinkForm (controlled inputs, useState)
  ├── FilterBar (debounced search → closure)
  ├── LinkList / LinkCard
  └── api/linksApi.js (async/await fetch)
      |  REST API (JSON)
      v
Express Backend
  ├── routes → controllers → services
  ├── previewService ──────────► Microlink API (3rd-party)
  ├── importService (202 + background work → event loop)
  ├── validateObjectId / errorHandler middleware
      |
      v
MongoDB (links collection)
```

## 7. Features & REST API Endpoints

| Feature | Concept(s) Demonstrated | REST Endpoint(s) |
|---|---|---|
| Add link with preview | Mongo CRUD (create), 3rd-party API, async/await | `POST /api/links` |
| List / search / filter links | Mongo CRUD (find + query), Schema indexes | `GET /api/links?search=&tag=&unread=&favorite=&sort=` |
| Get one link | Mongo CRUD (findById) | `GET /api/links/:id` |
| Edit note / tags / read / favourite | Mongo CRUD (update), Schema validation | `PATCH /api/links/:id` |
| Delete link | Mongo CRUD (delete) | `DELETE /api/links/:id` |
| Retry preview | 3rd-party API | `POST /api/links/:id/refresh-preview` |
| Bulk import | Event loop (202 + background work), Promises | `POST /api/links/import` |
| List tags | Mongo `distinct` | `GET /api/tags` |
| Health check | System design | `GET /api/health` |

### Frontend Features (React)

| Feature | Concept(s) Demonstrated | API Consumed |
|---|---|---|
| Add Link form (URL, tags, note) | Controlled inputs, `useState`, async/await | `POST /api/links` |
| Link list with cards | `useState` (list state), component composition | `GET /api/links` |
| Search box | Closure (debounce), `useState` | `GET /api/links?search=` |
| Tag and unread filters | `useState`, controlled `<select>` and checkbox | `GET /api/links?tag=&unread=` |
| Mark read / favourite buttons | `useState` (optimistic update) | `PATCH /api/links/:id` |
| Edit dialog | Controlled inputs, `useState` | `PATCH /api/links/:id` |
| Import dialog (textarea of URLs) | Controlled textarea, async/await | `POST /api/links/import` |

## 8. Core JavaScript Concepts: Where They're Demonstrated

Language-level items (0.1 pt each). Each is marked with a `// CONCEPT:` comment in code so it's easy to find during the viva.

| Concept | Where It's Demonstrated |
|---|---|
| async/await | `frontend/src/api/linksApi.js`: every API call; `backend/src/services/previewService.js`: Microlink call with `try/catch` instead of `.then().catch()` chains. |
| Promises vs callbacks | `backend/scripts/seed.js`: reads `seed/links.json` with the callback-style `fs.readFile`, wraps it in a hand-written `readFileAsPromise()` that returns a `new Promise`, and shows the `fs/promises` equivalent. `Promise.allSettled` is used in the import service. |
| Closures | `frontend/src/utils/debounce.js`: `debounce(fn, delay)` returns a function that remembers its private `timerId` between calls; used by the search box so the API isn't called on every keystroke. |
| Hoisting | `backend/src/utils/urlUtils.js`: the exported helpers are called at the top of the file before their `function` declarations appear (works because function declarations are hoisted). A comment shows why the same thing with a `const` arrow function would throw (temporal dead zone). |
| Event loop | `backend/src/services/importService.js`: `POST /api/links/import` sends `202 Accepted` first, then schedules the slow preview work with `setImmediate`. While each preview `fetch` waits on the network, the event loop keeps serving other requests. Small batches (5 at a time) stop one import from flooding the API. |

## 9. HTTP Status Code Usage

| Status | When It's Used |
|---|---|
| 200 OK | Successful GET / PATCH, preview refreshed |
| 201 Created | Link created |
| 202 Accepted | Bulk import accepted; previews will be filled in the background |
| 204 No Content | Link deleted |
| 400 Bad Request | Invalid URL, invalid ObjectId, too many tags, note too long |
| 404 Not Found | Link not found |
| 409 Conflict | URL already saved |
| 500 Internal Server Error | Unexpected error, caught by the error handler |

Preview API failures never return an error to the user: the link is saved with `previewStatus: "failed"`.

## 10. All API Endpoints

### Links

- `POST /api/links`
- `GET /api/links`
- `GET /api/links/:id`
- `PATCH /api/links/:id`
- `DELETE /api/links/:id`
- `POST /api/links/:id/refresh-preview`
- `POST /api/links/import`

### Tags

- `GET /api/tags`

### System

- `GET /api/health`

## 11. Middleware & Cross-Cutting Concerns

- **cors:** allows the Vite dev server origin from `CLIENT_ORIGIN`.
- **express.json({ limit: '100kb' }):** parses JSON bodies with a size limit.
- **validateObjectId:** returns 400 for malformed `:id` values before Mongoose throws a `CastError`.
- **errorHandler:** maps Mongoose `ValidationError` → 400, duplicate key `11000` → 409, unknown → 500.

## 12. Environment Variables & Secrets

| Variable | Purpose |
|---|---|
| `PORT` | Express server port |
| `MONGO_URI` | MongoDB connection string (contains password for Atlas) |
| `CLIENT_ORIGIN` | Allowed CORS origin (e.g. `http://localhost:5173`) |
| `MICROLINK_API_KEY` | Optional. Only needed above the free daily limit |
| `PREVIEW_TIMEOUT_MS` | Timeout for the preview API (default 8000) |
| `VITE_API_URL` | Frontend: base URL of the backend |

All secrets live in git-ignored `.env` files (`backend/.env`, `frontend/.env`). The repo contains only `.env.example` files.

## 13. Risks & Assumptions

### Risks

- The Microlink free tier has a daily request limit. **Mitigation:** previews are cached in the database (fetched once per link), failures fall back to the hostname as title, and failed previews can be retried later.
- Slow websites could make saving feel slow. **Mitigation:** 8-second timeout with `AbortController`.
- The same page saved with small URL differences (`https://x.com/a/` vs `https://x.com/a`). **Mitigation:** URLs are normalized before saving, and `url` has a unique index.

### Assumptions

- Single user running the app locally, so no authentication is needed.
- Users save fewer than a few thousand links, so a regex search on indexed fields is fast enough.

## 14. Success Metrics

- Adding a link takes under 9 seconds even when the preview API is down (usually under 1 second).
- Search results update within 400 ms of the user stopping typing.
- Importing 20 URLs returns a response in under 300 ms (work continues in the background).
- No duplicate URLs in the database.

## 15. Project Score Concept Mapping & Points

Concepts already cleared on my Project Score dashboard (not claimed again): React component composition, useEffect, Async data fetching, Client-side routing, Problem modeling, System design basics, Server-side error handling.

### Mandatory concepts claimed (8)

| Concept | Pts | Category | Where it lives |
|---|---|---|---|
| State management with useState | 0.2 | Frontend | `AddLinkForm.jsx`, `App.jsx`, `FilterBar.jsx` |
| Schema modeling (Mongo) | 0.2 | NoSQL (Mongo) | `backend/src/models/Link.js` |
| CRUD operations (Mongo) | 0.2 | NoSQL (Mongo) | `backend/src/services/linkService.js` |
| JavaScript — async/await | 0.1 | Frontend | `linksApi.js`, `previewService.js` |
| JavaScript — Promises vs callbacks | 0.1 | Frontend | `scripts/seed.js`, `importService.js` |
| JavaScript — Closures | 0.1 | Frontend | `frontend/src/utils/debounce.js` |
| JavaScript — Hoisting | 0.1 | Frontend | `backend/src/utils/urlUtils.js` |
| JavaScript — Event loop | 0.1 | Frontend | `backend/src/services/importService.js` |

**Mandatory covered: 1.1 pts**

### Optional concepts claimed (2)

| Concept | Pts | Category | Where it lives |
|---|---|---|---|
| 3rd-party API integration | 0.3 | System & Integration | `backend/src/services/previewService.js` |
| Form handling — controlled inputs | 0.2 | Frontend | `AddLinkForm.jsx`, `EditLinkDialog.jsx`, `ImportDialog.jsx` |

**Optional added: 0.5 pts**

### Backup concepts (built in, claim only on a retry)

| Concept | Pts | Where it lives |
|---|---|---|
| Loading & error UI states | 0.2 | `App.jsx` (loading spinner, error banner), `LinkCard.jsx` (preview pending/failed) |
| Form validation | 0.2 | `AddLinkForm.jsx` (URL check before submit, max 10 tags) |

**Total for this viva: 1.1 (mandatory) + 0.5 (optional) = 1.6 pts**

### Overall plan across all three projects

| Project | Viva | Points |
|---|---|---|
| Already cleared | – | 1.4 |
| 01) SplitEase | Viva 1 | 2.5 |
| 02) LinkStash | Viva 2 | 1.6 |
| 03) QuizForge | Viva 3 | 2.2 |
| **Total** | | **7.7** (need 6.0) |

All 25 mandatory concepts are covered (7 already cleared + 18 across these three vivas), which the rules require before optional points count. Optional points planned: 1.0 + 0.5 + 1.6 = 3.1 (at least 1.4 needed).
