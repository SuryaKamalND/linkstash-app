# Low-Level Design (LLD)

## LinkStash: Read-Later Link Saver with Smart Previews

Related documents: [PRD.md](PRD.md) · [HLD.md](HLD.md)

---

## 1. Folder Structure

```
linkstash/
├── PRD.md  HLD.md  LLD.md  README.md
├── .gitignore                      # node_modules, .env, dist
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── seed/
│   │   └── links.json              # sample links
│   ├── scripts/
│   │   └── seed.js                 # CONCEPT: Promises vs callbacks
│   └── src/
│       ├── server.js               # connect Mongo, listen
│       ├── app.js                  # middleware + routes
│       ├── config/env.js
│       ├── models/
│       │   └── Link.js             # CONCEPT: Mongo schema
│       ├── routes/
│       │   ├── linkRoutes.js
│       │   └── tagRoutes.js
│       ├── controllers/
│       │   └── linkController.js
│       ├── services/
│       │   ├── linkService.js      # CONCEPT: Mongo CRUD
│       │   ├── previewService.js   # CONCEPT: 3rd-party API, async/await
│       │   └── importService.js    # CONCEPT: event loop
│       ├── middleware/
│       │   ├── validateObjectId.js
│       │   └── errorHandler.js
│       └── utils/
│           ├── urlUtils.js         # CONCEPT: hoisting
│           └── escapeRegex.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    └── src/
        ├── main.jsx
        ├── App.jsx                 # CONCEPT: useState (page state)
        ├── App.css
        ├── api/
        │   └── linksApi.js         # CONCEPT: async/await
        ├── utils/
        │   └── debounce.js         # CONCEPT: closures
        └── components/
            ├── AddLinkForm.jsx     # CONCEPT: controlled inputs
            ├── FilterBar.jsx
            ├── LinkList.jsx
            ├── LinkCard.jsx
            ├── EditLinkDialog.jsx
            └── ImportDialog.jsx
```

## 2. Mongoose Schema (`backend/src/models/Link.js`)

```js
const linkSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: [true, 'URL is required'],
      unique: true,                         // creates a unique index
      trim: true,
      match: [/^https?:\/\/.+/i, 'URL must start with http:// or https://'],
    },
    title:       { type: String, trim: true, maxlength: 300, default: '' },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    imageUrl:    { type: String, default: '' },
    siteName:    { type: String, default: '' },
    previewStatus: {
      type: String,
      enum: ['pending', 'ok', 'failed'],
      default: 'pending',
    },
    note: { type: String, trim: true, maxlength: [500, 'Note is too long'], default: '' },
    tags: {
      type: [{ type: String, lowercase: true, trim: true, maxlength: 30 }],
      validate: [arr => arr.length <= 10, 'Max 10 tags'],
      default: [],
    },
    isRead:     { type: Boolean, default: false },
    isFavorite: { type: Boolean, default: false },
  },
  { timestamps: true }                      // adds createdAt, updatedAt
);

linkSchema.index({ tags: 1 });             // multikey index for tag filter
linkSchema.index({ isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Link', linkSchema);
```

| Schema feature | Why |
|---|---|
| `required`, `match`, `maxlength`, custom `validate` | Bad data is rejected before it reaches the database |
| `enum` on `previewStatus` | Only 3 allowed states |
| `lowercase` on tags | `React` and `react` become the same tag |
| `unique` on `url` | Database-level duplicate protection (even if two requests race) |
| `timestamps` | Free `createdAt` for sorting |
| Indexes | Tag filter and "unread, newest first" stay fast |

## 3. Environment Variables

`backend/.env.example`
```env
PORT=4000
MONGO_URI=mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/linkstash
CLIENT_ORIGIN=http://localhost:5173
MICROLINK_API_KEY=
PREVIEW_TIMEOUT_MS=8000
```

`frontend/.env.example`
```env
VITE_API_URL=http://localhost:4000/api
```

Only variables starting with `VITE_` are exposed to the browser, so no secret is ever put in the frontend `.env`.

## 4. API Specification

