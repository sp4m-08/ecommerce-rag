---
name: streetwear-brand-website-template
description: A finished design to build from: one-page website for a streetwear or print-on-fabric label that sells limited drops and credits its artists. One HTML file with CSS scroll animations and no libraries, plus a GSAP build of the same page. Use when the user wants a streetwear brand website or landing page and a designed starting point rather than a page from scratch.
---

# Streetwear brand website template

This folder is a finished one-page website, ready to become a real site:

- `index.html`: the page in HTML and CSS, scroll animations with no JavaScript libraries.
- `index.gsap.html`: the same page built with GSAP, ScrollTrigger and Lenis (scroll motion in Firefox too). Use one of the two, not both.
- `AGENTS.md`: what to keep (ids, classes and attributes the motion reads), every placeholder, the button targets and the facts to ask the owner for.
- `DESIGN.md`: colours, fonts, spacing and motion of this design.
- `CREDITS.md` and `LICENSE`: photo credits and the MIT license.

Sections: process: sketch to stitch, the crew wall, made heavy: one hoodie up close, the brighter fund, drop calendar, questions, studio and contact.

## Steps

1. Copy `index.html` (or `index.gsap.html`) into the project, with `CREDITS.md` and `LICENSE`.
2. Read `AGENTS.md` before the first edit and keep everything it lists under Keep.
3. Ask the owner for the facts listed in `AGENTS.md`; never invent prices, reviews, addresses or contacts. Replace every `data-8b-placeholder` and remove the attribute.
4. Keep the design system in `DESIGN.md`: change words and photos, not the colours, fonts or motion.
5. Connect the form (Formspree or Netlify Forms) or remove it, as `AGENTS.md` describes.
6. Check the page at 1440 and 390 px wide, and with reduced motion.

## Prompt for the coding agent

Read AGENTS.md, then edit index.html. Make this the site for <my clothing or merch label: what I make, how prints are chosen, my artists, release days, next drops, shipping and returns, studio and contacts>. Replace the brand name, drops, crew captions, hoodie details and contacts. Motion is CSS scroll-driven animation plus the inline kit: keep the gate script, the data-8b attributes, four steps and four hoodie details with their pins, and set the contact heading's len. Add no library. Never invent dates, artists or contacts; ask me.

## Design prompt for other tools

Build a one-page site for a streetwear label that sells limited drops and credits its artists. Sections in order: a first screen with the headline and two buttons beside a four-step process strip, the crew wall of credited artists, a hoodie close-up with four numbered details, a fund section, a drop calendar of five dated rows, five questions, and a studio and contact section. Type: Playpen Sans heavy uppercase for headings and the wordmark, Host Grotesk for body text and buttons, and Playwrite US Modern for one handwritten line. Colours: paper #e6e6e2 for the page with a faint 64 px grid, ink #121212 for text and outlines, cobalt #2b48e0, yellow #f8cc2e for hover and the next drop, orange #f25c1f for marker underlines and pins. One motion idea: the stage holds while the strip slides sideways through the four steps and a dashed marker line draws. Build it with CSS scroll-driven animations and a little inline script, no animation library; without support or with reduced motion, show the finished static layout. Avoid purple gradients, three icon cards and glossy product cards; use tilted sticker photos, taped strips and doodle underlines. Copy: short and concrete, in the label's own voice; ask for drop dates, artist names, shipping and returns, address and contacts, never invent them, and leave marked placeholders. One primary action, see the drops, on the first screen and in the nav and footer. Check it at 390 px with tap targets of at least 48 px; finish with no console errors, visible keyboard focus and a list of every placeholder.

Made by 8B (https://8b.com/). Template page: https://8b.com/templates/scrawl/ Source: https://github.com/8bsite/streetwear-brand-website-template
