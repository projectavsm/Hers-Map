# Project Change Log

Each entry below summarizes substantive fixes and architectural verifications performed by Copilot during this session.

## 2026-03-02

### Fixed
- Duplicate React key warnings in `MapSection.jsx` by deduplicating data and using stable composite keys.
- Corrected invalid feature ID extraction with explicit `dbId` check and console warnings.
- Added `useRef` guards in `MapPage.jsx` to prevent double fetches caused by DevMode StrictMode.
- Ensured review API calls are moved to `reviewApi.js`; `locationApi.js` no longer contains review logic.

### Architecture Verified
- `MapSection.jsx` handles UI/interaction only; network logic removed.
- `reviewApi.js` is solely responsible for review endpoints (CRUD).
- No business logic resides in components; separation between UI/API/backend is preserved.
- Lightweight hover behaviour remains; full review fetch occurs only on click.
- JWT requirement still only applies to review POST (handled transparently by service).

---
