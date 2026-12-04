# Under a Starlit Sky: an interactive narrative game

**by Shorouq Al-Abri**

A choice-driven browser game based on Naguib Mahfouz's short story **“Under a Starlit Sky”** (translated by Rasheed El-Enany, in *Modern Arabic Fiction: An Anthology*, ed. Salma Khadra Jayyusi). You play as one of the participants in the desert race, the first-person narrator.

**Play it:** open `index.html` in any modern browser (double-click it). No installation is needed. The published link is listed under “Playable link” below.

## How to play
- **You move yourself (first-person view):** you march with the line by default. `W` walks faster, `S` holds back, `A` / `D` step sideways, `Shift` runs (it uses stamina, linked to your Will), and you look all around by dragging the mouse or with `←` `→` (`Q` `E`). On a phone: the stick on the left walks, the RUN button runs, and dragging anywhere looks around.
- **Breaking the rules has consequences:** fall far behind the line, walk ahead of the guide, or wander out of the line, and the guide whistles a warning (the screen edges turn red). After three warnings, or a serious break, he sends you **to the van**, and the game ends with one of three special van endings (*Left behind*, *Ahead of the guide*, *Out of line*), each read and explained by the narrator. The van is always visible beside the line.
- **The story flows while you walk:** narration and dialogue move on by themselves once a line has been read or spoken (a thin bar shows the time left). `Space` / `Enter` or a tap on the box skips ahead.
- **Keyboard:** `1` `2` `3` choose · `M` mute · `V` voices · `C` camera · `Esc` closes windows.
- Sign the race card, write your guess for the oasis, and try to stay in the race.
- Five short **mini-games** (12–15 seconds each, all skippable). Each opens with a one-line goal, a 3-2-1 countdown and a big GO, and ends with a result card. Failing never blocks the story; it changes your meters and the text:
  1. **The Silence**: hold the button (or Space) whenever someone tempts you to speak. Don't let go while the guide is watching.
  2. **“Copy me!”**: tap on the beat (Space or tap) as the steps reach the ring. PERFECT / GOOD / MISS, with a combo counter.
  3. **Keep your place**: on the way to the great rock the guide keeps changing his pace. Hold RUN (Shift / Space) when he surges and let go when he slows, to stay inside the green band of the line.
  4. **Night run**: “RUN!”. Move left and right to dodge the pits (three hearts) and grab the water drops.
  5. **Five schools of thought**: tap a group (or walk with the arrows) to hear it, then press Join (this is the final choice).
- **Meters:** Will (starts at 10), Dignity (5) and Obedience (0), each on a scale of 0 to 10.
- **Cinematic dialogue (inspired by Baldur's Gate 3):** every speaker has a drawn portrait, a name plate and their own colour. The camera zooms in on whoever is talking, and letterbox bars frame the key moments. Each chapter opens with a title card.
- **Meter checks (no dice):** some moments succeed or fail depending on how high the matching meter is.
- **First-person camera (default):** you see the race through your own eyes: the backs of the runners ahead, the guide leading in the gap, your own arms swinging as you run, the ground rushing toward you. People who turn to face you (the guide, the camp at night) are seen from the front. When you are sent to the van you turn around and walk to it, then watch the line move away. The eye button or **C** switches back to the classic side view (js/fpview.js re-projects the same simulation, so the story is identical in both views).
- **Endings that explain themselves:** every ending card opens with its own animated scene (the line marching away from the van, two hands meeting, a sun that sinks, a lamp in the dark, tracks erased by the wind, an oasis mirage, stars joining into a path, dawn over the hill) and a mood with an emoji. The narrator reads the ending aloud, lighting up each paragraph as he goes, then explains what that ending means in Mahfouz's story.
- **Story map:** a flowchart of every path that highlights the paths you have taken. Endings you find are saved in your browser.

## Structure: 7 decision points, 8 endings
| # | Decision point | Time | Possible endings |
|---|---|---|---|
| 1 | The appointed morning: your guess for the oasis | dawn | — |
| 2 | The silence: “Have you got a match?” | dawn | **Two words** |
| 3 | “Copy me!”: a young man stumbles | noon | **A hand offered** |
| 4 | Rest at the great rock: idealist or sadist? | noon | — |
| 5 | The sun goes down: two men give up | dusk | **The will gives way** |
| 6 | The slap: silent / voice / shield | night | — |
| 7 | Five schools of thought | night | **Waiting to be found · Back toward the old order · The oasis on the card · Following the stars · An appointment with the sun** |

See `flowchart.png` / `flowchart.pdf` / `flowchart.svg` for the full diagram.

## Modernist themes in the game
- **Alienation and silenced communication:** talking is a “sin”, and a whisper sends you to the van.
- **The individual vs the oppressive system:** kindness is “not on the card”.
- **Arbitrary power and rebellion:** the slap, the collective fury, and the guide's sudden withdrawal.
- **The van as the illusion of safety:** shade and water, but you are out of the race.
- **The absurdity of the task:** suffering for a vague prize.
- **Fragmentation:** the group splits into five schools of thought.
- **The weight of time:** a continuous day–night cycle, from dawn to noon to dusk to night.
- **Existential freedom and the open ending:** no night ending says whether anyone survives.

Every ending screen shows its theme and a discussion question.

## Technical notes
- Phaser 3.80.1 (stored in `vendor/`) with plain JavaScript and no build step. It works from a local file and from any static host.
- All art is drawn in code and all sound is synthesized with the Web Audio API. Sound starts on the first click and has a mute button.
- It is responsive (desktop, phone portrait and landscape) and supports a reduce-motion toggle that also follows `prefers-reduced-motion`.
- `node tools/test.js` plays all 8 endings automatically at three screen sizes and checks for console errors (needs Playwright).
- `node tools/flowchart.js` regenerates the flowchart files from the game's own story data.

## Playable link
**https://claude.ai/artifact/Mg1CQZhFPVgavjPxbPAns1**

Once GitHub Pages is enabled for this repository, it will also be at `https://qg5mx75-bot.github.io/my-first-site/`.

## Design skills used

These agent skills are installed in `.claude/skills/` and guided the polish pass:

| Skill | Source | What it changed |
|---|---|---|
| frontend-design | anthropics/skills | Calmer kicker (no all-caps eyebrow), one orchestrated entrance instead of scattered effects |
| premium-frontend-ui | github/awesome-copilot | Curtain-and-seal entry sequence, letter-by-letter title, film grain, magnetic tilting buttons (fine pointers only) |
| web-design-reviewer | github/awesome-copilot | Screenshot review at desktop and phone sizes; fixed the wrapped kicker and hid the race-card button before signing |
| webapp-testing | anthropics/skills | Playwright run of all 8 endings at 3 screen sizes |
| game-engine | github/awesome-copilot | Game-loop, audio and parallax patterns |

**Voices:** the narrator and every character are voiced with recorded clips made by the open-source **Kokoro** text-to-speech model (Apache-2.0): a British storyteller for the narrator, a deep British voice for the guide, distinct voices for each participant, and three layered voices for the crowd. Clips live in `audio/voice/` (about 3 MB). Any line without a clip falls back to the browser's speech engine. Toggle with the speech-bubble button or **V**; **M** mutes everything.

To re-record after changing the text: `node tools/voice-lines.js 30` (collects every spoken line by playing random games), then `python tools/make_voices.py <kokoro-v1.0.int8.onnx> <voices-v1.0.bin>` (needs `pip install kokoro-onnx soundfile` and ffmpeg).

All motion respects *Reduce motion* and the system `prefers-reduced-motion` setting.
