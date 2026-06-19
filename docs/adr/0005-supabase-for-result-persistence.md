# Supabase for result persistence

The teacher-requested results overview requires aggregating quiz Results across multiple student devices. A custom REST API (e.g. Express + Postgres on Railway) was the obvious alternative but adds a service to deploy, maintain, and secure. Supabase's free tier provides a hosted Postgres database with a PostgREST API that the browser can call directly — eliminating the custom API layer entirely while keeping results in a structured, queryable store.

**Why not alternatives:**
- **localStorage only**: Can't aggregate across devices — each student's data stays on their own machine.
- **Export/import (CSV)**: Zero backend, but manual and fragile in a classroom setting.
- **Firebase Firestore**: Similar trade-offs to Supabase but NoSQL is a poor fit for tabular result data (student × question).
- **Custom REST API**: Full control, but adds a second deployment target and boilerplate for what is essentially a write-then-read results table.

Quiz data continues to be served as static JSON — Supabase is used only for writing and reading Results.

**Consequences:** The app now has an external dependency on Supabase. If the free tier is discontinued or the project scales beyond its limits, a migration is required. The teacher's `/results` page is protected by a secret URL rather than authentication — acceptable for a classroom tool but should be revisited if the data becomes sensitive.
