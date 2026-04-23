# PocketSized animation beats architecture

## Purpose

This document captures the agreed direction for PocketSized animation before we begin implementing the animation tab in earnest.

The goal is to preserve the original simplicity of slide tweening while leaving room for richer motion later.

## Core product decision

PocketSized animation should begin as a **visual start/finish system**, not a traditional graph editor.

The UI model is:

- each slide can contain one or more **motion beats**
- each beat is represented as:
  - a `Start` canvas
  - a `Finish` canvas
  - a `Duration`
  - an `Easing`
- Pocket computes the in-between states automatically

This keeps animation teachable while still mapping cleanly to an internal keyframe-capable system.

## Mental model

Pocket should treat a slide animation as a sequence of motion beats:

- Beat 1: `A -> B`
- Beat 2: `B -> C`
- Beat 3: `C -> D`

By default:

- the `Finish` state of beat `N` becomes the `Start` state of beat `N + 1`
- users tweak the next finish state instead of rebuilding the scene

This gives us the benefits of keyframes without asking users to think in diamonds and graph curves on day one.

## Shared content vs animated state

Within a single beat, the two canvases should represent the same slide and the same layer set.

### Shared across `Start` and `Finish`

- layer identity
- layer kind
- text content
- font family
- font size
- font weight
- fill and other non-animated style defaults
- image/video/audio asset references
- shape type
- layer order
- layer existence

### Allowed to differ between `Start` and `Finish`

- `x`
- `y`
- `width`
- `height`
- `rotation`
- `opacity`

### Explicit launch rule

Pocket v1 animation should focus on interpolating:

- position
- size
- rotation
- opacity

Other properties may become animatable later, but they should not complicate the first animation release.

## Why this is better than separate duplicated slides

The user is not editing:

- slide A
- slide B

They are editing:

- one layer
- with two motion states

This prevents the animation UI from feeling like maintaining two separate documents.

## How text changes are handled

Different text at the beginning and end of a beat should generally be achieved with **two layers**, not by changing a single layer's content over time.

Examples:

- old phrase fades/slides out
- new phrase fades/slides in
- one phrase starts off-canvas and enters

This works well with the existing overflow model and keeps the layer content model stable.

## Timeline shape

The bottom timeline should evolve into a visual beat editor.

Preferred direction:

- one row per beat
- two canvases per row: `Start` and `Finish`
- per-row `Duration`
- per-row `Easing`
- selected beat expands
- non-selected beats may collapse into lighter thumbnail rows

This keeps the system visual and approachable even when slides contain more than one motion beat.

## Internal data model direction

The UI should be simple, but the underlying model should remain keyframe-compatible.

At a high level:

- `Project`
  - slides
  - optional audio tracks later
  - optional caption tracks later
- `Slide`
  - static layer definitions
  - ordered motion beats
- `MotionBeat`
  - `id`
  - `startState`
  - `finishState`
  - `durationMs`
  - `easing`

Each state references the same layer ids, but stores the per-layer animated properties for that beat.

This preserves a future path toward richer keyframing without forcing that UI up front.

## Object identity

Pocket should use **stable hidden object ids** as the anchor for animation continuity.

### Rule

- each layer/object receives a generated internal id when it is created
- that id remains stable for the life of the object
- motion beats and state overrides reference that id
- user-facing names remain editable and separate from identity

### Why not hashing

Hashing should not be the primary identity system for animated objects.

It creates avoidable instability because:

- content edits can accidentally change identity
- duplicate objects become awkward to distinguish
- tiny visual edits can break continuity across beats

Animation needs the system to understand:

- this is still the same object

even when many of its properties change.

### Recommended model

- `objectId`: stable hidden internal identifier
- `name`: editable user-facing label
- `groupId`: optional grouping relationship
- `assetId`: optional linked asset identity for image/video/audio/font sources

### Result

Pocket gets:

- stable animation continuity
- reliable duplication and grouping behavior
- clean beat-to-beat override references
- no need to expose implementation identity to the user

## Captions and audio

Audio and subtitles should not be modeled as ordinary animated text layers.

Pocket should instead treat them as separate timeline systems:

- `Audio track`
- `Caption cue track`

Transcription and cue editing can come later, but the important architectural rule is:

- object animation uses beats
- captions use timed cues

These may render together in export, but they should not be the same subsystem.

## What is intentionally deferred

- full graph editor
- arbitrary property keyframing at launch
- complex caption authoring UI
- transcription pipeline
- AI-assisted layer separation and inpainting workflows

These are valuable, but they should land on top of a stable editor and beat-based animation model.

## Recommended implementation order

1. Single-beat animation per slide using `Start` and `Finish`
2. Play preview between the two states
3. Multiple beats per slide
4. Beat durations rolling up into total slide duration
5. Presets built on top of beats
6. Audio track support
7. Caption cue track
8. Transcription/import pipeline for subtitles

## Summary

Pocket animation should feel like:

- visual
- direct
- state-based
- beginner-friendly

Not like:

- a miniature motion-graphics graph editor

The beat model gives us the simple tweening workflow we wanted originally, while still leaving a sane path to more sophisticated motion later.

For product-feel and polish ideas that should shape the system later, see:

- [animation-product-feel-notes.md](/home/lynn/projects/PocketSized/docs/animation-product-feel-notes.md)
