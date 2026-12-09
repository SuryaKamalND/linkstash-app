# Concepts: LinkStash (Viva 2 of 3)

Concepts to claim in the Project Assessor viva for this repo: 10 (the maximum per viva).
Points and the required/optional split are from the official Project Score concept list.

## Required (mandatory)

| Concept | Category | Points | Where it lives |
|---|---|---|---|
| State management with useState | Frontend | 0.2 | `frontend/src/App.jsx`, `frontend/src/components/AddLinkForm.jsx` |
| Schema modeling (Mongo) | NoSQL (Mongo) | 0.2 | `backend/src/models/Link.js` |
| CRUD operations (Mongo) | NoSQL (Mongo) | 0.2 | `backend/src/services/linkService.js` |
| JavaScript — async/await | Frontend | 0.1 | `frontend/src/api/linksApi.js`, `backend/src/services/previewService.js` |
| JavaScript — Promises vs callbacks | Frontend | 0.1 | `backend/scripts/seed.js` |
| JavaScript — Closures | Frontend | 0.1 | `frontend/src/utils/debounce.js` |
| JavaScript — Hoisting | Frontend | 0.1 | `backend/src/utils/urlUtils.js` |
| JavaScript — Event loop | Frontend | 0.1 | `backend/src/services/importService.js` |

**Required total: 1.1**

## Optional

| Concept | Category | Points | Where it lives |
|---|---|---|---|
| 3rd-party API integration | System & Integration | 0.3 | `backend/src/services/previewService.js` (Microlink API) |
| Form handling — controlled inputs | Frontend | 0.2 | `frontend/src/components/AddLinkForm.jsx`, `EditLinkDialog.jsx`, `ImportDialog.jsx` |

**Optional total: 0.5**

Backups (built in, not claimed because this viva is full): Loading & error UI states (optional, 0.2), Form validation (optional, 0.2).

## Total points

**1.1 required + 0.5 optional = 1.6**
