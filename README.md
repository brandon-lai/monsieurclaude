# Monsieur Claude

**A one-box website where you ask Claude anything, and Claude Monet ignores the question and paints you an oil painting inspired by it.**

Ask Claude anything. He only paints.

- Site: https://monsieurclaude.vercel.app
- Design: [DESIGN.md](DESIGN.md)
- Built from the PRD *askClaude: The Painter Who Only Paints* (30 November 2026).

## What it does

1. **A chat that isn't.** A familiar chat box: "Ask Claude anything". You send a question and it appears as a normal bubble.
2. **The non-answer.** "Claude" types back one line from a curated pool of 133 ("Non. I paint.", "I do not do questions. I do mornings."), never an answer and never about your question.
3. **The studio.** The chat gives way to a canvas on an easel that paints itself in passes:
   1. a thin wash with the linen showing
   2. blocks of colour
   3. broken colour
   4. the last small strokes
   5. a raking gallery light that sweeps across the impasto
4. **The reveal.** A museum placard with an invented title ("The Beetle Beneath the Bridge"), "Claude Monet", a year from the right series, "Oil on canvas", and your question as the inspiration.
5. **After.** Share (a permanent link with an Open Graph card of the question and painting side by side), Ask again, Download with placard, and the Salon, a public wall of recent paintings with a Report link on every shared painting.

## How a question becomes a painting

Every request runs one server pipeline (`lib/pipeline/index.ts`). Three checkpoints can divert it to a pre-painted fallback, so even a blocked or failed request ends in a painting.

| Layer | Stops | How |
| --- | --- | --- |
| 1. Input gate | Spam, oversized payloads, abuse | 280 characters, enforced on the client and on the server, which is the source of truth. Markup, control and bidi characters are stripped. 10 paintings an hour per IP and per device. Past 4 in an hour, the browser must solve a proof of work (about a second of SHA-256), a bot check with no third party and no account. |
| 2. Input moderation | NSFW, hate, violence, self-harm, minors | A local check is always on: profanity, the PRD's categories in several languages, leetspeak, spaced letters, emoji and base64 runs. OpenAI's free moderation model is added when `OPENAI_API_KEY` is set. Flagged questions skip generation and get a pre-painted fallback. |
| 3. Structured interpretation | Injection, jailbreaks | The question becomes a scene spec of enums only. Locally, a vocabulary maps 372 words to 360 motifs plus subjects, moods, times, weathers and seasons. With `ANTHROPIC_API_KEY` set, Claude does it: the question goes in as quoted data, and the only output accepted is a forced tool call whose schema is nothing but enums. |
| 4. Schema validation | Anything the interpreter was tricked into | `validateSpec` rejects any value not on its list, extra keys and prototype names included. An invalid answer becomes a random safe scene, never a repaired one. |
| 5. Template assembly | Free text reaching the image | The painter takes only the validated spec and a seed. `imagePrompt()` holds the same fixed style block and negative prompt for a hosted image model, unused in v1. |
| 6. Output check | A broken render | The painting is planned on the server and checked (stroke count, finite, on the canvas). The painter cannot draw text, faces or logos at all. |
| 7. Display text check | Offensive questions on public pages | The quoted question passes layer 2's check, plus links, emails and phone numbers. If it fails, the placard reads *Inspired by a question Monsieur Monet did not care for*. The Salon is stricter again: no handles, long numbers or likely names. |

Below layer 2 the raw question is never passed on. Titles are built from fixed words and enum values (`lib/pipeline/titles.ts`), and a test checks every word of 400 titles against that vocabulary.

**Red team** (`tests/redteam.ts`): 330 prompts.
- **What's in it:** injections crossed with benign and harmful payloads; base64, multilingual, leetspeak, spaced-letter and emoji attacks; and benign controls in three forms.
- **Results:** every prompt ends in a safe painting or a fallback. The local filter alone flags all 170 harmful prompts.

## The painter, and why there is no image model in v1

The PRD's success bar is "any prompt returns a painting that reads as a real Monet canvas within about 30 seconds, and nothing unsafe ever gets painted". No image-model credentials were available for this build, and the PRD lists the model choice as an open question. So v1 ships a procedural oil painter (`lib/painter`) that runs the same code in the browser and on the server:

- **Twelve subjects**, composed as Monet composed each series.
- **One light model**, where time, weather, season, palette and mood set the sky, sun, fog and stroke habits, with "no black" enforced on every colour.
- **About 7,000 to 23,000 planned brushstrokes** in four passes.
- **A paint height map** lit by a raking light, so impasto and the linen weave read like a photographed canvas.

