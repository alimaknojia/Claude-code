# What Anthropic's engineers do that you don't: how-to guide

Source: https://youtu.be/Gzwe5lgFwMw (Duncan Rogoff, Dec 6 2026). How-to steps checked against code.claude.com and claude.com docs on Dec 8 2026.

Fastest first: Step 4 (5 min) → Step 1 (10 min) → Step 5 (10 min) → Step 3 (15 min) → Step 2 (needs a Team/Enterprise plan).

---

## Step 1. Run Claude in the cloud and give it loops

**What the video says**
- On a laptop, Claude stops when you close the lid. Anthropic engineers moved Claude to hosted cloud containers; one called it "10x my productivity."
- The bigger win is **loops**: jobs that run on a schedule while you sleep. Example: "Every day, read all our feedback, sort it by importance, fix the ones you're confident about."
- His own: a 1 a.m. job that builds a video asset, and an evening job that builds an Instagram carousel and **stops at "ready"** (never posts itself).

**How to do it**
1. Cloud sessions: you're already in one (claude.ai/code). Pick the repo, type the task, close the tab; it keeps running.
2. Create a loop, either way:
   - In any Claude Code session type: `/schedule every weekday at 7:07am <what to do>`. Claude asks follow-up questions, then saves it.
   - Or go to claude.ai/code/routines → **New task** → name it, write the prompt, pick the repo, set **Trigger: Schedule**.
3. Write the prompt so it works with nobody watching. It must say what to do, what "done" looks like, and where to stop:
   ```
   Every weekday: run /last30days on "<your niche>".
   Save the brief to docs/briefs/<today's date>.md and open a PR.
   Done = one brief file in a PR. Do not post or send anything anywhere.
   ```
   Skills committed to the repo (like the 57 installed in `.claude/skills/`) work inside scheduled runs.
4. Pick a time a few minutes off the hour (7:07, not 7:00); on-the-hour runs can start late. Fastest allowed cadence: hourly.
5. Check results at claude.ai/code/routines → the task → its runs.

**Time:** 10 minutes for the first loop.

---

## Step 2. Hand work off through Slack, not the terminal

**What the video says**
- Engineers do 70–80% of their work through **Claude Tag** (Claude inside Slack). They open the terminal only to "micromanage."
- You only see what Claude chooses to tell you, not every line. That felt "scary" at first, then "freeing," and they now hand off much bigger problems.
- Principle: the less of the transcript you watch, the bigger the job you can hand off. Slack, email, phone notifications or a dashboard all work.

**How to do it**
1. Check your plan: Claude Tag needs a **Team or Enterprise** plan. It isn't on Free, Pro, Max or Ultra.
2. If you're on Team/Enterprise, an Owner pairs your Slack workspace with your Claude org: claude.com/docs/claude-tag/admins/setup-overview.
3. In any channel Claude is in, write a hand-off with goal, context and "done":
   ```
   @Claude checkout has been slow since this morning. Compare latency
   before/after today's deploy, find the cause, and open a PR with the fix.
   Reply here only when the PR is up or you're blocked.
   ```
   Claude posts a checklist in the thread and reports back there.
4. If you're not on Team/Enterprise, use cloud sessions instead: start a task at claude.ai/code (or the Claude phone app), close it, and read only the final message.

**Time:** about 30 minutes of admin setup, then about 2 minutes per hand-off.

---

## Step 3. Prompt skills, not Claude

**What the video says**
- Stop writing a new prompt each time. Put the procedure in a **skill** (a folder) and call it with `/name`, or let Claude pick it automatically.
- A skill has three layers. Most people stop after two:
  1. **Description:** a specific "use when…" line, so Claude picks it on its own.
  2. **Instructions:** the step-by-step playbook.
  3. **Tools:** scripts, API calls and reference files. Most of the value is here.
- If Claude keeps rewriting the same script, save it in the skill once. Code gives the same output every time and costs no extra tokens.
- Build small skills that combine, not one giant skill.
- **Update the skill every session.** After each run, ask: "one-time fix, or should this be in the skill forever?"

