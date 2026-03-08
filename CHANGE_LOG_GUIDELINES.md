# Change Log Guidelines

This document describes when and how to record architectural or structural changes in the project.

## When to Log
- Any time you modify the application structure or service boundaries (e.g. splitting or merging modules, introducing new layers).
- When you identify and fix violations of core architectural principles (SRP, separation of concerns, DRY, etc.).
- When a configuration change or refactor affects multiple files or developer workflows.
- Do **not** log trivial code style edits, UI tweaks, or normal bug fixes unless they change architecture.

## Required Format for an Entry
Each entry should contain at least the following sections:
1. **Title:** A concise headline describing the change.
2. **Date:** When the change was made.
3. **Error Identified:** Brief statement of the issue, bug, or antipattern.
4. **Root Cause:** What allowed the problem to occur.
5. **Architectural Principle Violated:** e.g. "Single Responsibility Principle".
6. **Files Modified:** List of affected files (add new ones as needed).
7. **Impact:** Explain consequences, both positive (improvements) and potential regression risks.

Use markdown headings (`##`) and bullet lists for clarity.

## What **Not** to Log
- Minor code refactors that don't change module boundaries.
- Cosmetic changes, such as CSS tweaks or comment updates.
- Single-file bug fixes or feature additions unless they also involve architecture.

## Example Entry
```
## Review Service Isolation Refactor

**Date:** 2026-03-02

**Error Identified:**
Review-related API calls were mixed into the location service file, leading to poor separation of concerns.

**Root Cause:**
Monolithic service design that handled multiple domains.

**Architectural Principle Violated:**
Single Responsibility Principle.

**Files Modified:**
- frontend/src/services/locationApi.js
- frontend/src/services/reviewApi.js (new)
- frontend/src/components/MapSection.jsx
- ARCHITECTURE_CHANGE_LOG.md (this entry)
- CHANGE_LOG_GUIDELINES.md (added guidelines)

**Impact:**
Extracted review logic to dedicated module, simplified components, laid groundwork for easier testing and maintenance.
```

Follow these guidelines to keep our architecture documentation useful and consistent.
