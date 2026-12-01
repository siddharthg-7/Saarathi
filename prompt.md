Yes — this is the exact reel to reverse-engineer. I broke it down frame-by-frame, then made you a *plug-and-play prompt for Antigravity*. You just replace `[YOUR IDEA]` with your concept.

### PART 1: Frame-by-Frame Analysis - Tohid Golkar Reel

*Total length: ∼30 sec | Format: 9:16 | Colors: Only 3 - Black #000000, White #FFFFFF, Red #FF0000*
Time | Frame | What Happens | Technique Used
**0.0 - 1.5s** | **"28" with Hourglass** | Big white "28" on black. The "8" morphs into an hourglass. Red sand falls inside it. | **MorphSVG + Mask Reveal** - One shape transforms into another. Sand = particle animation. This is the HOOK.
**1.5 - 3.0s** | **"TOHID GOLKAR"** | Name appears letter by letter, with a red dot rolling under it. | **SplitText + Stagger** - Each letter pops with 0.05s delay. Red dot is the hero character.
**3.0 - 5.0s** | **"I design identities"** | Text slides in from left with a mask. Small red dot becomes the "." | **Mask Wipe + Kinetic Typography** - Text is hidden behind a black rectangle, rectangle slides away.
**5.0 - 12s** | **Logos Timeline 1999 → 2026** | Logos fly in one by one: Nadieyh (1999), Cololo, Eshteh, Snappay, Mixora (2026). Year counter on side counts up. Each logo scales from 0 → 100% with a tiny overshoot (bounce). | **Counter Animation + Spring Scale (back.out)** - This is the proof of experience. Notice: Background never changes, only the logo changes. That's why it feels smooth.
**12.0 - 14s** | **"I design interfaces"** | Red dot moves down, pulls the next section like a curtain. | **Transition = Red Dot as Wipe** - The red dot is used as a transition element, not a cut. No hard cut in whole video.
**14.0 - 20s** | **UI/UX App Mockup** | Dark-mode app UI slides up. Template cards stack. Counter runs: 0 → 40,000+ sales, 100+ templates. | **Parallax + Count-Up + Card Stack** - Cards move at different speeds (parallax). Number counting creates dopamine.
**20.0 - 22s** | **"I design ideas"** | Text appears, each letter of "IDEAS" morphs. | **Wordography Intro** - Sets up next section.
**22.0 - 27s** | **Wordography - The Viral Part** | **Tokyo:** The "o" becomes red sun of Japan flag. **Spy:** The "p" grows an eye. **Pill:** The "i" dot becomes a pill capsule. **mafia:** The "i" wears a hat. **win:** The "i" stands on a podium. | **MorphSVG + Letter Replacement** - Only ONE letter changes per word. Rest of word stays still. That's the secret. If whole word moved, it would look messy.
**27.0 - 29s** | **2,000+ Projects Counter** | Numbers go crazy fast: 16... 254... 2024... then **2,000+**. Dots scatter and then JOIN to form his face (halftone portrait). | **Particle System + Halftone** - 2000 dots = 2000 projects. Dots converging = All work = One person. Very powerful metaphor.
**29.0 - 30s** | **"The next one is yours"** | Face fades, text appears, red dot stops and becomes a period. Website: http://tohidgolkar.com | **CTA + Loop Seam** - Red dot stops exactly where video started. So if you loop it, it feels endless.
*3 Rules He Follows (Copy These):*
1. *One Hero Element:* Red dot never disappears. It is the camera, the transition, the period. Your video must also have ONE hero element - e.g. your coin, your logo, your red dot.
2. *No Hard Cuts:* Every scene is connected by the red dot moving / morphing / wiping. Never just cut black to black.
3. *One Change Per Frame:* In Wordography, only 1 letter moves. In logos, only logo changes, background same. This is why it feels smooth, not chaotic.

### PART 2: Open Source Tools That Make EXACTLY This

Don't use After Effects paid. Use code = video.

*For Video (Best for Antigravity):*
Tool | GitHub Repo | What it does for this reel
**Remotion** | `remotion-dev/remotion` | **#1 choice.** Write video in React. `spring()`, `interpolate()` for smooth motion. Free for individuals. This is what Antigravity understands best.
**HyperFrames** | `heygen-com/hyperframes` | HTML → MP4, 92k stars, Apache-2.0. Easier than Remotion if you only know HTML/CSS. Best for AI agents.
**Manim** | `ManimCommunity/manim` | Python, MIT. Best for Wordography + Math animations like your coin trick. 3Blue1Brown uses this.
**Motion Canvas** | `motion-canvas/motion-canvas` | TypeScript, MIT. Live preview editor. Best for logo morphs.
*For Web Portfolio Version (Same effect on website):*
Tool | GitHub Repo | What it does
**GSAP + ScrollTrigger** | `greensock/gsap` | Industry standard. Now 100% FREE including premium plugins.
**GSAP Skills for AI** | `greensock/gsap-skills` | Teaches Antigravity how to write correct GSAP. Install this first.
**Lenis Smooth Scroll** | `darkroomengineering/lenis` | That buttery smooth scroll feeling.
**Lottie** | `airbnb/lottie-web` | Play After Effects animations as tiny JSON files on web.
**Remocn** | `Remocn/remocn` | 2000+ ready-made Remotion animations, transitions, backgrounds. Just copy-paste.
*Open Source Plugins for Smooth Transitions (Exact names to tell Antigravity):*
- *GSAP SplitText* - Splits "TOHID" into T-O-H-I-D for stagger. Now FREE.
- *GSAP MorphSVG* - Morphs "8" into hourglass, "o" into sun. Now FREE.
- *GSAP Flip* - Moves element from one position to another smoothly (logo stack).
- *@remotion/transitions* - Fade, Slide, Wipe for Remotion.
- *@remotion/google-fonts* - Load exact bold font.