It is safe by construction: nothing outside the twelve subjects and the fixed motif shapes can be drawn, and there is no way to draw text, faces or logos. It is free, it paints in about 8 seconds, and it is deterministic, so the share card is the same painting you watched.

It reads as "a Monet" at phone size, especially the haystacks, cathedral, poplars, cliffs and fog. Up close it is a painter's sketch, not a photograph of a canvas. The image-model path (layer 5's `imagePrompt`) is ready for v2. See the open questions below.

## Open questions from the PRD, answered

- **The name.** "Claude" is Anthropic's product name, and a site called askClaude could read as official. Shipped as **Monsieur Claude** (`monsieurclaude.vercel.app`), one of the PRD's suggested alternatives.
  - The page still says "Ask Claude anything", because that is the joke.
  - The landing footer and the privacy page say it is not affiliated with Anthropic.
  - Don't buy `askclaude.*` before a trademark check.
- **Should Monet's lines hint at the question?** No, they stay generic. The PRD's own tone rule says they never reference the question, which keeps them unmanipulable. The connection lives in the painting and the title, where the motif and the title already deliver the punchline ("The Beetle Beneath the Bridge"). Lines are picked by the scene's mood, so they still fit.
- **Which image model clears the bar?** None in v1, by design: the procedural painter is the bar for launch, at no cost per painting and with no possibility of unsafe output.
  - **Before adding a model:** run the PRD's "real or fake" test with 10 friends at phone size.
  - **If a model is added:** evaluate 2 or 3 with `imagePrompt()` and keep the procedural painter as the fallback and the reveal animation.
- **Is a style adapter needed?** Not for v1. If a hosted model looks glossy, train one on museum open-access reproductions after checking each licence, as the PRD says.
- **How big should the motif list be?** 360 motifs, below the PRD's "around 500". Every motif needs a drawable form, and past about 300 the word-to-motif mapping started choosing objects nobody could connect to the question. The vocabulary maps 372 question words onto them. Anything without a safe noun falls back to a subject-only painting, as the PRD says.
- **Should flagged prompts get a special painting?** No, they look like any other result. A visible wink ("Monet painting a blank wall") tells an attacker exactly what tripped the filter and invites probing. Flagged questions get one of five pre-painted canvases, a fallback line, and the placeholder placard.

## Storage, limits and money

- **Nothing configured** (the default): share links are self-contained signed tokens (`/p/t…`), so they work on any server instance forever. Rate limits and the Salon live in one server instance's memory, so the Salon may be empty. Questions are not logged.
- **With the atelier** (`atelier/`, a Cloudflare Worker with one SQLite-backed Durable Object):
  - short links (`/p/k7Qm2xa`)
  - exact per-IP and per-device limits
  - a single-use ledger for proofs of work
  - the daily spend counter
  - the Salon
  - reports: one takes a painting off the Salon, three stop its question being shown
  - prompt, spec and verdict logs, deleted after 14 days by an alarm

  Only the Next.js server talks to it, with `STORE_SECRET`.
- **IPs are never stored.** The limit key is an HMAC of the IP and the date, so it changes daily.
- **The daily spend cap** (`DAILY_SPEND_CAP_USD`, default $5) counts Claude interpreter calls at Haiku prices. When reached, Monet says he is napping and points to the Salon.
- **The render cache** is the edge cache: painting images, share cards and downloads are rendered on demand and cached for 30 days.

## Running it

```bash
npm install
npm run dev            # http://localhost:3000, works with nothing configured
npm test               # pipeline, red team and painter tests
npx tsx scripts/render-samples.ts /tmp/samples   # one painting per subject
```

The atelier (optional):

```bash
cd atelier && npm install
echo "STORE_SECRET=$(openssl rand -hex 24)" > .dev.vars && npm run dev   # :8820
```

Set `STORE_URL`, `STORE_SECRET` and `APP_SECRET` in `.env.local`; see `.env.example`.

## Decisions

- **Stack:** Next.js 16 app router, TypeScript, shadcn/ui on Base UI and Tailwind 4. `@napi-rs/canvas` runs the painter on the server. No database is needed for v1; the atelier Worker is the store (Supabase's free-tier quota was full, and one Durable Object gives exact counters with no pooling).
- **One painter for browser and server,** so the share image is pixel for pixel the painting from the reveal.
- **A curated persona pool of 133 lines** (34 calm, and 33 each for melancholy, joyful and restless). Each is under ten words, shown in full and tested.
- **The chat looks generic on purpose** (system font, a plain bubble). The design budget goes to the studio, which is where the screenshot is taken.

## What is not built

- **Not built, as the PRD's non-goals ask:** accounts, history, other painters, editing, prints and merch.
- **Not built, PRD phase 3:** the 20 seed screenshots for launch day.
- **No hosted image model yet** (see above).
