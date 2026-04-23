# PocketSized animation workspace implementation

## Purpose

This document translates the animation beats concept into a concrete workspace implementation plan.

The main goal is to keep animation:

- visual
- spatial
- understandable in a small workspace

without collapsing into a graph-editor UI or an overstuffed inspector.

## Primary decision

Animation is not an inspector feature.

Animation is a **workspace mode**.

When the user switches into animation:

- the normal central editing workspace swaps into an **animation workspace**
- the inspector becomes support UI only
- beat editing happens in the main window

## Core layout

The animation workspace is a vertically stacked list of **beat rows**.

Each beat row contains:

- `Start`
- `Finish`

Each of those is shown as a half-width canvas.

### General structure

```text
Animation workspace

Beat 1
[ Start canvas ] [ Finish canvas ]

Beat 2
[ Start canvas ] [ Finish canvas ]

Beat 3
[ Start canvas ] [ Finish canvas ]
```

## Space constraint rule

The available space is small enough that we should **not** treat every beat row as fully interactive at once.

### Mandatory rule

Only **one beat row is fully active at a time**.

That means:

- active beat row:
  - full interaction
  - visible handles
  - full selection behavior
  - editable on both sides
- inactive beat rows:
  - visible
  - legible
  - selectable
  - preview-first

This is the key guardrail that keeps the animation workspace usable.

## Active beat row anatomy

The active beat row should contain:

- left header: `Start`
- right header: `Finish`
- two half-size canvases
- shared layer selection across both sides
- beat metadata controls near the row:
  - `Duration`
  - `Easing`
  - `Duplicate beat`
  - `Delete beat`
  - `Add beat after`

### Important detail

The active beat row should feel like a focused editing surface, not like two full copies of the normal editor.

So:

- no duplicate inspector chrome
- no duplicate project tree
- no duplicate export UI

Only the canvases and their beat-specific controls should expand.

## Inactive beat row anatomy

Inactive rows should show:

- the same `Start / Finish` structure
- reduced visual weight
- no active transform handles
- no editing chrome
- enough detail to understand the motion flow

They should behave like:

- previews
- selectors
- reorder targets later if needed

Not like fully live editors.

## Selection behavior

Selection must be shared across the two canvases in the active beat.

If a user selects a layer on `Start`:

- the same object is selected on `Finish`

If a user selects a layer on `Finish`:

- the same object is selected on `Start`

This reinforces that the user is editing:

- one object
- in two motion states

Not two different objects.

## Shared edits vs state edits

This is the most important behavioral rule in the entire animation system.

### Shared edits

Edits that should immediately affect both `Start` and `Finish`:

- text content
- image source
- layer creation
- layer deletion
- font choice
- font size
- shape type
- styling
- layer order
- grouping

### State-specific edits

Edits that are allowed to differ per side:

- position
- width
- height
- rotation
- opacity

This keeps the model simple and prevents the two sides from drifting into separate documents.

## Beat chain rule

The motion system should behave as a chain of local transitions.

Example:

- Beat 1: `A -> B`
- Beat 2: `B -> C`
- Beat 3: `C -> D`

### Default inheritance rule

The `Finish` state of beat `N` becomes the `Start` state of beat `N + 1` by default.

This means users normally build motion forward instead of rebuilding every beat from scratch.

## Inspector behavior in animation mode

The inspector still matters, but its job changes.

### Inspector should contain

- active beat summary
- duration
- easing
- selected object animation state summary later

### Inspector should not contain

- a miniature duplicate start/finish editor
- full animation authoring UI
- a cramped alternative to the workspace

The workspace is the editor.
The inspector is support metadata.

## Bottom strip behavior

The current bottom strip timeline should remain project-oriented.

It should not immediately become a full beat editor.

For the first implementation slice:

- keep slide sequencing in the bottom strip
- keep playback controls there
- treat beat editing as belonging to the animation workspace

This avoids turning the bottom strip into an overfull control surface too early.

## Performance guardrails

Because multiple canvases may be visible at once, we should be disciplined.

### First-pass rendering rules

- only the active beat row is fully interactive
- inactive rows may render lighter previews
- avoid duplicating expensive editing chrome
- avoid unnecessary live overlays on inactive rows

This is as much a product decision as a technical one.

## First implementation slice

The first coded animation workspace should do the minimum useful thing:

1. Add an animation workspace mode
2. Render one active beat row with `Start` and `Finish`
3. Show additional beat rows as compact previews if more than one beat exists
4. Share layer selection across both sides
5. Allow pose editing on each side for:
   - position
   - size
   - rotation
   - opacity
6. Show per-beat `Duration` and `Easing`

### Explicitly defer for the first slice

- graph editor
- arbitrary keyframe diamonds
- audio track
- caption track
- transcription UI
- advanced interpolation controls
- fully editable inactive beat rows

## Failure mode to avoid

The main danger is making the animation workspace feel like:

- too many tiny canvases
- too much duplicated UI
- too many simultaneously active surfaces

If that happens, the model will become visually clever but practically exhausting.

The solution is not “remove the beat idea.”

The solution is:

- one active beat at a time
- clear hierarchy
- preview-first stacked rows

## Summary

Pocket animation should feel like:

- editing one transition at a time
- while still understanding the larger flow

The workspace mode should enforce that philosophy through layout, not just through documentation.