### PART 3: THE MASTER PROMPT FOR ANTIGRAVITY - COPY PASTE THIS

Paste this whole block into Antigravity. Just change the `[BRACKETS]`.
You are a senior motion designer + Remotion developer. Create a 30-second
9:16 vertical portfolio reel exactly in the style of Tohid Golkar's 
"28 Years of Design" reel, but for MY concept.

MY CONCEPT:
- My Name / Brand: [YOUR NAME - e.g. Siddhartha Goud]
- My Core Idea: [YOUR IDEA - e.g. I build anonymous surveys with differential privacy / I solve DSA with stories]
- My 3 Sections: [SECTION 1 - e.g. I build ideas] / [SECTION 2 - e.g. I build code] / [SECTION 3 - e.g. I build stories]
- My Projects / Proof: [LIST 4-5 PROJECTS - e.g. TruthBox, Coin Flip Privacy App, Stack Visualizer, Heap Visualizer]
- My Numbers: [e.g. 13 DSA Problems Solved, 5 Hackathons, 2000+ Lines]
- My CTA: [e.g. The next one is yours - siddharth.dev]

DESIGN SYSTEM - DO NOT CHANGE:
- Background: Pure Black #000000
- Text: Pure White #FFFFFF, Font: Inter / Archivo Black, Bold, All Caps for headings
- Hero Color: Single accent color #FF0000 RED - Use ONLY this red. No other colors.
- Hero Element: One single RED DOT that never disappears. It is the transition.
  It rolls, morphs, wipes, becomes a period, becomes a sun, becomes a pill dot.
- Aspect Ratio: 1080x1920, 30fps, Duration: 900 frames (30 sec)

FRAME-BY-FRAME STORYBOARD - FOLLOW EXACTLY:
Frame 0-60: HOOK - Show big number [YOUR NUMBER - e.g. 13] where the last digit
morphs into an object related to my idea [e.g. 3 morphs into a coin]. Red sand / particles fall.
Frame 60-120: NAME REVEAL - My name appears letter by letter with stagger 0.05s.
Red dot rolls underneath.
Frame 120-300: SECTION 1 - Title "[SECTION 1]" slides in with mask wipe.
Show my 4-5 projects one by one. Background stays black, only project card changes.
Use spring scale with back.out(1.8) overshoot. Show year counter on side.
Frame 300-450: TRANSITION - Red dot moves down and wipes screen to next section.
No hard cut.
Frame 450-620: SECTION 2 - Show UI mockup of my best project. Animate a counter
from 0 to [MY NUMBER] with count-up. Cards stack with parallax.
Frame 620-780: SECTION 3 WORDOGRAPHY - Take 4 words related to my idea.
For EACH word, keep the whole word still and animate ONLY ONE letter:
Example if idea is PRIVACY: P-R-I-V-A-C-Y, the 'I' dot becomes a coin.
Example if idea is STACK: S-T-A-C-K, the 'A' becomes a stack of plates.
Do NOT animate whole word.
Frame 780-870: PROOF - Counter runs fast 0 -> [MY TOTAL PROJECTS]+. Then 2000
particles converge to form a halftone portrait / logo. Use particle system.
Frame 870-900: CTA - Text "The next one is yours" + My Website + Red dot stops
and becomes a period. Loop seamlessly back to Frame 0.

TECHNICAL RULES:
- Use Remotion + React + TypeScript. Create project with npx create-video@latest
- Use @remotion/transitions, @remotion/google-fonts, @remotion/paths
- All motion must be frame-deterministic: use useCurrentFrame(), spring(), interpolate()
- NO Math.random(), NO Date.now(), NO CSS transitions for timeline motion
- Easing: Use spring() for entrances, interpolate() with easeOut for counters
- One change per scene. Background never changes. Only foreground changes.
- Respect prefers-reduced-motion is not needed for video, but keep motion smooth, no bounce, no elastic
- Output: src/Root.tsx with 7 Sequences, one per storyboard section above.
  Each Sequence is a separate component file.
- Also create a README.md explaining how to run: npm install, npm start, npx remotion render

After you create the code, render a preview and list the files you created.
If any asset is missing, generate it with SVG code, do NOT use external images.
### PART 4: How To Use It In Antigravity - 3 Steps

*Step 1:* In Antigravity, open terminal and run:
npx skills add https://github.com/greensock/gsap-skills
npx skills add https://github.com/remotion-dev/skills
*Step 2:* Paste the Master Prompt above, fill the `[BRACKETS]` with your idea. Example for you:

> My Idea: I explain DSA with stories
> Section 1: I solve Stack
> Section 2: I solve Linked List
> Section 3: I solve Heap
> Wordography: STACK (A = plates), LINK (I = chain), HEAP (A = pyramid), COIN (O = coin)

*Step 3:* Tell Antigravity: `Render it with Remotion and give me MP4`

If you want a *website* version instead of video, just change first line to:
> "Create a portfolio WEBSITE using GSAP + Lenis + SplitText + MorphSVG with same storyboard, scroll-triggered instead of time-triggered."

---

Tell me your idea in 1 line — e.g. _"I want to show my DSA journey"_ or _"I want to show my TruthBox hackathon project"_ — and I will fill the `[BRACKETS]` for you and give you the *final ready-to-paste prompt* with your data already inside, so you just copy-paste into Antigravity without editing.