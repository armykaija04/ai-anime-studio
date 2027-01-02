# AI Anime Studio

Cloud-first workspace for planning and producing short anime episodes.

## Current status

This repository currently contains the first responsive PWA interface foundation:
- New-project form (title, premise, episode length, voice language, subtitle language)
- Local draft preview in the browser
- Offline story-outline prototype: creates a sample cast and four timed scenes/dialogue blocks from a project premise (template-based, not an AI model)
- PWA manifest and service-worker shell cache
- Local production control center: project backup/restore, structural quality checks, subtitle SRT export and manual approval checklist
- Storyboard workbench: per-scene timing, shot list CSV, production handoff JSON, and per-scene image/voice/sound/edit tracking
- AI Director Desk: builds a context-aware next-episode prompt from the saved series bible and recent episodes, plus a deeper structural continuity audit
- Device Voice Preview: previews per-character dialogue using voices installed in the current browser/device and stores voice selections locally
- Scene Prompt Pack v2: generates separate visual and negative prompts for every scene, includes scene-specific image instructions, character locks and exclusions, and exports the actual image prompt separately. This improves prompt specificity but does not prove that an external image provider followed the prompt.

**Still not implemented:** real AI story generation (the Director Desk only prepares prompts for an external model), reliable semantic image verification, downloadable voice/audio generation (the current voice lab is preview-only), automatic subtitle translation/timing, video editing/rendering, MP4 export, and direct publishing integrations. The Director Desk performs structural checks only; it does not infer story content or inspect image pixels. Scene status checkboxes are manual production tracking only; they do not generate or verify assets. The current interface does not call external APIs and does not spend provider credits.

## Open the app

The app is a static web app. To preview it, serve the repository root with any static web host. Opening `index.html` directly works for the basic form, but service-worker/PWA features require HTTPS or localhost.

## Planned implementation order

1. Add a secure server-side API layer; never put provider secrets in browser code.
2. Add structured story/series bible generation and validation.
3. Add character and scene asset generation with semantic continuity checks.
4. Add Thai/English voice and subtitle pipeline.
5. Add vertical video rendering and MP4 export.
6. Add optional publishing integrations, always requiring user approval.

## Cost and privacy

No paid API, credit purchase, subscription, or publishing action should be triggered without explicit user approval. Provider keys must be stored as server-side secrets, not committed to this repository.
