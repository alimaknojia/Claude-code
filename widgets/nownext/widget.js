// Now / Next: the time block you are in, how long is left, and what comes after, from a typed day plan.
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };

const P = (light, dark) => ({ light, dark });
const S = system({ ground: P("#99EBAA", "#042F12"), well: P("#7CDD93", "#0D401E"), ink: P("#04270F", "#E7F7E9"), gray: P("#04270FBF", "#E7F7E9B8"), accent: P("#005725", "#86DF9A"), muted: P("#04270FB8", "#E7F7E99E") });
const { t, second, pair, chip, root: base } = S;
const TRACK = { color: S.ink, opacity: 0.15 }, MIN = 60000;
const EXAMPLE = "9:00 Deep work, 11:00 Emails, 12:00 Lunch, 13:00 Meetings, 15:00 Admin, 17:00 Gym, 19:00 Free time, 22:00 End";

const at = (now, minutes) => { const d = new Date(now); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, minutes).getTime(); };
// "9:00 Deep work, 1pm Lunch, 22:00 End" -> blocks with a start and an end. "End" closes the day, else the last block runs to midnight.
const plan = ctx => {
  const typed = String(settingsOf(ctx).text ?? "").trim(), example = !typed, items = [];
  for (const part of (typed || EXAMPLE).split(/[,\n;]+/)) {
    const m = part.trim().match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a|p)?\s+(.+)$/i); if (!m) continue;
    let h = +m[1]; const min = +(m[2] ?? 0); if (h > 23 || min > 59) continue;
    if (m[3]) { if (h > 12 || h === 0) continue; h = h % 12 + (m[3][0].toLowerCase() === "p" ? 12 : 0); }
    items.push({ min: h * 60 + min, name: m[4].trim().slice(0, 40) });
  }
  items.sort((a, b) => a.min - b.min);
  const blocks = [];
  items.forEach((it, i) => { if (/^(end|done|stop|bed|bedtime)$/i.test(it.name)) return; const next = items[i + 1];
    const s = at(ctx.now, it.min), e = at(ctx.now, next ? next.min : 1440); if (e > s) blocks.push({ name: it.name, start: s, end: e }); });
  const cur = blocks.find(b => b.start <= ctx.now && ctx.now < b.end), up = blocks.filter(b => b.start > ctx.now);
  return { blocks, cur, up, example, first: blocks[0] };
};
const span = ms => { const m = Math.max(0, Math.ceil(ms / MIN)), h = Math.floor(m / 60), r = m % 60; return h ? (r ? h + "h " + r + "m" : h + "h") : r + "m"; };
const hm = (ctx, ms) => { const h12 = ctx.units?.hours !== 24; return formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", hourCycle: h12 ? "h12" : "h23", timeZone: ctx.timeZone }).format(new Date(ms)); };

widget = {
  layout: 2,
  settings: { text: { title: "Day plan", type: "text", default: "" } },
  initialState: {},
  refreshMinutes: 30,
  timeline(ctx) {
    const p = plan(ctx), first = Math.ceil((ctx.now + 1000) / (5 * MIN)) * 5 * MIN;
    const ats = [...p.blocks.flatMap(b => [b.start - 10 * MIN, b.start, b.end]), ...Array.from({ length: 30 }, (_, i) => first + i * 5 * MIN)].filter(x => x > ctx.now && x < ctx.now + 150 * MIN);
    return [...new Set(ats)].sort((x, y) => x - y).slice(0, 36).map(x => ({ at: x, state: {} }));
  },
  relevantNow(ctx) { return plan(ctx).blocks.some(b => b.start - 10 * MIN <= ctx.now && ctx.now < b.start + 5 * MIN); },
  render(ctx) {
    const f = ctx.family, p = plan(ctx), root = { ...base, align: "leading", spacing: 0 }, H = ctx.height;
    const lead = p.cur ?? p.up[0];
    if (!lead) return VStack({ ...root, align: "center" }, Spacer({ minLength: 0 }), Icon("moon-stars", { font: 34, style: "duotone", fill: S.well, color: S.accent, label: "Day done" }), Spacer({ minLength: 8, maxLength: 12 }),
      t(p.blocks.length ? (f === "small" ? "Plan done" : "Plan done for today") : "No plan yet", f === "small" ? 15 : 17, "semibold", { textAlign: "center", lineLimit: 2 }),
      second(p.first ? "Starts again " + hm(ctx, p.first.start + 86400000) : "Add it in Edit Widget", 13, { textAlign: "center", lineLimit: 2 }), Spacer({ minLength: 0 }));
    const kind = p.cur ? "Now" : "Next";
    const leftLine = p.cur ? span(p.cur.end - ctx.now) + " left" : "Starts in " + span(lead.start - ctx.now);
    // A row of the running order: its start time on a chip, the one of now solid.
    const row = (b, h, font) => { const on = b === p.cur;
      return HStack({ spacing: 12, height: h, maxWidth: "infinity" }, chip(hm(ctx, b.start), font, { width: font === 13 ? 84 : 96, height: font === 13 ? 36 : 32, textAlign: "center", ...(on ? {} : { background: S.well, color: S.ink }) }),
        font === 13 ? pair(b.name, on ? "Now · " + span(b.end - ctx.now) + " left" : "Until " + hm(ctx, b.end) + " · " + span(b.end - b.start), 13)
          : t(b.name, 15, on ? "bold" : "semibold", { maxWidth: "infinity", frameAlign: "leading" }),
        font === 13 ? null : second(span(b.end - b.start), 15)); };

    if (f === "small") return VStack(root, List({ id: "plan", spacing: 0 }, Header({ height: 32 }, t(p.example ? "Example" : "Today", 15, "semibold", { maxWidth: "infinity", frameAlign: "leading", minScale: 0.8 })),
      [lead, ...p.up.filter(b => b !== lead)].map(b => VStack({ align: "leading", spacing: 4, height: H - 72, maxWidth: "infinity" },
        second(b === p.cur ? "Now" : b === lead ? "Next" : "Later", 15), t(b.name, 17, "bold", { lineLimit: 2 }), Spacer({ minLength: 0 }),
        second(b === p.cur ? span(b.end - ctx.now) + " left" : hm(ctx, b.start), 15, { color: b === p.cur ? S.accent : S.gray })))));

    const header = p.example ? "Example plan" : kind + " · " + leftLine;
    if (f === "medium") return VStack(root, List({ id: "plan", spacing: 0 }, Header({ height: 32 }, t(header, 15, "semibold", { maxWidth: "infinity", frameAlign: "leading", minScale: 0.8 })),
      [lead, ...p.up.filter(b => b !== lead)].map(b => row(b, Math.floor((H - 72) / 2), 13))));

    // Large: the block of now as the hero, its bar, then the rest of the day.
    const nameFont = lead.name.length > 16 ? 20 : 28;
    const bar = ZStack({ align: "leading", height: 8, maxWidth: "infinity", clip: "capsule" }, Rectangle({ fill: TRACK }),
      p.cur ? Progress({ timerInterval: [p.cur.start, p.cur.end], tint: S.accent }) : Progress({ value: 0, total: 1, tint: S.accent }));
    const hero = VStack({ align: "leading", spacing: 6, height: 104, maxWidth: "infinity" },
      HStack({ maxWidth: "infinity" }, second(p.example ? kind + " · example plan" : kind), Spacer({ minLength: 0 }), t(leftLine, 15, "semibold", { color: S.accent })),
      t(lead.name, nameFont, "bold", { minScale: 0.8, accentable: true }), Spacer({ minLength: 0 }), bar, second(hm(ctx, lead.start) + " – " + hm(ctx, lead.end), 13));
    const rest = p.up.filter(b => b !== lead), big = f === "extraLarge";
    // Extra large adds the whole day as a ruler: each block as long as it lasts.
    const ruler = () => { const a = p.first.start, z = p.blocks[p.blocks.length - 1].end, w = ctx.width - 40 - 2 * (p.blocks.length - 1);
      return VStack({ align: "leading", spacing: 6, maxWidth: "infinity" }, t("Your day", 15, "semibold"),
        HStack({ spacing: 2, height: 12, label: p.blocks.filter(b => b.end <= ctx.now).length + " of " + p.blocks.length + " blocks done" }, p.blocks.map(b =>
          Capsule({ fill: b.end <= ctx.now ? S.accent : b === p.cur ? { color: S.accent, opacity: 0.5 } : TRACK, width: Math.max(4, w * (b.end - b.start) / (z - a)), height: 12 }))),
        HStack({ maxWidth: "infinity" }, second(hm(ctx, a), 13), Spacer({ minLength: 0 }), second(count(p.blocks.filter(b => b.end <= ctx.now).length, "block") + " done", 13), Spacer({ minLength: 0 }), second(hm(ctx, z), 13))); };
    const n = big ? 7 : 4, top = 104 + 16 + (big ? 70 + 16 : 0), rowH = Math.floor((H - 40 - top - 32) / n);
    const list = rest.length ? List({ id: "rest", spacing: 0 }, Header({ height: 32 }, t("Then", 15, "semibold", { maxWidth: "infinity", frameAlign: "leading" })), rest.map(b => row(b, rowH, 15)))
      : VStack({ ...FULL, align: "leading" }, Spacer({ minLength: 0 }), pair("Last block of the day", "Free after " + hm(ctx, lead.end)), Spacer({ minLength: 0 }));
    return VStack(root, hero, Spacer({ minLength: 16, maxLength: 16 }), big ? ruler() : null, big ? Spacer({ minLength: 16, maxLength: 16 }) : null, list);
  },
  lockScreen: {
    circular: ctx => { const p = plan(ctx), b = p.cur; return b ? Gauge({ value: (ctx.now - b.start) / (b.end - b.start), min: 0, max: 1, style: "circularCapacity", label: "Now", valueLabel: Math.ceil((b.end - ctx.now) / 3600000) > 1 ? Math.floor((b.end - ctx.now) / 3600000) + "h" : Math.ceil((b.end - ctx.now) / MIN) + "m" })
      : VStack({ spacing: 0 }, Icon(p.up[0] ? "clock" : "moon-stars", { font: 17, label: p.up[0] ? "Next block" : "Day done" }), Text(p.up[0] ? "Next" : "Done", { font: 13, lineLimit: 1 })); },
    rectangular: ctx => { const p = plan(ctx), lead = p.cur ?? p.up[0], next = p.cur ? p.up[0] : p.up[1];
      if (!lead) return VStack({ align: "leading", spacing: 2, maxWidth: "infinity", frameAlign: "leading" }, Text("Plan done", { font: 15, weight: "semibold" }), Text("for today", { font: 15, color: "secondary" }));
      return VStack({ align: "leading", spacing: 2, maxWidth: "infinity", frameAlign: "leading" },
        Text((p.cur ? "Now: " : "Next: ") + lead.name, { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(p.cur ? span(lead.end - ctx.now) + " left" : "at " + hm(ctx, lead.start), { font: 15, lineLimit: 1 }),
        Text(next ? "Then " + next.name : "Then free", { font: 15, lineLimit: 1, color: "secondary" })); },
    inline: ctx => { const p = plan(ctx); return Text(p.cur ? "Now: " + p.cur.name : p.up[0] ? "Next: " + p.up[0].name : "Plan done"); },
  },
};
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
