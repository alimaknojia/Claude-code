# What Anthropic's engineers do that you don't (Duncan Rogoff, Dec 6 2026)

Source: https://youtu.be/Gzwe5lgFwMw — 5 habits from the Claude Code team (from an Anthropic round table, the AI Code Summit and the Anthropic blog).

GitHub skills named in the video: **none**. The "skills, lazy-loaded CLAUDE.md template and loop setups" he offers sit behind his Skool community (claudecodeclub), not on GitHub.

## 1. Run Claude in the cloud, not on your laptop
- Laptop lid closes → agent stops. Cloud containers (Claude Code on the web, or a cloud VM) keep going. One engineer: "like 10x my productivity."
- Cloud makes **loops** possible: scheduled/background jobs that run while you sleep.
  - Example: every day, read all user feedback, sort by importance, fix the ones it's confident about.
  - Example: watch usage events on a new tool and flag teammate feedback in real time.
  - Creator's own: 1 a.m. job builds an explainer video asset; evening job builds an Instagram carousel and stops at "ready" (never posts itself).
- Do tonight: start one cloud session on a task you'd run tomorrow.

## 2. Work through Slack, not the terminal
- Claude Tag (Claude in Slack): engineers do 70–80% of work there; terminal only to "micromanage."
- You see only what Claude chooses to send, not every line → you hand off much bigger problems.
- No Claude Tag? Same idea with email, phone notifications or a dashboard.
- Creator's own: an alert job that only pings him about big Claude/OpenAI releases.
- Do tonight: install Claude Tag in one Slack workspace (or route output to one email) and hand it one real task.

## 3. Prompt skills, not Claude
- A skill = a folder of procedural knowledge for one task, triggered by `/name` or automatically.
- Three layers:
  1. **Description** — specific, so Claude picks it on its own.
  2. **Instructions** — the step-by-step playbook (where most people stop).
  3. **Tools** — scripts, API calls, reference files. Most leverage is here.
- If Claude keeps rewriting the same script, have it write it once and save it in the skill. Code is deterministic and costs no extra tokens.
- Build small, composable skills, not one giant one.
- Update skills every session: "is this a one-time fix, or should it be in the skill forever?"
- Creator's own: a Skool engagement skill with scripts for a 7-day community rotation, a browser lock, and a weekly refresh from his transcripts; runs 3×/day.
- Do tonight: pick a task you keep re-prompting and say "build me a skill for this."

## 4. Slim CLAUDE.md, don't stuff it
- CLAUDE.md loads every session: every token costs money, time and context.
- Anthropic removed 80%+ of Claude Code's own system prompt and it still passed every coding test.
- **`/doctor`** (built in, itself a skill): read-only health check, asks before changing. Checks install health and duplicates, broken settings/agent files, unused skills and MCP servers (by usage counts), repetition in CLAUDE.md, context Claude could work out itself, lazy loading, and auto mode.
- Principle: CLAUDE.md = short index pointing to skills; load details only when needed.
- Do weekly: run `/doctor`, move always-loaded content into skills.

## 5. Hand code review to Claude
- Stop the "three nitpicks to prove I read it" review. Claude handles small stuff; humans review API structure, service boundaries and unwritten context.
- Pattern: Claude writes a **harness in code** that fans out over the PR; for each possible bug, 3 subagents check it from 3 angles; only bugs all 3 agree on surface.
- The code `for` loop guarantees every item gets checked; the subagents inside are the AI part.
- Works for anything with many items: research (e.g. planning a trip), performance review across a codebase, support tickets.
- Creator's own: 94 video transcripts → 3 subagents scored each (teachable? his voice? real story?) → 11 moments.
- Do tonight: "Write me a harness that fans out across these 40 support tickets. For each, have 3 subagents score urgency; only surface the ones all 3 agree are urgent."
