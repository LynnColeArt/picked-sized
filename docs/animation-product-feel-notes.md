# PocketSized animation product feel notes

Updated: 2026-04-22

## Purpose

This document captures the small but important product-feel ideas that should shape PocketSized animation as it matures.

These are not core engine rules. They are the design accents that make the system feel like PocketSized instead of a generic animation feature bolted onto a slide editor.

## Core principle

PocketSized animation should feel like:

- editing a transition
- sculpting a flow
- telling a story beat by beat

Not like:

- micromanaging a timeline
- tuning a graph editor
- managing duplicate slides that drift apart

## Product feel wins to protect

### Before / after readability

The twin-canvas layout is working because it reads instantly:

- left = `Start`
- right = `Finish`

This should stay obvious and low-friction.

Any future polish should reinforce that immediate readability, not complicate it.

### Timeline stays secondary

PocketSized should keep the timeline present, but demoted.

The bottom strip should provide:

- sequence awareness
- slide order
- duration awareness

But it should not become the primary mental model for animation authoring.

The main animation experience should remain:

- local
- visual
- beat-based

### Story language matters

`Beat` is a good word.

It keeps the system grounded in pacing and storytelling rather than technical motion-editor jargon.

Whenever possible, Pocket should prefer language that supports:

- rhythm
- pacing
- flow

over language that suggests:

- tracks
- keyframe diamonds
- timeline surgery

## Structural product advantage to preserve

PocketSized has a real advantage if it keeps **content separate from motion**.

That means:

- text content changes once and updates across every beat
- image replacement changes once and updates across every beat
- layer identity remains stable
- motion lives in state overrides, not duplicate slides

This is not just a convenience feature. It is a product-level advantage over slide-duplication workflows.

## Motion personality

PocketSized should eventually support friendlier motion labels on top of normal easing curves.

Examples:

- `Snap`
- `Drift`
- `Glide`
- `Float`
- `Overshoot`

These can still map to technical curves internally, but the user-facing labels should feel expressive and creative rather than engineering-first.

This is a future polish direction, not a launch requirement.

## Ghost motion hints

A strong future enhancement is a subtle ghost hint while editing a beat.

Examples:

- when adjusting `Start`, show a faint suggestion of where the object ends
- when adjusting `Finish`, show a faint suggestion of where the object began
- while dragging, imply the path between the two states without forcing full playback

This should feel like:

- a whisper of motion
- not a noisy overlay
- not a full-time path editor

The goal is to make the system feel like it understands intent.

## Chain continuity cues

PocketSized should eventually make beat-to-beat continuity more visible.

Helpful future cues:

- subtle connectors between beats
- clearer `Finish -> Start` inheritance signals
- light visual rhythm between stacked beat rows

These should help the user feel the flow of the animation sequence without turning the workspace into a graph view.

## Magic-layer backlog

These ideas should live in a deliberate polish backlog:

- ghost motion hints
- motion personality labels
- beat continuity connectors
- subtle path previews
- gentle animation-aware badges and breadcrumbs

They are not necessary to prove the system.

They are necessary to make it feel unmistakably like PocketSized later.

## Summary

PocketSized animation is strongest when it feels:

- visual
- local
- story-aware
- structurally coherent

The engine can remain sophisticated under the hood, but the product should continue to feel like:

- transition thinking
- shared content
- motion as state difference

That is the identity worth protecting.
