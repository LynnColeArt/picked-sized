# PocketSized Design Principles (v1)

A practical UI language guide for building the app with familiar controls, enterprise polish, and creative energy.

## 1) Structure and hierarchy

1. Keep the workspace discoverable by default.
2. Use a fixed three-zone canvas:
   - Left rail: project tree + page list.
   - Center: canvas editor.
   - Right rail: properties, layers, and context tools.
3. Preserve context when users switch pages or modes.
4. Never hide core navigation behind deep menus.

## 2) Familiar control model

1. Use patterns people already know from Notion/Pitch/Figma style tools:
   - command-like interactions,
   - right panel for details,
   - clear toolbar affordances.
2. Pair icon-only controls with labels in novice-facing contexts.
3. Make selection, focus, and active state obvious but not loud.

## 3) Visual precision

1. Build on a disciplined spacing scale (4/8/12/16/24).
2. Use restrained colors:
   - neutral base,
   - one accent tone for actions,
   - state colors only for feedback.
3. Use typography that signals hierarchy immediately.
4. Keep borders, corners, and padding consistent across all panels.

## 4) Motion and feedback

1. Add motion where it reduces uncertainty:
   - panel open/close,
   - selection,
   - mode changes.
2. Keep animations short and non-flashy.
3. Immediate visual feedback for
   - autosave,
   - uploads,
   - export state.

## 5) Workflows first

1. Make first-run feel fast: blank canvas, templates, and import paths should be one click away.
2. Let users do the 80% flow with minimal clicks:
   - pick template,
   - edit,
   - preview,
   - export.
3. Support depth without clutter:
   - novice view and advanced controls can co-exist.

## 6) Content and assets

1. Treat `.pocket` as a compact package:
   - JSON document body,
   - embedded/localized assets,
   - metadata for history/versioning.
2. Make asset browsing and quick insertion obvious.
3. Ensure typography, images, and media assets stay editable after placement.

## 7) Export confidence

1. Every major publish path should feel deterministic:
   - PNG,
   - PDF,
   - MP4.
2. Show clear status before, during, after export.
3. Preserve the same visual output across preview and final export.

## 8) Desktop-first baseline (Linux/Mac first)

1. Keep interactions comfortable for mouse, trackpad, keyboard, and shortcut users.
2. Match native app expectations for window behavior and file handling.
3. Design for performance and clarity at different monitor sizes.

## 9) Collaboration note

1. Notes should feel integral, not an afterthought.
2. Keep user mentions/comments contextual and non-blocking.
3. Preserve author/date/cursor context for clarity in shared work.

## 10) Tone of the product

1. Crisp and intentional, not loud.
2. Premium but welcoming.
3. Polished defaults over novelty.
4. Every control should have a clear reason to exist.
