---
# Decision 001: Tech Stack

Date: 2026-07-06

## Choices
- Framework: Next.js 14 (App Router)
- Database: PostgreSQL + Prisma ORM
- Auth: NextAuth.js
- Storage: Local filesystem (./generated/ folder)
- Documents: docx library (DOCX), Puppeteer (PDF)
- Styling: Tailwind CSS
- Deployment: Vercel (when ready)

## Rationale
Simple, well-documented stack suitable for a first full-stack learning project.
One repo for frontend and backend (API routes). Prisma makes DB work beginner-friendly.
---
