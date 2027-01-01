# AI Anime Studio

Cloud-first workspace for planning and producing short anime episodes.

## Current status

This repository currently contains the first responsive PWA interface foundation:
- New-project form (title, premise, episode length, voice language, subtitle language)
- Local draft preview in the browser
- Offline story-outline prototype: creates a sample cast and four timed scenes/dialogue blocks from a project premise (template-based, not an AI model)
- PWA manifest and a basic service worker shell cache

**Not implemented yet:** AI story generation, character/scene image generation, voice generation, subtitle timing/translation, video editing/rendering, MP4 export, and publishing integrations. The current interface does not call external APIs and does not spend provider credits.

## Open the app

The app is a static web app. To preview it, serve the repository root with any static web host. Opening `index.html` directly works for the basic form, but service-worker/PWA features require HTTPS or localhost.

## Planned implementation order

1. Validate the UI and project data model.
2. Add a secure server-side API layer; never put provider secrets in browser code.
3. Add structured story/series bible generation and validation.
4. Add character and scene asset generation with continuity metadata.
5. Add Thai/English voice and subtitle pipeline.
6. Add vertical video rendering and MP4 export.
7. Add optional publishing integrations, always requiring user approval.

## Cost and privacy

No paid API, credit purchase, subscription, or publishing action should be triggered without explicit user approval. Provider keys must be stored as server-side secrets, not committed to this repository.
