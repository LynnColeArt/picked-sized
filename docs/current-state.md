# PocketSized current state

Updated: 2026-04-22

This document is the working snapshot of where the PocketSized repo currently stands.

## What is working now

### Core editor

- left rail project tree with slides
- central canvas with editable overflow area outside the export frame
- right-side inspector with `Style`, `Effects`, and `Animation` tabs
- layer list with:
  - select
  - reorder
  - rename
  - duplicate
  - delete
  - lock
  - visibility
- canvas layer pinned at the bottom

### Selection and manipulation

- single select
- multi-select with `Shift + Click`
- marquee selection
- group and ungroup
- drag move
- resize
- rotate
- smart guides
- align, distribute, arrange, and snap controls
- keyboard nudge

### Text

- inline double-click editing on canvas
- Google font picker with grouped categories and previews
- font size, weight, alignment, line height, letter spacing
- optional background styling
- outline controls
- effects support

### Shapes

- square, triangle, circle, octagon, and hexagon
- fill, border, corners
- distort support

### Images

- import from local disk
- embedded image state in-editor
- fit, fill, and stretch modes
- crop mode with dedicated on-canvas crop affordances
- replace image
- opacity and effects support

### Effects

- drop shadow
- blur
- glow
- distort
- noise
- pixelate where appropriate
- per-effect reset affordances

### Editing ergonomics

- undo and redo
- copy, paste, duplicate, delete
- keyboard shortcuts for common editing actions
- slider double-click reset in style and effects panels

### Export

- current-slide PNG export
- current-slide PDF export
- export clipped strictly to the canvas frame
- editor chrome, guides, handles, and overflow staging are excluded from output

## What is documented

- high-level product and `.pocket` format spec:
  - [pocket-v1-spec.md](/home/lynn/projects/PocketSized/docs/pocket-v1-spec.md)
- editor completion checklist:
  - [pre-animation-editor-checklist.md](/home/lynn/projects/PocketSized/docs/pre-animation-editor-checklist.md)
- animation direction:
  - [animation-beats-architecture.md](/home/lynn/projects/PocketSized/docs/animation-beats-architecture.md)
  - [animation-product-feel-notes.md](/home/lynn/projects/PocketSized/docs/animation-product-feel-notes.md)

## What is not done yet

- `.pocket` persistence and reopen flow
- MP4 export
- audio track support
- caption/subtitle cue system
- transcription flow
- animation tab implementation based on motion beats
- image corner radius
- advanced text box layout polish such as vertical alignment and padding

## Current animation decision

Pocket is not heading toward a graph-editor-first animation system.

The current agreed direction is:

- animation is modeled as **motion beats**
- each beat is edited as a pair of visual canvases:
  - `Start`
  - `Finish`
- shared content edits affect both sides
- pose and opacity can differ between the two sides
- Pocket computes the in-between states

This keeps the system simple while leaving room for richer internal keyframing later.

We are also explicitly preserving a small animation polish backlog for later:

- motion personality labels over raw easing jargon
- ghost motion hints while editing
- stronger beat-to-beat continuity cues
- other subtle “magic layer” interactions that reinforce PocketSized’s identity

## Repo sync note

The repo is now aligned on these three truths:

- the editor is strong enough to support real motion work next
- export is good enough to preserve design work now
- animation should be built on a beat-based model, not rushed into a graph editor