**How to do it**
1. Pick one task you re-prompt every week (a report, an email type, a research brief).
2. Tell Claude:
   ```
   Build me a skill for <task>. Put it in .claude/skills/<short-name>/.
   Write a specific description that says when to use it.
   Any code you'd write each time goes in scripts/ and SKILL.md runs it.
   ```
3. The result looks like this:
   ```
   .claude/skills/weekly-report/
   ├── SKILL.md              ← layer 1 (description) + layer 2 (steps)
   ├── reference/format.md   ← loaded only when needed
   └── scripts/
       └── build_table.py    ← layer 3: runs the same way every time
   ```
   with a `SKILL.md` that starts:
   ```markdown
   ---
   description: Writes the Monday client report from the ad-data CSVs.
     Use when the user asks for the weekly report or "Monday numbers".
   ---
   1. Run `python scripts/build_table.py data/*.csv`
   2. Write the summary in the format in reference/format.md
   3. Check every total against the CSVs before saying done
   ```
4. Run it: `/weekly-report`.
5. When the output is off and the fix should stick: `Add this to the weekly-report skill: <rule or example>`.
6. When you see Claude writing the same code again: `Save that script into the skill's scripts/ folder and make SKILL.md call it.`

**Time:** 15 minutes for the first skill, then 1 minute per update.

---

## Step 4. Slim CLAUDE.md with /doctor

**What the video says**
- CLAUDE.md loads in **every** session. Every line costs tokens, time and context before you type anything.
- Anthropic removed over 80% of Claude Code's own system prompt and it still passed every coding test. Newer models need less hand-holding.
- Make CLAUDE.md a **short index** that points to skills ("lazy loading"). Details load only when they're needed.
- Run `/doctor` weekly, or whenever Claude feels slow or expensive.

**How to do it**
1. In Claude Code, type `/doctor`. It reports first and asks before changing anything. It checks:
   - Install health: duplicate installs, broken settings, available updates
   - Unused skills, MCP servers and plugins compared with their context cost; slow hooks
   - CLAUDE.md: duplicates, content Claude could work out from the code, and always-loaded text it can move into skills
   - Permissions: an offer to make auto mode the default
   - Usage: the changes `/usage` recommends, measured over the last 7 days
2. Accept the moves you agree with: always-loaded text goes into skills or nested CLAUDE.md files that load on demand.
3. Optional: `/doctor prompt-audit` finds outdated or conflicting instructions across CLAUDE.md and skills.
4. Put a weekly reminder on your calendar ("Monday: /doctor").

Note for this repo: `CLAUDE.md` is 8 KB (about 2,000 tokens per session). The ADHD rules have to be always on, so they stay. The "*Why:*" explanation lines are candidates to trim.

**Time:** 5 minutes.

---

## Step 5. Hand review to Claude: fan out, then filter

**What the video says**
- Drop the "three nitpicks to prove I read it" review. Claude handles the nitpicks; humans look only at things that need context (API design, service boundaries, unwritten decisions).
- Pattern: Claude writes a **harness in code**. For each possible bug, **3 subagents** check it from 3 angles. Only bugs **all 3 agree on** reach you.
- Code makes it reliable: the `for` loop is guaranteed to check every item, and the AI part runs inside the loop.
- The same pattern works on anything with many items: support tickets, research, transcripts (his 94 transcripts → 11 moments).

**How to do it** (Claude Code calls this a *dynamic workflow*)
1. On a Pro plan, turn it on first: `/config` → **Dynamic workflows**.
2. Start your prompt with `ultracode:` or say "use a workflow". Claude writes the script:
   ```
   ultracode: review every file changed in this PR. For each possible bug,
   have 3 subagents check it from different angles (logic, edge cases,
   security). Only report bugs all 3 confirm, ranked by severity.
   ```
   Non-code version:
   ```
   ultracode: fan out across the 40 support tickets in tickets/. For each,
   have 3 subagents score urgency. Only list tickets all 3 call urgent.
   ```
3. Approve the plan (**View raw script** if you want to read it first). It runs in the background.
4. To reuse it: type `/workflows`, select the run, press `s`, and save to `.claude/workflows/`. It becomes `/<name>` from then on.
5. Ready-made versions: `/code-review` for PRs and `/deep-research` for questions.

**Time:** 10 minutes for the first run.
