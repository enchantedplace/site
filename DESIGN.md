---
name: enchanted.place
description: Designing experiences of belonging. Moss-black ink, warm paper and one amber light.
colors:
  night: "#151914"
  ink: "#1C211B"
  paper: "#F3EEE4"
  paper-soft: "#FBF8F2"
  sand: "#EAE3D6"
  line: "#DDD5C6"
  amber: "#E2A75E"
  amber-deep: "#8A5A1C"
  text-2: "#3E423A"
  text-3: "#565A50"
  on-dark-2: "#E2DCCF"
  on-dark-3: "#BDB6A6"
  footer-text: "#8E887B"
typography:
  wordmark:
    fontFamily: "IM Fell English, Georgia, serif"
    fontSize: "28px"
    fontWeight: 400
  display:
    fontFamily: "IM Fell English, Georgia, serif"
    fontSize: "clamp(46px, 6.4vw, 88px)"
    fontWeight: 400
    lineHeight: 1.04
  headline:
    fontFamily: "IM Fell English, Georgia, serif"
    fontSize: "44px"
    fontWeight: 400
    lineHeight: 1.12
  handwritten:
    fontFamily: "Give You Glory, cursive"
    fontWeight: 400
  body:
    fontFamily: "Zen Kaku Gothic New, Hiragino Sans, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "Zen Kaku Gothic New, Hiragino Sans, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    letterSpacing: "0.2em"
rounded:
  pill: "999px"
  card: "6px"
  letter: "4px"
spacing:
  gutter: "48px"
  gutter-small: "24px"
  container: "1200px"
components:
  button-amber:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "15px 32px"
  button-dark:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    padding: "15px 32px"
  card:
    backgroundColor: "#FFFFFF"
    rounded: "{rounded.card}"
  site-header:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  site-footer:
    backgroundColor: "{colors.night}"
    textColor: "{colors.footer-text}"
---

# Design System: enchanted.place

<!-- Seeded by Claude on Dec 21, 2026 from assets/css/base.css and Cyndi's Dec 2026 design decisions. -->

## Overview

**Creative North Star: "Light through the forest"** (confirmed by Cyndi, Dec 21)

The site should feel like stepping into a forest at dusk: a deep moss-black ground, warm paper, and a single amber light that moves with you. Colors carry the philosophy rather than decorate it. The moss-black is likened to calligraphy ink and to mindfulness; the amber is light coming through the trees.

Pages are interactive and ephemeral, with very little text. On Home, a leaf draws the opening line, the glow follows the pointer, lines rise one by one on scroll, and the page ends in a mirror lake where the light dissolves into the water. Inner pages reveal blocks and circles on scroll.

Rejected: forest green (a cliché for nature brands). The design took en.so only as a loose reference, never as a template.

**Key Characteristics:**
- Moss-black ink, warm paper, one amber accent.
- Three typefaces, each with one job.
- Soft curves, organic soft-circle buttons, embraced imperfection.
- Slow, calm motion (0.5s to 1.4s), always reduced when the visitor asks.

## Colors

Three main colors: moss-black ink, warm paper, and amber light. Everything else is a tint of those.

### Primary
- **Moss-black Ink** (#1C211B): dark sections, the header, body text on light grounds, dark buttons.
- **Night** (#151914): the deepest ground, Home and the footer.

### Secondary
- **Amber Light** (#E2A75E): the only accent. The dot in the wordmark, primary buttons, hover glows, links on dark.
- **Deep Amber** (#8A5A1C): amber for text on light grounds (eyebrows, hovered links), where light amber would fail contrast.

### Neutral
- **Paper** (#F3EEE4): the light ground of inner pages, with a soft grain laid over it.
- **Soft Paper** (#FBF8F2): letter cards.
- **Sand** (#EAE3D6): alternate light sections.
- **Line** (#DDD5C6): card borders.
- Text steps on light: #3E423A, #565A50. Text steps on dark: #E2DCCF, #BDB6A6. Footer text: #8E887B.

### Named Rules
**The One Light Rule.** Amber is the only accent color. No second accent, no greens, no gradients beyond amber light fading into the ground.

## Typography

**Display and wordmark:** IM Fell English (Georgia fallback), an old printed serif that feels like a field journal. Used for the wordmark, headings and supporting or printed text.
**Body and buttons:** Zen Kaku Gothic New (Hiragino Sans, system-ui fallback), quiet and open.
**Handwritten moments:** Give You Glory, only for a few personal lines such as "return to the forest.", the pillar column and "come as you are."

### Hierarchy
- **Display** (400, clamp(46px, 6.4vw, 88px), 1.04): page titles, set with `text-wrap: balance`.
- **Headline** (400, 44px, 1.12): section titles (`.h2`).
- **Body** (400, 16px, 1.65): running text.
- **Label** (400, 12px, 0.2em tracking, uppercase): eyebrows, in Deep Amber or muted text.
- **Navigation** (13px, 0.14em tracking, uppercase).

### Named Rules
**The Handwriting Is Rare Rule.** Give You Glory appears only in handwritten moments. Handwriting used everywhere stops feeling personal.

## Layout

A centered container (1200px max) with 48px side gutters, 24px below 600px. Two-column splits stack below about 900px (`minmax(min(420px, 100%), 1fr)`). Generous space and short blocks of text; one idea per section.

## Elevation & Depth

Mostly flat with tonal layering (night, ink, paper, sand) and a paper grain overlay. Depth comes from light, not shadow.

**Shadow Vocabulary:**
- Strong glow (`0 0 0 1px rgba(226,167,94,.55), 0 0 24px 4px rgba(226,167,94,.45), 0 0 72px 16px rgba(226,167,94,.2)`): buttons on hover and focus.
- Soft glow (`0 0 0 1px rgba(226,167,94,.35), 0 0 24px 2px rgba(226,167,94,.18)`): cards on hover or open.
- Letter shadow (`0 1px 0 #E7DFD0, 0 24px 48px -28px rgba(28,33,27,0.35)`): the letter card only.

## Shapes

Soft curves and circles. Buttons are full pills (999px); cards have gently rounded corners (6px); the letter card 4px. Ambient light is drawn as soft radial circles.

## Components

- **Buttons:** soft pills that glow amber on hover and focus, lifting 1px. Amber on dark grounds, ink on light grounds.
- **Cards:** white with a hairline Line border; the border warms to amber with a soft glow on hover.
- **Questions (FAQ):** `details` disclosures with an amber plus that turns into a cross when open; at least 44px tall.
- **Header:** ink band with the wordmark (amber dot) and uppercase links; the current page is amber.
- **Footer:** night band with the land acknowledgement and hi@enchanted.place in amber.

## Do's and Don'ts

### Do:
- **Do** keep the pillars in the order Practices, Journeys, Objects.
- **Do** use Deep Amber (#8A5A1C) for amber text on light grounds.
- **Do** keep motion slow (0.5s to 1.4s) and turn it off under `prefers-reduced-motion`.
- **Do** keep every interactive element's focus state visible (amber outline or glow).
- **Do** put the land acknowledgement and hi@enchanted.place in every footer.

### Don't:
- **Don't** use forest green or any second accent color.
- **Don't** use Give You Glory for body text, buttons or navigation.
- **Don't** add dense blocks of text; the site says little.
- **Don't** put a dot (·) between date, time, place and price. Give each its own line, so the eye finds the one it needs.
- **Don't** use hard drop shadows; depth comes from amber light.
