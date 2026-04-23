# PocketSized UI Mockup Pass 01

## Goal of this pass
Define the first practical screen-level layout and defaults so we can start building a semi-functional prototype that feels coherent from launch to first export.

## Screen 01: Welcome / Workspace Home

### Layout
- `Top command rail` at the root with:
  - App title
  - `New Pocket`, `Open`, `Import`, `Settings`
  - Search/command palette icon
- `Main panel` with two-column split:
  - Left: recent projects + notes
  - Right: quick actions + templates
- `Floating primary CTA` on right side: `Start from template`

### Content
- **Left column**
  - Heading: `Recent Work`
  - Cards for last 6 projects:
    - title
    - modified date
    - thumbnail
    - collaborator count
  - `+ New Project`
- **Right column**
  - Heading: `Start fast`
  - 3 template columns:
    - Marketing deck
    - Product demo
    - Training deck
  - Divider: `Import your files`
    - Drag target area for .pocket / images / PDFs / videos

### States
- Empty state: large illustration panel + CTA trio:
  - `Start blank`
  - `Start from template`
  - `Import files`
- Loading/error states visible in top-right toast lane
- Empty project card state with muted tone + “Start here” label

### Interaction model
- Click recent card → opens project in editor directly
- `Start from template` launches `Template chooser`
- Drag & drop area accepts local media and `.pocket`

---

## Screen 02: Editor Shell (post-open)

### Global frame
- **Top rail**
  - Left: `Project title` + save state (`Saved` / `Unsaved`
  - Mid: Undo, Redo, Search, Share, Export menu
  - Right: `Preview` toggle + profile/presence
- **Body layout**: left rail / canvas / right rail
- **Bottom strip**: collapsed by default for timeline; expand button visible

### Left rail defaults
- Width: `300px` expanded, `64px` collapsed
- Sections:
  - Workspace selector
  - Project tree
  - Section grouping
  - Pages list
  - Templates
  - Local assets mini panel
- Inline controls:
  - `+` add page
  - sort, filter, collapse

### Canvas default state
- Initial viewport set to first page scene size (16:9 and 4:3 presets)
- Centered with subtle checker/raster fill
- Scene title at top edge:
  - editable inline
- Primary placeholder actions:
  - `Click to add text`
  - `Click to add image`
  - `Add media from assets`

### Right rail defaults
- Default tab: `Layers`
- Width: `360px`
- Tabs: Layers, Properties, Styles, Notes
- Layer row style:
  - icon + name + mini visibility/lock states

### States
- Selection state:
  - active item with distinct outline + property context on right rail
- Multi-select state:
  - group move/align controls
- Insert state:
  - object ghost + snap lines

---

## Screen 03: Command Entry Patterns

### Template chooser sheet
- Modal/side sheet:
  - Search
  - category chips
  - template cards with resolution markers
  - `use` / `preview` buttons

### Context menu patterns (right-click)
- On canvas object:
  - Duplicate, Delete, Group, Ungroup, Bring Front, Send Back, Lock, Hide
- On page in tree:
  - Rename, Duplicate, Move, Duplicate Section, Delete, Notes

### Export modal
- Choose output:
  - PNG | PDF | MP4
- Settings per format:
  - PNG: scale, background, naming
  - PDF: quality, bleed, include notes
  - MP4: fps, bitrate, transition style, background audio
- Progress bar + cancel action

---

## Wireframe map (screen-to-screen)

```text
Home
  ├─ Template chooser
after open
  ├─ Project tree selection
  ├─ Canvas scene
  ├─ Right rail edits
  ├─ Timeline/preview strip
  ├─ Export modal
  └─ Return to saved state/return home
```

---

## Consistency rules (must keep across screens)

1. Text labels should never disappear on hover-only; provide explicit visibility.
2. Controls remain in the same relative zone on every screen.
3. Save status must always be visible at top-left of shell.
4. Export affordance exists in top rail and after long edits in a quick floating button.
5. Keyboard shortcuts shown in tooltips where possible.

## Open questions for Pass 01 review

1. Do we want `project tree` and `assets` visible at the same time by default, or one-tab within left rail?
2. Does the export strip live on bottom or in modal-only flow?
3. What is the preferred default canvas aspect ratio for new projects (16:9, 4:3, or custom)?
