# PocketSized pre-animation editor checklist

This is the working task list for editor features we want to complete before we move on to the animation tab in earnest.

## Guiding rule

- Keep the editor predictable, direct, and fast.
- Finish core editing ergonomics before deep animation work.
- Treat animation as a layer on top of a solid editor, not a substitute for one.

## Phase 1: editing foundation

- [x] `Undo / Redo`
- [x] Keyboard shortcuts for `Undo / Redo`
- [x] Hook toolbar `Undo / Redo` buttons to the same history system
- [x] `Copy / Paste`
- [x] Keyboard shortcuts for `Copy / Paste`
- [x] Paste offsets the duplicate slightly and selects the new object
- [x] `Delete selected layer`
- [x] Keyboard shortcut support for delete
- [x] Arrow-key `Nudge`
- [x] `Shift + Arrow` for larger nudge distance
- [x] Keyboard shortcut for `Duplicate`

## Phase 2: selection model

- [x] Multi-select with `Shift + Click`
- [x] Move selected items together
- [x] Duplicate selected sets together
- [x] Delete selected sets together
- [x] Group
- [x] Ungroup

## Phase 3: arrange and layout

- [x] Bring forward
- [x] Send backward
- [x] Bring to front
- [x] Send to back
- [x] Align left
- [x] Align horizontal center
- [x] Align right
- [x] Align top
- [x] Align vertical center
- [x] Align bottom
- [x] Distribute horizontally
- [x] Distribute vertically
- [x] Snap to canvas center
- [x] Snap to canvas edges
- [x] Snap to object edges
- [x] Smart guide lines while dragging

## Phase 4: text polish

- [x] Line height
- [x] Letter spacing
- [ ] Vertical alignment inside text box
- [ ] Optional text padding when background is enabled

## Phase 5: image tools

- [x] `Fit / Fill / Stretch`
- [x] Crop
- [x] Replace image
- [ ] Image corner radius
- [ ] Image border controls if still needed after testing

## Phase 6: layer ergonomics

- [ ] Context menu or quick actions pass
- [ ] Better keyboard focus behavior across canvas and inspector
- [ ] Selection persistence sanity pass after duplicate/paste/delete
- [x] Explicit layer-order actions in inspector if drag alone is not enough

## Phase 7: export sanity

- [x] Confirm export clips strictly to canvas
- [x] Confirm overflow outside canvas stays editable but does not render in output
- [x] Confirm effects do not leak outside exported canvas
- [x] Confirm embedded images behave correctly in export

## Phase 8: animation readiness

- [ ] Confirm object model is stable enough for animation
- [ ] Confirm off-canvas positioning works cleanly for motion starts/ends
- [ ] Confirm selection, grouping, and layer order are reliable enough for sequencing

## Recommended implementation order

1. `Undo / Redo`
2. `Copy / Paste / Delete / Nudge / Duplicate shortcuts`
3. `Multi-select`
4. `Arrange / Align / Distribute / Snap / Smart guides`
5. `Image fit / fill / crop / replace`
6. `Text polish`
7. `Export sanity pass`
8. `Animation tab`

## Nice-to-watch risks

- History system complexity once multi-select and grouping exist
- Export fidelity for effects and overflow masking
- Interaction conflicts between snapping, dragging, and future animation handles
