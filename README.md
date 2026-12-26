# hosamdyab.github.io

My portfolio: cybersecurity and AI projects, timeline, certificates and contact.

**Live:** [hosamdyab.github.io](https://hosamdyab.github.io)

![Portfolio](assets/images/og.jpg)

## How it is built

Plain HTML, CSS and JavaScript. No framework, no build step, no tracking.

```text
index.html          all content
css/site.css        design, dark, light and matrix theme
js/story.js         opening and the scroll story from Vienna to Cairo and back
js/command.js       search and commands (Ctrl K or /), terminal
js/background.js    moving network behind the page
js/site.js          menu, project filter, picture viewer, theme
assets/images/      photos, project screenshots, certificates
assets/files/       CV in English and German
```

- A strict Content-Security-Policy: no inline scripts or styles, and only fonts and video thumbnails come from other hosts
- Works without JavaScript, with a keyboard and with reduced motion
- Project screenshots show real program output

The map uses [Natural Earth](https://www.naturalearthdata.com) data (public domain).

## Run it locally

```bash
python -m http.server 8080
```

© 2026 Hosam Dyab. Photos and text are not licensed for reuse.
