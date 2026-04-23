# PocketSized v1 Specification

## 1) Product Vision
PocketSized is a desktop-first presentation design app that combines:
- Notion-like hierarchical document organization.
- Canva-like canvas editing and template workflows.
- Export-first output for modern presenters.
- Motion-beat animation for polished slide-to-video storytelling.

Primary output formats: **PNG**, **PDF**, and **MP4**.
Primary user goal: create single- and multi-page presentations quickly with polished design quality.

Target users: graphic designers and novices who need a guided, intuitive, professional workflow.

Primary platforms: **Linux** and **macOS**.
Secondary compile target: **Windows**.

## 2) Core UX Principles
- Familiar controls with high predictability and low visual noise.
- Left-side hierarchical workspace (Project → Slides).
- Central canvas with responsive editing tools.
- Right-side context/property panel for selected element settings.
- Clear command layer and standard shortcuts.
- Undo/redo, autosave, and robust reopen behavior.
- Animation should remain visual and state-based before it becomes deeply technical.

## 3) `.pocket` File Format (v1)
The project file is a zip container with extension `.pocket`.

### 3.1 File contract
- Extension: `.pocket`
- MIME type (recommended): `application/x-pocket+zip`
- Internal marker: root `manifest.json` must include `format: "pocket"`
- Reader behavior: prefer extension, fallback to manifest marker for compatibility.

### 3.2 Required archive layout
```text
manifest.json
project.json
pages/{pageId}.json
assets/manifest.json
assets/{assetId}.{ext}
notes/{scopeId}.json
fonts/manifest.json
fonts/{fontId}.woff2
thumbnails/{pageId}.png
exports/{jobId}.json
```

## 4) File schemas (v1)

### 4.1 `manifest.json`
- `format`: `"pocket"`
- `schemaVersion`: semver string, e.g. `"1.0.0"`
- `appName`: optional, e.g. `"PocketSized"`
- `minReaderVersion`: optional reader floor, e.g. `"0.1.0"`
- `projectId`: UUID
- `createdAt`: ISO 8601 timestamp
- `updatedAt`: ISO 8601 timestamp
- `createdBy`: optional identity string
- `lastModifiedBy`: optional identity string
- `checksum`: optional archive checksum for integrity checks
- `flags`: optional feature flags map

### 4.2 `project.json`
- `id`: UUID
- `name`: project title
- `tree`: hierarchical nodes for project/document/page grouping
- `assets`: list of references to `assets/manifest.json`
- `notesIndex`: map of note scopes to `notes` entries
- `settings`: canvas defaults and export defaults
- `timeline`: optional project-level timeline metadata for slide ordering, audio tracks, and caption tracks

### 4.3 `pages/{pageId}.json`
- `id`: page UUID
- `documentId`: parent document
- `name`: page label
- `order`: page ordering integer
- `size`: canvas dimensions
- `background`: color/gradient/image reference
- `elements`: ordered render graph
- `animations`: optional beat-based animation payload

### 4.7 Animation payload direction

Pocket v1 animation should be modeled as ordered **motion beats**.

Each beat should contain:

- `id`
- `durationMs`
- `easing`
- `startState`
- `finishState`

The editor-facing model is:

- `Start` canvas
- `Finish` canvas
- Pocket computes the in-between states

Shared layer content remains stable across the two canvases.
Per-beat differences should focus initially on:

- position
- size
- rotation
- opacity

### 4.7.1 Object identity for animation

Animation continuity should rely on stable hidden object ids, not hashes derived from content.

Rules:

- each layer/object gets a generated internal id at creation time
- beat states reference those ids
- the id remains stable even when content or style changes
- user-facing layer names stay editable and are not the animation identity

Hashing may still be useful for assets and deduplication, but it should not be the primary object identity system for motion.

This allows Pocket to keep a simple tweening workflow while remaining compatible with richer keyframe systems later.

### 4.8 Audio and captions direction

Audio and subtitle workflows should not be modeled as ordinary text-layer animation.

Pocket should instead reserve separate timeline systems for:

- audio tracks
- caption cue tracks

This keeps object animation and timed subtitle/media behavior cleanly separated.

### 4.4 `assets/manifest.json`
- `assets`: array with per-asset entries
  - `id`: asset UUID
  - `name`: original file name
  - `type`: `image | video | audio | document`
  - `mimeType`
  - `storageKey`: file path under `assets/`
  - `hash`: content hash
  - `sizeBytes`
  - `width`/`height` where known

### 4.5 `notes/{scopeId}.json`
- Notes are scoped by `project`, `document`, `page`, or `element`
- Each note includes: `id`, `author`, `text`, `createdAt`, `updatedAt`, `resolved`
- Supports collaborative extension in future versions

### 4.6 `fonts/manifest.json`
- `fonts`: array with:
  - `id`, `family`, `style`, `weight`, `axes`, `source`, `license`, `file`, `hash`
- `source` supports:
  - `embedded`
  - `google`
  - `system`
- Pocket should treat fonts as project assets rather than ambient machine state.
- Local or system fonts selected by a user should be imported into the project and embedded into the `.pocket` archive by default when available.
- `system` references are allowed as a fallback mode, but they should be treated as an exception path rather than the normal project model.

## 5) Versioning and migration
- The manifest `schemaVersion` is the compatibility boundary.
- Readers must ignore unknown fields.
- Unsupported versions may open read-only with migration prompts.
- Additive changes preferred within a major line.

## 6) Integrity and security
- Validate archive paths to prevent zip traversal.
- Reject unsupported executable or binary file types outside approved mime scopes.
- Ensure every `page`, `asset`, and note reference resolves to a valid record.

## 7) Google Fonts policy
- Editing session may use network-loaded Google Fonts for convenience.
- Google Fonts chosen in the editor should be materialized as embedded project font assets before export.
- Local fonts chosen in the editor should be copied into the project font library and embedded into the `.pocket` archive by default.
- Exports must use embedded project fonts for deterministic rendering across machines.
- Font files in projects should be hashed and listed in `fonts/manifest.json`.
- Product assumption: Pocket files are commonly shared in professional and team workflows, so portability should be the default behavior for project fonts.

## 8) High-level project scope
- Build a robust project tree + multi-page design canvas.
- Implement templates, local asset import, and fast edits.
- Export PNG, PDF, and MP4.
- Support motion-beat slide animation as the path to MP4 output.
- Add note-taking at project/page/element scope.
- Store all project packages using `.pocket` with schema validation.

## 9) Out-of-scope for v1
- Real-time collaborative editing
- Full plugin system
- Cloud-first sync as default
- Advanced motion-graphics graph editor (defer)
- AI-assisted layer separation and inpainting workflows (defer)

## 10) Milestone definition for v1
1. Workspace, project tree, and asset import.
2. Core canvas editing (layers, transforms, text/image styling).
3. Template application and hierarchy-driven workflows.
4. Versioned `.pocket` persistence.
5. PNG/PDF export pipeline.
6. Motion-beat animation editor (`Start` / `Finish` state workflow).
7. MP4 export pipeline (storyboard-to-video).
8. Basic notes and export preview.
