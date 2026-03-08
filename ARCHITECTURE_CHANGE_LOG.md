# Architecture Change Log

This document records significant architectural changes made to the project. Each entry explains the problem, its cause, what was changed, and the incurred impact.

---

## Review Service Isolation Refactor

**Date:** 2026-03-02

**Error Identified:**
Review-related network operations were mixed into `locationApi.js` while the frontend also contained ad-hoc `fetch` calls in components for the same concern. This coupling made it difficult to maintain, test, and extend review functionality.

**Root Cause:**
A single service file (`locationApi.js`) was responsible for too many unrelated concerns, violating single responsibility. Reviews are conceptually a separate domain from locations.

**Architectural Principle Violated:**
Single Responsibility Principle / Separation of Concerns.

**Files Modified:**
- `frontend/src/services/locationApi.js` (removed review logic, ensured only location concerns remain)
- `frontend/src/services/reviewApi.js` (new file containing all review CRUD functions)
- `frontend/src/components/MapSection.jsx` (updated to use the new service and removed inline fetch)
- `ARCHITECTURE_CHANGE_LOG.md` (this entry)
- `CHANGE_LOG_GUIDELINES.md` (added guidelines for future entries)

**Impact:**
- Reviews now have a dedicated service module (`reviewApi.js`) with consistent error handling and token management.
- Components no longer perform their own network calls for reviews, reducing duplication and making them easier to test.
- The codebase is better modularized; future changes to reviews will be localized to one file.
- No runtime changes; existing API signatures were maintained to avoid breaking consumers.

---