### 4.1 `POST /api/links`

Request
```json
{ "url": "https://react.dev/learn/state-a-components-memory", "tags": ["react", "exam"], "note": "useState basics" }
```
`201`
```json
{
  "_id": "6756f0c2a1b2c3d4e5f60718",
  "url": "https://react.dev/learn/state-a-components-memory",
  "title": "State: A Component's Memory – React",
  "description": "Components often need to change what's on the screen…",
  "imageUrl": "https://react.dev/images/og-learn.png",
  "siteName": "React",
  "previewStatus": "ok",
  "note": "useState basics",
  "tags": ["react", "exam"],
  "isRead": false, "isFavorite": false,
  "createdAt": "2026-12-09T10:15:00.000Z", "updatedAt": "2026-12-09T10:15:00.000Z"
}
```
Errors: `400` invalid URL / too many tags / note too long · `409` already saved

### 4.2 `GET /api/links`

| Query | Example | Mongo filter |
|---|---|---|
| `search` | `react` | `{ $or: [{ title: /react/i }, { note: /react/i }] }` (input escaped) |
| `tag` | `exam` | `{ tags: 'exam' }` |
| `unread` | `true` | `{ isRead: false }` |
| `favorite` | `true` | `{ isFavorite: true }` |
| `sort` | `oldest` | `newest` (default) → `{ createdAt: -1 }`, `oldest` → `{ createdAt: 1 }`, `title` → `{ title: 1 }` |

`200` `{ "count": 2, "links": [ ... ] }` (max 200 results)

### 4.3 `GET /api/links/:id`

`200` link · `400` bad id · `404` not found

### 4.4 `PATCH /api/links/:id`

Allowed fields only: `note`, `tags`, `isRead`, `isFavorite`. Other fields are ignored (whitelist).
```json
{ "isRead": true }
```
`200` updated link (`{ new: true, runValidators: true }`) · `400` validation · `404`

### 4.5 `DELETE /api/links/:id`

`204` · `404`

### 4.6 `POST /api/links/:id/refresh-preview`

Re-runs `getPreview` and updates the document. `200` updated link · `404`

### 4.7 `POST /api/links/import`

Request
```json
{ "urls": ["https://a.com", "https://b.com", "not a url", "https://a.com"] }
```
Rules: 1–50 items.
`202`
```json
{ "queued": 2, "skipped": { "invalid": 1, "duplicates": 1 } }
```

### 4.8 `GET /api/tags`

`200` `["dsa", "exam", "react"]` (from `Link.distinct('tags')`, sorted)

### 4.9 `GET /api/health`

`200` `{ "status": "ok", "db": "connected" }` (`mongoose.connection.readyState === 1`)

## 5. Backend Key Functions

### 5.1 `services/linkService.js`: CRUD

| Function | Mongoose call |
|---|---|
| `createLink({url, tags, note})` | `normalizeUrl` → `Link.exists({ url })` → `getPreview(url)` → `Link.create({...})` |
| `listLinks(query)` | `buildFilter(query)` → `Link.find(filter).sort(sortMap[query.sort]).limit(200).lean()` |
| `getLink(id)` | `Link.findById(id).lean()` → 404 if null |
| `updateLink(id, body)` | `pick(body, ['note','tags','isRead','isFavorite'])` → `Link.findByIdAndUpdate(id, updates, { new: true, runValidators: true })` |
| `deleteLink(id)` | `Link.findByIdAndDelete(id)` → 404 if null |
| `refreshPreview(id)` | `findById` → `getPreview(link.url)` → `Object.assign(link, preview)` → `link.save()` |
| `listTags()` | `Link.distinct('tags')` → sort |

`buildFilter` uses `escapeRegex(search)` so characters like `.*+?` in the search box are treated as plain text (prevents regex injection and slow regexes).

### 5.2 `services/previewService.js`: third-party API + async/await

