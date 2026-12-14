// Brand data for the HTML concepts and the OS preview. Kept by hand since dev4: "leviathan" is the RIVEN logo
// (copied from assets/branding/riven-mark*.svg, made by riven-concepts/brand/tools/leviathan/); the other marks
// are the old round-1 candidates. brand/tools/build-brand.mjs no longer writes this file (it writes brand/legacy-fault/).
window.RivenBrand = {
 "palette": {
  "obsidian": "#09090F",
  "graphite": "#171722",
  "violet": "#713BDE",
  "lavender": "#A879FF",
  "silver": "#E8E5F0"
 },
 "marks": {
  "leviathan": {
   "name": "Leviathan",
   "tag": "RIVEN logo (since dev4)",
   "idea": "A horned sea serpent coiled into an S, in Royal Violet. Source: assets/branding/riven-mark.svg (small: riven-mark-small.svg).",
   "svg": "<path d=\"M67.48 24.6C69.28 23.52 69.61 17.87 69.48 11.07C70.22 18.21 72.4 25.8 73.91 28.31L79.95 29.25L77.67 34.16C79.65 38.32 81.74 43.73 82.59 49.24L81.05 49.8L79.22 47.5L76.38 48.65L77.69 45.85L74.65 42.3L72.48 42.92L73.33 40.92L68.59 36.07L70.7 44.56L73.21 44.11L71.53 46.99L73.27 52.24C69.3 51.41 64.94 46.48 63.28 41.62L59.66 40.96L62.32 37.08C62 35.57 61.95 33.84 59.86 30.65L59.89 30.62C59.55 30.2 59.23 29.79 58.92 29.41C58.09 28.4 57.34 27.51 56.65 26.77C55.95 26.03 55.31 25.44 54.73 24.97C54.15 24.51 53.63 24.19 53.12 23.92C52.6 23.64 52.1 23.41 51.44 23.2C50.79 22.98 49.98 22.8 48.93 22.68C47.88 22.56 46.5 22.51 45.03 22.57C43.57 22.63 42.18 22.8 40.89 23.06C39.61 23.32 38.42 23.68 37.35 24.11C36.28 24.53 35.33 25.03 34.5 25.58C33.67 26.13 32.98 26.72 32.4 27.34C31.83 27.97 31.37 28.62 31.03 29.3C30.69 29.98 30.45 30.7 30.32 31.48C30.18 32.27 30.17 33.23 30.28 33.98C30.39 34.73 30.59 35.33 30.9 35.92C31.21 36.5 31.64 37.07 32.23 37.64C32.82 38.21 33.57 38.78 34.48 39.34C35.38 39.89 36.43 40.44 37.6 40.96C38.76 41.49 40.03 41.99 41.38 42.48C42.73 42.96 44.14 43.43 45.59 43.89C47.04 44.36 48.54 44.8 50.17 45.35C51.8 45.9 53.41 46.52 54.98 47.22C56.55 47.92 58.07 48.7 59.52 49.57C60.97 50.45 62.35 51.42 63.62 52.51C64.89 53.6 66.06 54.81 67.06 56.16C68.06 57.51 68.89 59 69.5 60.61C70.03 62.03 70.38 63.55 70.52 65.13L73.47 79.33L68.55 75.08C68.39 75.37 68.22 75.66 68.04 75.94C67.14 77.35 66 78.56 64.74 79.56C64.43 79.8 64.12 80.03 63.8 80.25L55.49 90L55.2 83.56C53.85 83.81 52.46 83.96 51.05 84.05C50.04 84.11 49.03 84.14 48 84.14L36.53 88.36L38.4 83.19C37.65 83.04 36.93 82.87 36.22 82.69C34.79 82.32 33.44 81.88 32.16 81.36L21.98 79.88L25.38 77.35C24.27 76.36 23.31 75.22 22.54 73.97C21.84 72.85 21.29 71.65 20.87 70.39C20.56 69.43 20.56 69.14 20.57 68.86C20.57 68.76 20.57 68.67 20.56 68.56C20.52 68.09 20.49 67.63 20.46 67.17C20.43 66.72 20.4 66.27 20.35 65.82C20.31 65.45 20.29 65.07 20.35 64.68L16.55 66.45L20.76 63.22C20.96 62.7 21.19 62.2 21.39 61.68C21.57 61.21 21.73 60.73 21.82 60.22C21.73 60.73 21.74 61.24 21.82 61.72C21.9 62.27 22.06 62.78 22.23 63.25L26.72 65.05L22.7 64.54C22.79 64.86 22.84 65.17 22.89 65.49C22.95 65.87 23.06 66.24 23.2 66.6C23.34 66.96 23.52 67.32 23.71 67.67C23.9 68.03 23.94 68 24.43 68.93C24.92 69.86 25.48 70.69 26.11 71.44C26.74 72.2 27.44 72.88 28.19 73.51C28.95 74.15 29.77 74.75 30.69 75.28C31.62 75.81 32.64 76.27 33.75 76.65C34.86 77.03 36.07 77.33 37.35 77.56C38.64 77.79 40 77.94 41.44 78.01C42.88 78.09 44.44 78.09 45.96 78.02C47.48 77.95 48.96 77.8 50.36 77.58C51.76 77.35 53.07 77.05 54.28 76.68C55.48 76.31 56.57 75.87 57.51 75.37C58.46 74.87 59.27 74.31 59.93 73.72C60.6 73.13 61.13 72.51 61.56 71.81C62 71.12 62.33 70.35 62.54 69.42C62.75 68.49 62.83 67.3 62.74 66.3C62.64 65.29 62.4 64.41 62.03 63.59C61.67 62.77 61.17 62.01 60.54 61.28C59.9 60.55 59.13 59.86 58.23 59.2C57.33 58.54 56.3 57.91 55.17 57.34C54.03 56.76 52.79 56.23 51.48 55.75C50.17 55.27 48.79 54.84 47.37 54.45C45.95 54.07 44.42 53.71 42.87 53.3C41.32 52.9 39.75 52.47 38.19 51.97C36.63 51.48 35.08 50.94 33.56 50.3C32.04 49.67 30.55 48.94 29.14 48.08C28.85 47.9 28.57 47.73 28.29 47.54L26.59 52.15L21.58 40.32C20.85 38.89 20.32 37.31 20.04 35.64C19.86 34.58 19.78 33.49 19.78 32.44L13.41 33.8L22.7 22.5C23.2 21.72 23.76 20.97 24.37 20.27C25.44 19.03 26.66 17.91 28 16.93L23.21 12.53L37.66 12.49C39.83 11.94 42.12 11.59 44.49 11.47C45.06 11.43 45.63 11.42 46.17 11.41L44.84 6L55.83 12.87C57 13.32 58.09 13.89 59.06 14.56C60.28 15.38 61.32 16.34 62.22 17.34C63.12 18.33 63.89 19.36 64.62 20.4C65.35 21.44 66.03 22.49 66.76 23.56C66.99 23.9 67.23 24.25 67.48 24.6ZM75.46 34.15 74.91 36.8 78.52 39.67Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
   "svgSmall": "<path d=\"M61.15 33.8C60.18 32.57 59.29 31.45 58.48 30.47C57.66 29.48 56.92 28.63 56.24 27.93C55.56 27.23 54.94 26.68 54.4 26.28C53.86 25.87 53.39 25.61 52.96 25.39C52.51 25.17 52.09 24.99 51.53 24.8C50.96 24.61 50.24 24.44 49.27 24.33C48.29 24.22 46.98 24.17 45.6 24.23C44.21 24.28 42.9 24.44 41.69 24.68C40.48 24.92 39.37 25.25 38.38 25.64C37.39 26.03 36.51 26.49 35.75 26.98C35 27.47 34.37 28 33.86 28.55C33.35 29.1 32.95 29.66 32.65 30.24C32.35 30.83 32.14 31.44 32.02 32.12C31.9 32.8 31.89 33.65 31.98 34.29C32.06 34.92 32.23 35.41 32.48 35.9C32.73 36.38 33.09 36.87 33.61 37.38C34.13 37.88 34.82 38.4 35.66 38.92C36.5 39.44 37.5 39.96 38.61 40.47C39.72 40.97 40.94 41.46 42.24 41.94C43.55 42.41 44.92 42.88 46.34 43.34C47.75 43.8 49.22 44.24 50.83 44.79C52.45 45.35 54.05 45.97 55.62 46.68C57.18 47.38 58.7 48.17 60.15 49.06C61.6 49.94 62.99 50.93 64.27 52.03C65.55 53.14 66.72 54.37 67.74 55.75C68.75 57.13 69.6 58.65 70.21 60.31C70.66 61.53 70.99 62.81 71.16 64.14L74.03 79.31L68.85 75.74C67.81 77.42 66.45 78.84 64.93 79.97L55.93 90L54.96 83.8C53.82 83.97 52.67 84.08 51.51 84.15C50.75 84.19 49.98 84.21 49.21 84.21L37.12 88.26L38.3 83.06C37.79 82.94 37.29 82.82 36.79 82.69C35.59 82.37 34.44 82 33.34 81.57L22.65 79.78L25.56 76.93C24.63 76.02 23.82 75 23.15 73.9C22.47 72.78 21.93 71.57 21.53 70.3C21.22 69.33 21.24 69.04 21.25 68.75C21.26 68.65 21.26 68.56 21.26 68.45C21.23 67.98 21.22 67.52 21.19 67.06C21.17 66.61 21.15 66.16 21.1 65.71C21.07 65.43 21.05 65.14 21.08 64.84L17.06 66.38L21.72 62.86C21.91 62.45 22.12 62.03 22.31 61.61C22.51 61.16 22.68 60.69 22.77 60.18C22.68 60.69 22.71 61.19 22.81 61.67C22.89 62.11 23.04 62.53 23.2 62.92L28.11 64.86L23.91 64.62C23.98 64.86 24.01 65.09 24.05 65.33C24.11 65.69 24.22 66.05 24.36 66.4C24.51 66.74 24.7 67.08 24.9 67.42C25.11 67.76 25.16 67.72 25.64 68.6C26.13 69.49 26.68 70.27 27.3 70.98C27.91 71.68 28.58 72.32 29.3 72.92C30.03 73.52 30.81 74.1 31.69 74.6C32.58 75.11 33.56 75.54 34.63 75.9C35.7 76.26 36.87 76.54 38.11 76.75C39.35 76.96 40.68 77.09 42.08 77.15C43.47 77.21 44.98 77.2 46.46 77.12C47.94 77.03 49.36 76.88 50.71 76.65C52.06 76.42 53.32 76.12 54.47 75.75C55.61 75.38 56.64 74.94 57.52 74.47C58.41 73.99 59.14 73.47 59.74 72.92C60.34 72.38 60.81 71.82 61.2 71.2C61.58 70.58 61.88 69.9 62.07 69.06C62.25 68.21 62.32 67.11 62.23 66.2C62.14 65.28 61.91 64.49 61.57 63.76C61.23 63.03 60.77 62.35 60.19 61.68C59.6 61.02 58.88 60.38 58.02 59.77C57.17 59.16 56.19 58.58 55.11 58.04C54.02 57.5 52.83 57.01 51.57 56.55C50.3 56.1 48.97 55.7 47.6 55.33C46.22 54.97 44.71 54.62 43.18 54.23C41.66 53.84 40.1 53.42 38.55 52.94C37 52.45 35.45 51.91 33.93 51.28C32.32 50.61 30.74 49.84 29.23 48.9L26.98 53.04L21.36 40.33C20.79 39.05 20.36 37.66 20.11 36.22C19.98 35.4 19.89 34.55 19.86 33.75L13.6 34.3L23.29 22C23.69 21.43 24.11 20.89 24.56 20.36C25.49 19.28 26.52 18.3 27.64 17.41L23.54 12.64L38.91 12.21C41.11 11.7 43.42 11.41 45.81 11.33L45.33 6L57.14 13.06C58.11 13.48 59.01 13.99 59.84 14.55C61.09 15.41 62.16 16.41 63.08 17.43C63.99 18.45 64.76 19.51 65.47 20.55C66.19 21.6 66.85 22.64 67.56 23.69C67.76 24 67.97 24.3 68.18 24.61C69.42 22.73 69.65 17.78 69.54 11.96C70.26 18.97 72.4 26.41 73.88 28.88L79.82 29.8L77.58 34.61C79.52 38.7 81.57 44.01 82.4 49.41L80.89 49.97L79.1 47.71L76.31 48.84L77.59 46.09L74.61 42.61L72.49 43.21L73.31 41.25L68.67 36.49L70.73 44.82L73.2 44.38L71.55 47.21L73.25 52.35C69.36 51.55 65.08 46.71 63.45 41.93L59.91 41.29L62.51 37.48C62.29 36.43 62.2 35.27 61.44 33.57ZM75.4 34.61 74.86 37.2 78.41 40.02Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>"
  },
  "fault": {
   "name": "Fault",
   "tag": "Primary candidate",
   "idea": "An angular R split by one clean diagonal fracture, the lower half slid along the fault. \"Riven\" means split apart: the name is drawn into the mark. The top-right chamfer carries over ORBIT's cut-corner signature.",
   "svg": "<path d=\"M18 12 L64 12 L80 28 L80 39.14 L43.97 54 L34 54 L34 58.11 L18 64.71 Z M34 27 L58 27 L64 33 L64 35 L60 39 L34 39 Z M72.44 46.58 L68.34 50.69 L82.34 84.69 L64.74 84.69 L52.4 54.85 L32.34 63.12 L32.34 84.69 L16.34 84.69 L16.34 69.72 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
   "svgSmall": "<path d=\"M18 12 L64 12 L80 28 L80 37.51 L40.03 54 L34 54 L34 56.49 L18 63.09 Z M34 28 L58 28 L63 33 L63 35 L59 39 L34 39 Z M68.57 49.8 L67.23 51.14 L81.23 85.14 L63.63 85.14 L51.87 56.69 L31.23 65.21 L31.23 85.14 L15.23 85.14 L15.23 71.81 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>"
  },
  "prompt": {
   "name": "Prompt",
   "tag": "Terminal / gaming",
   "idea": "Three separate primitives: a stem, a \">\" chevron and a blade. Read left to right it is \"|>\" (a shell prompt and a play button); together they are an R. Built for the terminal and the Gaming Center.",
   "svg": "<path d=\"M16 12 L31 12 L31 84 L16 84 Z M37 12 L59 12 L80 33 L59 54 L37 54 L37 40 L53.4 40 L60.4 33 L53.4 26 L37 26 Z M51 60 L67 60 L82 84 L66 84 Z\" fill=\"currentColor\"/>",
   "svgSmall": "<path d=\"M16 12 L31 12 L31 84 L16 84 Z M37 12 L59 12 L80 33 L59 54 L37 54 L37 40 L53.4 40 L60.4 33 L53.4 26 L37 26 Z M51 60 L67 60 L82 84 L66 84 Z\" fill=\"currentColor\"/>"
  },
  "facet": {
   "name": "Facet",
   "tag": "Premium / gem",
   "idea": "A hexagonal gem cut into facets, and the cuts themselves draw the R. From across the room it is a stone; up close the facet lines spell the letter. Very strong as an app icon.",
   "svg": "<mask id=\"__ID__\" maskUnits=\"userSpaceOnUse\" x=\"0\" y=\"0\" width=\"96\" height=\"96\"><path d=\"M48 5 L85.2 26.5 L85.2 69.5 L48 91 L10.8 69.5 L10.8 26.5 Z\" fill=\"#fff\"/><path d=\"M35 96 V27 H58 L66 35 V41 L59 48 H35 M52 48 L66 92\" fill=\"none\" stroke=\"#000\" stroke-width=\"7\" stroke-linejoin=\"miter\" stroke-linecap=\"butt\"/></mask><path d=\"M48 5 L85.2 26.5 L85.2 69.5 L48 91 L10.8 69.5 L10.8 26.5 Z\" fill=\"currentColor\" mask=\"url(#__ID__)\"/>",
   "svgSmall": "<mask id=\"__ID__\" maskUnits=\"userSpaceOnUse\" x=\"0\" y=\"0\" width=\"96\" height=\"96\"><path d=\"M48 5 L85.2 26.5 L85.2 69.5 L48 91 L10.8 69.5 L10.8 26.5 Z\" fill=\"#fff\"/><path d=\"M35 96 V27 H58 L66 35 V41 L59 48 H35 M52 48 L66 92\" fill=\"none\" stroke=\"#000\" stroke-width=\"9.5\" stroke-linejoin=\"miter\" stroke-linecap=\"butt\"/></mask><path d=\"M48 5 L85.2 26.5 L85.2 69.5 L48 91 L10.8 69.5 L10.8 26.5 Z\" fill=\"currentColor\" mask=\"url(#__ID__)\"/>"
  },
  "vector": {
   "name": "Vector",
   "tag": "Monoline / technical",
   "idea": "One mitred line traced like an instrument path, left open at the top-left corner: the break in ORBIT's ring survives as a break in the R. Works at hairline weight in the terminal, status bars and docs.",
   "svg": "<path d=\"M24 86 V27 M35 15 H62 L75 28 V39 L63 51 H24 M51 51 L71 86\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"9\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\" stroke-linecap=\"square\"/>",
   "svgSmall": "<path d=\"M24 86 V27 M35 15 H62 L75 28 V39 L63 51 H24 M51 51 L71 86\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"9\" stroke-linejoin=\"miter\" stroke-miterlimit=\"8\" stroke-linecap=\"square\"/>"
  },
  "shard": {
   "name": "Shard",
   "tag": "Speed / forward lean",
   "idea": "A forward-leaning shard with the R cut out of it. The 12° lean adds motion for gaming and launch screens; the R is in the negative space.",
   "svg": "<path d=\"M22.5 8 L90.5 8 L73.5 88 L5.5 88 Z M39.1 24 L61.1 24 L65.83 30 L64.55 36 L57.28 42 L35.28 42 Z M31.87 58 L47.87 58 L55.5 88 L25.5 88 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
   "svgSmall": "<path d=\"M22.5 8 L90.5 8 L73.5 88 L5.5 88 Z M39.1 24 L61.1 24 L65.83 30 L64.55 36 L57.28 42 L35.28 42 Z M31.87 58 L47.87 58 L55.5 88 L25.5 88 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>"
  },
  "gate": {
   "name": "Gate",
   "tag": "Tile / launcher",
   "idea": "A square tile with ORBIT's chamfered corner and an R carved into it, so the logo is its own app tile. Designed first for the dock, launcher button and favicon.",
   "svg": "<path d=\"M10 10 L72 10 L86 24 L86 86 L10 86 Z M32 26 L56 26 L62 32 L62 38 L56 44 L32 44 Z M32 58 L50 58 L64 86 L32 86 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>",
   "svgSmall": "<path d=\"M10 10 L72 10 L86 24 L86 86 L10 86 Z M32 26 L56 26 L62 32 L62 38 L56 44 L32 44 Z M32 58 L50 58 L64 86 L32 86 Z\" fill=\"currentColor\" fill-rule=\"evenodd\"/>"
  }
 },
 "wordmark": {
  "w": 120,
  "h": 24,
  "svg": "<path transform=\"translate(0 0)\" d=\"M0 0 L13 0 L18 5 L18 10.5 L14.5 14 L19 24 L13.5 24 L9.5 15 L5 15 L5 24 L0 24 Z M5 5 L11.5 5 L13 6.5 L13 9 L11.5 10 L5 10 Z\"/><path transform=\"translate(28 0)\" d=\"M0 0 L5 0 L5 24 L0 24 Z\"/><path transform=\"translate(42 0)\" d=\"M0 0 L5.6 0 L11 17.5 L16.4 0 L22 0 L14 24 L8 24 Z\"/><path transform=\"translate(73 0)\" d=\"M0 0 L18 0 L18 5 L5 5 L5 9.5 L15 9.5 L15 14.5 L5 14.5 L5 19 L18 19 L18 24 L0 24 Z\"/><path transform=\"translate(100 0)\" d=\"M0 24 L0 0 L5.5 0 L15 14.5 L15 0 L20 0 L20 24 L14.5 24 L5 9.5 L5 24 Z\"/>"
 },
 "wallpapers": {
  "flow": {
   "name": "Riven Flow",
   "note": "Default. Two broad bands of violet energy crossing a black field, with one sharp lavender crest line. Leaves the centre-left calm for windows and the emblem.",
   "file": "riven-flow.svg"
  },
  "fault": {
   "name": "Fault Line",
   "note": "One luminous seam at the emblem's fault angle, splitting the screen. The most minimal and the most \"RIVEN\".",
   "file": "riven-fault.svg"
  },
  "nocturne": {
   "name": "Nocturne",
   "note": "Almost black, with two soft pools of violet light. The calmest option for long work sessions and OLED screens.",
   "file": "riven-nocturne.svg"
  },
  "silk": {
   "name": "Silk",
   "note": "A single sheet of fine threads folding through the frame, lit violet from below. Detailed up close, quiet from a distance.",
   "file": "riven-silk.svg"
  },
  "prism": {
   "name": "Prism",
   "note": "Large dark facets catching violet light from one edge, the geometry of the Facet and Fault marks at landscape scale.",
   "file": "riven-prism.svg"
  },
  "veil": {
   "name": "Veil",
   "note": "Tall soft curtains of violet light drifting down the right side. Built for portrait/ultrawide crops and the login screen.",
   "file": "riven-veil.svg"
  }
 }
};
(function (B) {
  var seq = 0;
  // RivenBrand.mark('fault', {size: 24, small: false, cls: ''}) -> inline <svg> string (fill = currentColor)
  B.mark = function (id, o) {
    o = o || {}; var m = B.marks[id] || B.marks.fault; var s = o.size || 24;
    var body = (o.small ? m.svgSmall : m.svg).split('__ID__').join('rvm' + (++seq));
    return '<svg class="rv-mark ' + (o.cls || '') + '" viewBox="0 0 96 96" width="' + s + '" height="' + s + '" aria-hidden="true">' + body + '</svg>';
  };
  B.wordmarkSvg = function (h, cls) {
    h = h || 14; var w = Math.round(B.wordmark.w / 24 * h);
    return '<svg class="rv-word ' + (cls || '') + '" viewBox="0 0 ' + B.wordmark.w + ' 24" width="' + w + '" height="' + h + '" fill="currentColor" role="img" aria-label="RIVEN">' + B.wordmark.svg + '</svg>';
  };
})(window.RivenBrand);
