# Decision Log

## 2026-02-26 — Created `infographic-builder` skill

**What:** New skill that generates educational infographic PNGs using KIE AI's nano banana pro model with AIS brand guidelines.

**Why:** Automates the process of creating branded educational infographics. Ensures every infographic follows AIS brand colors (blue/teal palette), uses Montserrat font, and includes the AIS logo in the top-left corner.

**Key decisions:**
- Uses a Python script (`overlay_logo.py`) to composite the AIS logo rather than relying on the AI model to draw it, for reliable exact placement.
- Default aspect ratio is 3:4 (portrait) — ideal for infographic format.
- Default resolution is 2K — balances quality and cost ($0.09/image).
- Fire-and-forget workflow — no cost confirmation before generating.
- Prompts explicitly instruct "minimal text, visually pleasing" to avoid wordy infographics.

**Files created:**
- `.claude/skills/infographic-builder/SKILL.md`
- `.claude/skills/infographic-builder/reference.md`
- `scripts/infographic-builder/overlay_logo.py`

## 2026-02-26 — Created `skill-builder` skill

**What:** Meta-skill that guides the creation and optimization of other Claude Code skills.

**Files created:**
- `.claude/skills/skill-builder/SKILL.md`
- `.claude/skills/skill-builder/reference.md`