```js
// CONCEPT: async/await + 3rd-party API integration
async function getPreview(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.PREVIEW_TIMEOUT_MS);
  try {
    const endpoint = `https://api.microlink.io/?url=${encodeURIComponent(url)}`;
    const headers = env.MICROLINK_API_KEY ? { 'x-api-key': env.MICROLINK_API_KEY } : {};
    const res = await fetch(endpoint, { signal: controller.signal, headers });
    if (!res.ok) throw new Error(`Microlink HTTP ${res.status}`);
    const body = await res.json();
    if (body.status !== 'success') throw new Error(`Microlink status ${body.status}`);
    const d = body.data;
    return {
      title: d.title || hostnameOf(url),
      description: d.description || '',
      imageUrl: d.image?.url || d.logo?.url || '',
      siteName: d.publisher || hostnameOf(url),
      previewStatus: 'ok',
    };
  } catch (err) {
    console.warn('preview failed:', url, err.message);   // timeout, network, rate limit
    return { title: hostnameOf(url), description: '', imageUrl: '', siteName: hostnameOf(url), previewStatus: 'failed' };
  } finally {
    clearTimeout(timer);
  }
}
```

Key points for the viva: `encodeURIComponent` (the URL is a query parameter), timeout through `AbortController`, checking both HTTP status and the API's own `status` field, mapping the external shape to our own shape, and never letting the external failure break our endpoint.

### 5.3 `services/importService.js`: event loop

```js
// CONCEPT: event loop
async function startImport(rawUrls) {
  const normalized = rawUrls.map(safeNormalize).filter(Boolean);
  const valid = [...new Set(normalized)];                       // drop repeats inside the list
  const existing = await Link.distinct('url', { url: { $in: valid } });
  const toInsert = valid.filter(u => !existing.includes(u));
  const docs = await Link.insertMany(toInsert.map(url => ({ url, title: hostnameOf(url) })));  // previewStatus: 'pending'

  // Do NOT await this. Schedule it for after the current request finishes.
  // setImmediate puts the callback in the "check" phase of the event loop,
  // so the 202 response is sent first, then the slow preview work starts.
  setImmediate(() => processInBatches(docs.map(d => d._id)).catch(console.error));

  return {
    queued: docs.length,
    skipped: {
      invalid: rawUrls.length - normalized.length,
      duplicates: normalized.length - docs.length,              // repeats in the list + already saved
    },
  };
}

async function processInBatches(ids, size = 5) {
  for (let i = 0; i < ids.length; i += size) {
    const batch = ids.slice(i, i + size);
    // While these 5 fetches wait on the network, Node's event loop is free
    // to handle other incoming HTTP requests.
    await Promise.allSettled(batch.map(id => refreshPreview(id)));
  }
}
```

Explanation to give: JavaScript runs on one thread. `await fetch()` hands the network wait to the system and frees the call stack. When a response arrives, its callback is queued and the event loop runs it once the stack is empty. Promise callbacks (`.then`, code after `await`) are **microtasks** and run before **macrotasks** like `setTimeout` and `setImmediate`.

### 5.4 `utils/urlUtils.js`: hoisting

```js
// CONCEPT: hoisting
// These exports appear BEFORE the function definitions below.
// This works because function declarations are hoisted: the whole function
// is created when the module starts, before any line runs.
module.exports = { normalizeUrl, isValidUrl, hostnameOf, safeNormalize };

function normalizeUrl(input) {
  if (!isValidUrl(input)) throw new AppError(400, 'Invalid URL');   // isValidUrl is also hoisted
  const u = new URL(input.trim());
  u.hash = '';                                                         // drop #section
  ['utm_source', 'utm_medium', 'utm_campaign'].forEach(p => u.searchParams.delete(p));
  let out = u.toString();
  if (out.endsWith('/') && u.pathname !== '/') out = out.slice(0, -1);
  return out;
}

function isValidUrl(input) {
  try { const u = new URL(input); return u.protocol === 'http:' || u.protocol === 'https:'; }
  catch { return false; }
}

function hostnameOf(url) { return new URL(url).hostname.replace(/^www\./, ''); }

function safeNormalize(input) { try { return normalizeUrl(input); } catch { return null; } }

