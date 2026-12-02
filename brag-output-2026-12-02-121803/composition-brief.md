# HyperFrames Composition Brief: Touchline XI

## Objective
Create a 22-second cinematic match-night brag film for Touchline XI. Football pitch geometry, real game UI, punchy camera motion, and clear readable type.

## Output
- Composition directory: `brag-output-2026-12-02-121803/composition/`
- Rendered video: `brag-output-2026-12-02-121803/brag.mp4`
- Format: landscape — 1920×1080, 30fps
- Duration: 22 seconds

## Source Material
- Project root: `C:/Users/shoun/OneDrive/Desktop/2026 projects/touchline-xi`
- Primary files read: `index.html`, `styles.css`, `README.md`, `src/app.js`, `src/engine.js`, `src/pitch.js`
- Product name: Touchline XI
- Tagline / strongest claim: “Build the XI. Read the match. Own the touchline.”
- Key UI moments: real Match Centre capture and real two-user pitch with both lineups and touchline-command controls.
- Copy to preserve: “Match Centre”, “Kick off”, “High Press”, “Park The Bus”, “Work Into Box”, and the footer tagline.
- Public site address in the end card: `touchline-xi-fawn.vercel.app`.

## Creative Direction
- Tone preset: cinematic
- Creative direction: football match-night trailer, not a generic SaaS promo.
- Interpretation: pitch-line reveals, ball-led transitions, broadcast-like camera moves, restrained brass highlights, and real product screens held at readable scale.
- Angle: the viewer steps onto the touchline; the real game screens reveal their lineup, two-manager, and tactical-control flow.
- Hook: a pitch draws itself into view under “YOUR XI. YOUR CALL.”
- Outro: the game’s own “Build the XI. Read the match. Own the touchline.” followed by “Enter the field.”
- Avoid: generic SaaS claims, invented match results, artificial stadium footage, abstract filler, floating/pulsing title loops, and unrelated UI.

## Visual Identity
- Background: `#0E1014`
- Pitch: `#162E22`, striped `#193326`
- Text: `#F4F2EC`
- Accent: `#D4B77B`
- Display font: local Barlow Condensed 800 from the product
- Body font: local Inter variable from the product
- Real sources: project crest, captured Match Centre, captured two-user pitch/touchline commands.

## Storyboard
Use `brag-plan.md` as the creative contract.

1. The touchline — 2.88s — pitch geometry and hook.
2. Pick the eleven — 4.15s — genuine Match Centre capture and lineup focus.
3. Two touchlines — 5.24s — genuine two-user lineup/pitch screenshot.
4. Call the game — 4.67s — three actual touchline shout controls highlighted in sequence.
5. Own the touchline — 5.06s — crest, verbatim tagline, and site CTA.

## Audio
- Audio role: energetic anthem with sparse football-broadcast accents.
- Music: supplied project song `assets/music/dreamers.mp3`.
- Music treatment: 0.4 volume, source offset 10.285s to begin on an analyzed beat, short fade-in, 1.1s ending fade.
- Music cue guidance: `hyperframes beats` analyzed the user track at 114.9 BPM. Target transition cues at 2.88s, 7.03s, 12.27s, and 16.94s (within ±0.15s of source beats 13.165s, 17.315s, 22.555s, and 27.225s after the 10.285s offset). Keep longer text holds intact.
- Audio-reactive treatment: use extracted per-frame band data to modulate the center-ball glow and pitch-line brightness subtly (no more than 3–4% scale or brightness change; no waveform).
- Audio-coupled moments: kick-off impact on the first pitch mark; one click on the first tactic highlight; restrained bell at the logo landing.
- SFX selection guidance: use the supplied local short impact/click assets only at visible events; no repeated whooshes or invented crowd bed.
- SFX analysis guidance: `C:/Users/shoun/.codex/plugins/cache/brag/brag/0.6.0/skills/brag/assets/sfx/sfx-analysis.md`.
- Selected local SFX: `assets/sfx/kickoff.ogg`, `assets/sfx/command-click.ogg`, `assets/sfx/final-whistle-hit.ogg`.
- Audio files are all local; the final film must not fetch media at render time.

## HyperFrames Instructions
- Use the native HyperFrames root/scene structure and seek-safe GSAP `fromTo` timelines.
- Show only the supplied true product captures for UI. Do not invent a score or performance result.
- Give each scene a different, caused transition: center-ball iris, pitch-stripe whip, camera travel across both manager panels, line-trace wipe, and held end card.
- Music cue timings are guidance, never at the cost of readable copy.
- `check` is the pre-render gate; fix every error and inspect contrast coverage.
- The local component registry could not be fetched in this network-restricted environment. Use only native GSAP movement and pitch geometry; do not copy or claim a registry effect.
- Keep creation and rendering local; do not publish or upload.

