# Guía para la revisión de Twitch

Texto para pegar en la consola de Twitch (campos de guía para revisores y registro de cambios).
Está en inglés porque es el idioma del equipo de revisión.

---

## Reviewer guide

**What it is**
P100 Showcase is a Panel extension that displays an animated, auto-rotating showcase of the broadcaster's Dead by Daylight characters that have reached Prestige 100. Each slide shows one character portrait inside a decorative animated frame, with the character name at the top and a Prestige 100 badge at the bottom.

This is a non-commercial fan project. It is not affiliated with or endorsed by Behaviour Interactive.

**Viewer panel (viewer.html)**
- Shows one character per slide and rotates automatically (default: 4 seconds per slide, fade transition, infinite loop).
- No viewer interaction is required; there are no buttons, links, or forms.
- Respects `prefers-reduced-motion` (animations and transitions are disabled).
- Pauses rotation while the page is hidden, to save resources.

**Broadcaster configuration (config.html)**
The broadcaster can set:
- Which characters are shown and in what order (search, category filter, select all / clear, up/down arrows).
- The framing of each portrait (zoom, horizontal and vertical position), with a live preview of the panel.
- Seconds per slide (2–60).
- Transition type: fade, slide, or zoom.
- Transition duration (0–3000 ms).
- Order mode: combined (alternates survivors and killers) or separated (survivors first, then killers).
- Categories shown: survivors, killers, or both.
- Automatic rotation on/off.

Settings are saved per channel with the Twitch Configuration Service (broadcaster segment, version "1", under 5 KB). The viewer panel updates automatically when the configuration changes, without reloading. No configuration is required for the panel to work; it uses the default selection bundled in the package.

**How to test**
1. Install the extension and activate it in a Panel slot.
2. Open the channel's About section: the panel shows the first character and rotates every 4 seconds.
3. Open the extension's configuration, set the transition to "Slide" and the duration to 2 seconds, then click "Guardar" (Save).
4. Reload the channel: the panel now rotates every 2 seconds with a slide transition.
5. In the configuration, uncheck one category (e.g. "Asesinos") and save: only the other category is shown.
6. In the character list, click "Quitar selección", check two characters, move one up with the arrow, and save: the panel shows only those two, in that order.
7. Click a character name: its preview appears under "Ajuste del retrato". Move the "Zoom" slider and save: the panel shows that portrait with the new zoom.

**Technical notes**
- All assets (HTML, CSS, JS, JSON data and images) are bundled in the uploaded zip. No external hosts are used except the official Twitch Extension Helper.
- No Extension Backend Service (EBS). No network requests other than loading the bundled JSON files and the Twitch Extension Helper.
- No identity link, no Bits, no chat, no ads, no analytics, no cookies. No viewer data is collected or stored.
- Capabilities: Extension Configuration Service; broadcaster writable channel segment version "1"; no required configurations.
- The interface text is in Spanish (the broadcaster's language).

---

## Changelog

**Initial version**
- First release of the P100 Showcase panel.
- Auto-rotating character showcase with fade, slide and zoom transitions.
- Broadcaster configuration for slide duration, transition, order mode and categories.
- Per-channel character selection and ordering from the configuration view.
- Per-channel portrait framing (zoom and position) with live preview.
- Reduced-motion support and pause while hidden.