// If these were written as  const normalizeUrl = (input) => {...}
// the module.exports line above would throw a ReferenceError,
// because let/const are hoisted but stay in the "temporal dead zone"
// until their line runs. var would be hoisted as undefined.
```

### 5.5 `scripts/seed.js`: Promises vs callbacks

```js
// CONCEPT: Promises vs callbacks
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Link = require('../src/models/Link');
const env = require('../src/config/env');

// 1) Callback style (how Node APIs originally worked):
//    fs.readFile(path, 'utf8', (err, data) => { if (err) ...; use(data) })
//    Nesting several of these leads to "callback hell".

// 2) Wrapping the callback API in a Promise by hand:
function readFileAsPromise(path) {
  return new Promise((resolve, reject) => {
    fs.readFile(path, 'utf8', (err, data) => (err ? reject(err) : resolve(data)));
  });
}

// 3) The built-in Promise version does the same thing:
//    const data = await require('fs/promises').readFile(path, 'utf8');

async function main() {
  await mongoose.connect(env.MONGO_URI);
  const raw = await readFileAsPromise(path.join(__dirname, '../seed/links.json'));
  const items = JSON.parse(raw);
  await Link.deleteMany({});
  await Link.insertMany(items);
  console.log(`Seeded ${items.length} links`);
  await mongoose.disconnect();
}
main().catch(err => { console.error(err); process.exit(1); });
```

### 5.6 Middleware

| File | Logic |
|---|---|
| `validateObjectId.js` | `mongoose.isValidObjectId(req.params.id)` else `400 { error: 'Invalid id' }` |
| `errorHandler.js` | `ValidationError` → 400 + `Object.values(err.errors).map(e => e.message)`; `err.code === 11000` → 409; `AppError` → its status; otherwise 500 |

## 6. Frontend Design

### 6.1 State in `App.jsx`

```js
const [links, setLinks]     = useState([]);
const [filters, setFilters] = useState({ search: '', tag: '', unread: false, favorite: false, sort: 'newest' });
const [tags, setTags]       = useState([]);
const [loading, setLoading] = useState(false);
const [error, setError]     = useState('');
const [editing, setEditing] = useState(null);   // link being edited, or null
const [showImport, setShowImport] = useState(false);
```

State update rules:
- Never mutate: `setLinks(prev => [newLink, ...prev])`, `setLinks(prev => prev.filter(l => l._id !== id))`.
- Use the **functional form** `setX(prev => …)` whenever the new value depends on the old one.
- Mark read / favourite updates the UI first (optimistic), then calls the API; on failure it puts the old value back and shows an error.

### 6.2 `AddLinkForm.jsx`: controlled inputs

```jsx
// CONCEPT: form handling with controlled inputs
const [form, setForm] = useState({ url: '', tags: '', note: '' });
const [submitting, setSubmitting] = useState(false);
const [formError, setFormError] = useState('');

function handleChange(e) {
  const { name, value } = e.target;
  setForm(prev => ({ ...prev, [name]: value }));     // one handler for all inputs
}

