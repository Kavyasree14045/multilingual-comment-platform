# CommentSpace — Multilingual Comment Section (Internship Demo)

## Features
- Multilingual comment entry (language selection and language labels)
- Translation button and preferred target-language selection
- Username and posted timestamp
- Optional location sharing (hidden by default)
- Demo checks for blocked terms, repetitive content, spam patterns, symbol-only comments
- Like/dislike interactions
- Report comments into a moderation queue; no automatic deletion based on dislike count
- Moderator can mark report reviewed or remove comment
- Responsive UI
- Local browser storage for demo persistence

## Run locally
1. Extract this project folder.
2. Open `index.html` in a browser. (For best results, use VS Code and Live Server.)
3. Post sample comments, test votes and report flow.

## Translation integration
Translation is intentionally not enabled by default. To integrate a translation provider:
1. Configure a trusted translation API endpoint in `script.js` in `translateText()`.
2. For a real deployment, route requests through your backend and keep provider API keys on the server.
3. Do not send sensitive user content to an untrusted translation service.

The frontend expects a LibreTranslate-compatible JSON endpoint returning `{ "translatedText": "..." }`.
Example request body: `{ "q": "text", "source": "en", "target": "te", "format": "text" }`.

## Important production limitations
This is a front-end prototype, not a production moderation system:
- The abusive-term list is placeholder-only. Replace it with reviewed multilingual moderation rules and/or a moderation service.
- Frontend filters can be bypassed. Enforce moderation and rate limits server-side.
- LocalStorage data is only stored in this browser; comments, votes and reports are not shared between users.
- Demo vote tracking is per browser and can be reset/modified.
- Reporting and moderation actions are not authenticated.
- For a real app, add backend authentication, database, server-side validation, audit logs, rate limiting, privacy controls, and role-based moderator access.

## Suggested full-stack architecture
Frontend: React or HTML/CSS/JS
Backend: Node.js + Express API
Database: MongoDB
Translation: Translation provider API behind backend
Moderation: Server-side text moderation + rate limiting + review queue
Deployment: Frontend hosting and backend hosting; configure CORS and environment variables
