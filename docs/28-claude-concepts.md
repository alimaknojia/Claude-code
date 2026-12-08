# 28 Claude concepts (Simon Scrapes, Dec 5 2026)

Source: https://youtu.be/_QZPcKw8eRo — "28 Life-Changing Concepts to Use in Claude in 2027" (sponsored by Anthropic).

## A. Build things instead of buying them
1. **Build it instead of subscribing** — use the `reverse-engineer-anything` (REA) skill to tear down an app you pay for, separating what it saw from what it guessed, then rebuild. Pair with `rea-growth` to reverse engineer how a company got its customers (13 steps → 10 plays + a 14-day plan).
2. **Turn the weekly spreadsheet into a command** — a BBQ restaurant replaced inventory/costs/prep/scheduling/invoicing sheets with one shared app (30 h/week → 2 h). A 3-person agency made a command that writes weekly client ad reports (4 h → 45 min, 13 clients).
3. **Turn it into a desktop app** — "install as an app" gives a tool its own icon, window and menu-bar spot. Example: a disk-space viewer that freed space on a Mac mini.
4. **Build a throwaway tool** — one-off tools are now cheap. Example: iPads, phone and laptops used as microphones to locate a mystery beep in a house.
5. **Ask for HTML** — reports, explainers, dashboards as one browser file. A fractional CFO sends password-protected proposal pages within 24 h of a meeting.

## B. Let Claude look at the real thing (your machine, your hardware)
6. **Give it the real thing** — let Claude Code inspect the machine instead of describing it. Found a hidden crypto miner on a 112° Mac; removed 25 pre-installed apps from a smart TV. Rule: "don't remove anything until I say."
7. **Sweep a room for hidden cameras** — read-only prompt lists Wi-Fi devices, flags camera brands/video streams, listens for Bluetooth trackers, ranks by suspicion.
8. **Bring old hardware back to life** — wrote a working Mac driver for a printer that never had one. Make it explain each step before installing.
9. **Get deleted photos back** — recovered 52 of 53 photos from a formatted SD card.
10. **Make your Wi-Fi faster** — found channel overlap, a disabled setting and a laptop on the slow band; 90 → 292 Mbps. Have it run a speed test after each change.

## C. Turn piles of files into something useful
11. **Turn a messy folder into a database** — 2,000 photos + 1,000 clips catalogued with descriptions, searchable by meaning ("every photo of the blue jacket"). Test on 20 files first.
12. **Turn hours of audio into a playbook** — 83 podcast episodes (40 h) → one job-hunting playbook. Business version: sales calls → every objection + the answer that worked.
13. **Hand it your life admin** — built a 5-generation family tree from one birth record, with a sourced facts file per line.
14. **See your furniture in your next home** — floor plan with no measurements + house paperwork + furniture receipts → walkable 3D model with your furniture.

## D. Customise Claude Code itself
15. **Mods** — describe a panel/button and Claude builds it into its own UI (e.g. reminders above the prompt, today's client + to-dos beside the chat).
16. **Claude's own editable docs** — a doc at a link that you, your team and Claude edit together, with comments and export (e.g. to Google Docs). Example: weekly pipeline report → 5 leadership slides.
17. **Design before you build** — Claude Design boards + a reusable design system; now invokable with `/design`.
18. **Talk instead of typing** — `/voice`, hold space, ramble; Claude pulls the brief out.
19. **Deep links in your SOPs** — a link that opens Claude Code in the right folder with the prompt pre-typed; one-click hand-off to a colleague.

## E. Let it run without you (autonomy)
20. **Leave it running overnight** — `/output-style` → *proactive* (brief it on which decisions it may make alone), plus "auto-continue when limits reset".
21. **Let it check its own work** — auto-verify for sites/tools; otherwise tell it what to check before saying "done" (2–3× better results, per a Claude Code creator).
22. **Let it use your other apps** (Mac only) — tries connectors → app commands → browser → clicking the screen, in that order.
23. **/ship** — commits, pushes, reviews, then watches GitHub; pushes fixes itself when a check fails. You still press merge.

## F. Check up on it
24. **/insights** — report on your last 200 sessions: what you worked on, what went wrong, unused features. Turn each "friction" item into a CLAUDE.md line or a skill.
25. **/usage** — shows which skill, plugin or connector eats your limits; press F to fix.

## G. Community skills
26. **last30days** — researches what people said about a topic in the last 30 days, ranked by real engagement, with sources.
27. **marketingskills** — free library: copywriting, landing pages, SEO, email, ads… One user's programmatic-SEO run fixed 440 location pages getting 0.13 clicks/page/month.
28. **find-skills** — ask for a job, it searches and installs a matching skill (check author, freshness and the SKILL.md first; be careful with skills that ship a `scripts/` folder).

## Installed in this repo (`.claude/skills/`)
| Skill | From | Extra setup needed |
|---|---|---|
| reverse-engineer-anything | github.com/morluto/rea | The skill is instructions only. Full power needs the REA MCP server (`rea setup`, see repo README). |
| rea-growth | github.com/superdesigndev/treg | Needs the `treg` CLI + account (https://treg.to/llms.txt). Paid data calls, default cap $3/run. |
| last30days | github.com/mvanhorn/last30days-skill | Works keyless; better with optional API keys (ScrapeCreators, X, etc.). Demo assets left out. |
| find-skills | github.com/vercel-labs/skills | Uses `npx skills`. |
| 53 marketing skills | github.com/coreyhaines31/marketingskills | None. |
