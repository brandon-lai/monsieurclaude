---
name: Monsieur Claude
description: A chat box where you ask Claude anything and Claude Monet paints you an oil painting instead of answering.
colors:
  primary: "#00764c"
  primary-hover: "#00603d"
  on-primary: "#fafafd"
  background: "#fafafd"
  surface: "#fafafd"
  bubble-claude: "#eae8ee"
  wall: "#e0dee5"
  border: "#d4d3da"
  input-border: "#7b7983"
  text: "#1d1c23"
  text-muted: "#64626c"
  text-on-wall: "#4d4b55"
  link: "#00603d"
  easel: "#946646"
  easel-shade: "#613f27"
  linen: "#ebe4d6"
typography:
  body:
    fontFamily: system-ui
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  chat-heading:
    fontFamily: system-ui
    fontSize: 36px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.02em
  placard-title:
    fontFamily: Bodoni Moda
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.25
  display:
    fontFamily: Bodoni Moda
    fontSize: 64px
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: -0.02em
rounded:
  control: 12px
  bubble: 20px
  composer: 28px
  canvas: 0px
spacing:
  gutter: 24px
  section: 64px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.control}"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
  bubble-user:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.bubble}"
  bubble-claude:
    backgroundColor: "{colors.bubble-claude}"
    textColor: "{colors.text}"
    rounded: "{rounded.bubble}"
  placard:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.canvas}"
---

# Monsieur Claude design

## Direction

**Modes.** The landing is *Operate*: it must look like any chat app, because the joke depends on it (PRD: "The page looks like a chat app until you hit send"). The studio, the share page and the Salon are *Experience*: the painting leads and the interface steps back.

**Scene.** Someone on a phone or laptop, mid-afternoon, killing a minute between tasks, who then screenshots the result for a group chat. Daylight, light scheme. The screenshot has to read at phone size.

**World: a museum gallery.** The mechanism is "a question goes in, a canvas comes out, labelled like a museum piece". The category's rut is the AI image generator: a dark prompt box and a grid of glossy squares. This replaces it with what the audience already knows from galleries: a cool grey wall, a stretched canvas with a soft contact shadow, an easel in the studio, and a museum wall label in a Didone face. The chat is deliberately generic until the punchline.

**Signature.** The painting paints itself in front of you, in the order a painter works: a thin wash with the linen showing through, blocks of colour, broken colour, the small strokes that hold the motif, and finally the raking gallery light sweeping across the impasto. The same strokes are rendered on the server for the share card, so what you watched being painted is what you send.

**Mirror test.** A neighbouring "AI art" PRD would land on dark mode, a gradient prompt box and a masonry grid. Here the first screen is an unremarkable light chat, and everything after it is gallery wall, linen and Bodoni.

## The painter

There is no hosted image model in v1 (README explains why). A procedural oil painter (`lib/painter`) renders every painting from the enum scene spec and a seed:

- **Twelve subjects**, each composed the way Monet composed that series: the Étretat arch and needle, the Rouen portal and rose window, the Saint-Lazare roof and steam, the Giverny allée, Waterloo Bridge in fog, the Epte poplars reflected.
- **One light model** shared by all of them (`env.ts`). Time of day, weather, season, palette and mood turn into a sky, a sun, a fog colour and stroke habits. Every colour is finished by the same rule: high key (darkest notes sit far above black), with shadows pushed into blue, violet and green, never black.
- **Strokes** (`strokes.ts`) are planned in four passes, each with curved, multi-bristle strokes in three tones. Broken colour lays unmixed neighbouring hues side by side, and the edges are left thinner and looser.
- **Relief** (`render.ts`): each stroke deposits its own paint thickness and bristle ridges into a height map. A raking light from the upper left gives diffuse shading and a little varnish sheen, and the linen weave shows where paint is thin.
- **Measured:** about 7,000 to 23,000 strokes; planning takes 20 to 60 ms, and painting a 1200 px image on the server takes 0.6 to 1.2 s.

## Colours

Ramps were generated with culori in OKLCH (`scripts/ramps.mjs`):

- **Wall** (hue 295, chroma ≤ 0.016): the gallery grey with a touch of Monet's violet shadow. `wall-0` is the chat background, `wall-150` the gallery wall behind the canvas.
- **Giverny green** (hue 160): the one accent, from the footbridge and shutters at Giverny. It fills the send button, the user's bubble and the primary actions.
- **Easel and linen**: wood and primed canvas, for the studio only.

Posture: restrained. The accent stays under 5% of any viewport; the painting brings the colour.

Measured pairs (WCAG):

| Pair | Ratio |
| --- | --- |
| Text on page | 18.41:1 |
| Muted text on page | 5.75:1 |
| Muted text on Claude's bubble | 4.93:1 |
| Text on wall | 13.6:1 |
| Muted text on wall (`wall-700`) | 6.42:1 |
| White on Giverny green (buttons, bubble) | 5.45:1 |
| Link on page | 6.98:1 |
| Input border | 4.11:1 |

The lowest pair measured on the rendered page is in the README, from `contrast.mjs`.

## Typography

- **The chat** uses the system UI stack on purpose. It should look like every chat app until you press send.
- **The studio's placard** is set in Bodoni Moda (self-hosted, 400 roman and italic), a Didone like French museum labels. Titles are italic, as galleries set them.
- **Sizes:** body 16px. The chat heading is 28 to 36px fluid (`clamp(1.75rem, 4vw, 2.25rem)`), and display headings top out at 64px (`clamp(2.5rem, 6vw, 4rem)`).

## Layout

- **Chat:** a single 42rem column. The composer is a floating pill with a soft float shadow, and the transcript is a polite log.
- **Studio:** two columns on desktop, the canvas and the placard; one column on phones, the canvas on top. The canvas grows to `min(72dvh, 46rem)` tall, so it never pushes the placard off a laptop screen.

## Elevation and shapes

- **Chat surfaces:** rounded, and lifted with a shadow ring over a transparent border.
- **Gallery objects:** the canvas and the placard are square-cornered, because canvases and wall labels are.
- **The canvas** uses a two-layer shadow: a tight contact shadow and a soft fall-off from the gallery light.
- **The easel** is plain geometry in the wood ramp, standing behind the canvas.

## Motion

- **One staged entrance on the landing:** the icon, the heading and then the composer, 100ms apart. Each fades in with 4px of blur and a 12px rise over 300ms.
- **Claude's reply:** types out at about 34ms a character. Under reduced motion it appears at once.
- **The reveal** is the authored moment. It takes about 7.6 seconds, deliberately long because it covers generation time (PRD). "Finish it" skips it, and under reduced motion the finished painting appears straight away.
- **The varnish:** a 900ms light sweep using the ease-out family.

## Components

- **shadcn on Base UI:** Button, Textarea, Alert Dialog (the report confirmation) and Sonner (the "link copied" toast).
- **Changes from upstream,** noted at the top of each owned file:
  - named transitions instead of `transition-all`, plus the 0.96 press
  - solid hover steps
  - explicit solid focus outlines (Tailwind 4's `outline-none` cancels `focus-visible:outline-2`)
  - 44px controls
  - the dialog tinted from the wall, with a 300ms enter and a 150ms exit

## Known lint exceptions

- sloplint gate 20 ("no Hallmark stamp") is Hallmark's own bookkeeping.
- The OG and download images mirror the palette as hex in `lib/server/compose.ts`, because canvas can't read CSS variables.
