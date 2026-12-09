# LinkStash: Read-Later Link Saver with Smart Previews

Paste a link and LinkStash fetches its title, description and thumbnail automatically (Microlink API). Tag it, add a note, search as you type, filter by tag / unread / favourite, and bulk-import many links at once.

**Stack:** React (Vite) · Node.js 20 · Express · MongoDB + Mongoose · Microlink API

Docs: [PRD.md](PRD.md) · [HLD.md](HLD.md) · [LLD.md](LLD.md)

---

## Run it

You need MongoDB: either a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster, a local `mongod`, or Docker:

```bash
docker run -d --name linkstash-mongo -p 27017:27017 mongo:7
```

### Backend (terminal 1)

```bash
cd backend
cp .env.example .env        # set MONGO_URI if you use Atlas
npm install
npm run seed                # optional: 5 sample links
npm run dev                 # http://localhost:4000/api/health
```

### Frontend (terminal 2)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

## API

| Method | Path | What it does |
|---|---|---|
| POST | `/api/links` | Save `{ url, tags?, note? }` and fetch its preview → 201 / 400 / 409 |
| GET | `/api/links` | List; `?search=&tag=&unread=true&favorite=true&sort=newest\|oldest\|title` |
| GET | `/api/links/:id` | One link |
| PATCH | `/api/links/:id` | Update `note`, `tags`, `isRead`, `isFavorite` |
| DELETE | `/api/links/:id` | Delete → 204 |
| POST | `/api/links/:id/refresh-preview` | Retry the preview API |
| POST | `/api/links/import` | `{ urls: [...] }` (max 50) → 202, previews fill in the background |
| GET | `/api/tags` | All tags in use |
| GET | `/api/health` | API + DB status |

## Where each concept lives

Each file below has a `// CONCEPT:` comment at the top.

| Concept | File |
|---|---|
| useState | `frontend/src/App.jsx` |
| Controlled form inputs | `frontend/src/components/AddLinkForm.jsx` |
| Closures (debounce) | `frontend/src/utils/debounce.js`, used in `FilterBar.jsx` |
| async/await | `frontend/src/api/linksApi.js`, `backend/src/services/previewService.js` |
| Mongo schema | `backend/src/models/Link.js` |
| Mongo CRUD | `backend/src/services/linkService.js` |
| 3rd-party API | `backend/src/services/previewService.js` |
| Event loop | `backend/src/services/importService.js` |
| Hoisting | `backend/src/utils/urlUtils.js` |
| Promises vs callbacks | `backend/scripts/seed.js` |