async function handleSubmit(e) {
  e.preventDefault();
  if (!/^https?:\/\//i.test(form.url)) return setFormError('Enter a full URL starting with http(s)://');
  const tags = form.tags.split(',').map(t => t.trim()).filter(Boolean);
  if (tags.length > 10) return setFormError('Max 10 tags');
  setSubmitting(true); setFormError('');
  try {
    const link = await createLink({ url: form.url, tags, note: form.note });
    onAdded(link);
    setForm({ url: '', tags: '', note: '' });       // reset works because inputs are controlled
  } catch (err) {
    setFormError(err.message);                        // e.g. "Link already saved"
  } finally {
    setSubmitting(false);
  }
}
// <input name="url" value={form.url} onChange={handleChange} />  ← React state is the single source of truth
```

### 6.3 `utils/debounce.js`: closures

```js
// CONCEPT: closures
export function debounce(fn, delay = 300) {
  let timerId;                          // private variable, lives in the closure
  return function (...args) {           // the returned function "remembers" timerId
    clearTimeout(timerId);
    timerId = setTimeout(() => fn(...args), delay);
  };
}
```
In `FilterBar.jsx` the debounced function is created **once** with `useMemo(() => debounce(v => onChange({ search: v }), 300), [])`. If it were created on every render, each render would get a new closure with a new `timerId`, and debouncing would stop working.

### 6.4 `api/linksApi.js`: async/await

```js
const BASE = import.meta.env.VITE_API_URL;

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const getLinks      = (params) => request(`/links?${new URLSearchParams(params)}`);
export const createLink    = (body)   => request('/links', { method: 'POST', body: JSON.stringify(body) });
export const updateLink    = (id, b)  => request(`/links/${id}`, { method: 'PATCH', body: JSON.stringify(b) });
export const deleteLink    = (id)     => request(`/links/${id}`, { method: 'DELETE' });
export const importLinks   = (urls)   => request('/links/import', { method: 'POST', body: JSON.stringify({ urls }) });
export const getTags       = ()       => request('/tags');
```

## 7. Test Checklist

| # | Test | Expected |
|---|---|---|
| 1 | Save a valid URL | 201, card shows title and image |
| 2 | Save the same URL with a trailing `/` or `#hash` | 409 (normalized to the same URL) |
| 3 | Save `notaurl` | Form error, no request sent |
| 4 | Turn off internet for the backend / set timeout to 1 ms | Link still saved, `previewStatus: failed`, title = hostname |
| 5 | Click "Retry preview" on a failed card | Preview filled, status `ok` |
| 6 | Type "react" quickly in search | Only 1 request after typing stops (check Network tab) |
| 7 | Search `.*` | Treated as text, no crash, no "match everything" |
| 8 | Filter tag `exam` + unread | Only unread links with that tag |
| 9 | Add 11 tags via PATCH | 400 "Max 10 tags" |
| 10 | `GET /api/links/123` | 400 invalid id |
| 11 | Import 20 URLs | 202 in under 300 ms, cards fill in over a few seconds |
| 12 | While import runs, call `GET /api/health` | Responds instantly (event loop not blocked) |
| 13 | `npm run seed` | "Seeded N links" |
| 14 | Delete a link | 204, card disappears |

## 8. Viva Cheat Sheet: Concept → Exact File

| Concept | Show this | Be ready to explain |
|---|---|---|
| useState | `App.jsx`, `AddLinkForm.jsx` | Why not mutate arrays, functional updates, optimistic update + rollback |
| Schema modeling (Mongo) | `models/Link.js` | Validation, enum, defaults, indexes, why tags are embedded |
| CRUD (Mongo) | `services/linkService.js` | `create` / `find` / `findByIdAndUpdate` with `runValidators` / `findByIdAndDelete`, `.lean()` |
| async/await | `previewService.js`, `linksApi.js` | `try/catch/finally` vs `.then().catch()`, what `await` actually pauses |
| Promises vs callbacks | `scripts/seed.js` | Wrapping a callback in `new Promise`, `resolve`/`reject`, `Promise.allSettled` vs `Promise.all` |
| Closures | `utils/debounce.js`, `FilterBar.jsx` | Private `timerId`, why `useMemo` keeps one closure |
| Hoisting | `utils/urlUtils.js` | Function declarations vs `var` vs `let/const` (TDZ) |
| Event loop | `services/importService.js` | 202 then `setImmediate`, call stack, microtasks vs macrotasks, non-blocking I/O |
| 3rd-party API integration | `services/previewService.js` | Timeout, `encodeURIComponent`, mapping response, fallback, rate limits, API key in env |
| Controlled inputs | `AddLinkForm.jsx`, `ImportDialog.jsx` | `value` + `onChange`, single `handleChange` with `[name]`, resetting the form |
| *(backup)* Loading & error UI | `App.jsx`, `LinkCard.jsx` | `loading` / `error` state, `finally`, pending/failed preview badges |
| *(backup)* Form validation | `AddLinkForm.jsx` | Client check before request + server validation as the real guard |
