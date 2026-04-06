# A Bunch of Skills

This project contains custom Claude Code skills organized under `.claude/skills/`.

## Structure

```
.claude/
  skills/       # Skill markdown files go here
```

## Adding a Skill

Create a `.md` file in `.claude/skills/` following this template:

```markdown
---
description: Short description of what the skill does and when to use it
user_invocable: true
---

# Skill Name

Instructions for the skill go here.
```

### Frontmatter Fields

- `description` (required): Tells Claude when to activate this skill. Be specific about trigger conditions.
- `user_invocable` (optional): Set to `true` if the user can invoke it with `/<skill-name>`.

## Active Skills

### infographic-builder
- **Trigger:** `/infographic-builder` or "create an infographic about...", "make a visual explainer for...", "design an infographic on..."
- **Description:** Generates branded educational infographic PNGs using KIE AI's nano banana pro model, following AIS brand guidelines with logo overlay.
- **Dependencies:** KIE AI API (`KIE_API_KEY` in `.env`), Python + Pillow
- **Output:** `projects/infographic-builder/<topic-slug>.png`
- **Scripts:** `scripts/infographic-builder/overlay_logo.py`

### skill-builder
- **Trigger:** `/skill-builder` or "create a new skill", "build a skill", "audit a skill", "optimize a skill"
- **Description:** Guides creation and optimization of Claude Code skills using official best practices.
- **Output:** `.claude/skills/<skill-name>/SKILL.md`

### visualizations
- **Trigger:** `/visualizations` or "make a visual", "draw a visual", "create a diagram", "hand-drawn visual"
- **Description:** Generates hand-drawn Excalidraw-style PNG visuals using KIE AI's Nano Banana 2 model. Always uses dark mode (#121212 background).
- **Dependencies:** KIE AI API (`KIE_AI_API_KEY` in `.env`), Node.js
- **Output:** `projects/visualizations/[YYYY-MM-DD]-[slug].png`
- **Scripts:** `scripts/visualizations/generate-visual.js`
