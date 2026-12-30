// Day Left: the time left in your waking day, as a bar from wake time to bedtime.
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const share = (part, whole) => (!(whole > 0) || !(part > 0) ? 0 : part >= whole ? 100 : Math.min(Math.max(Math.round(part / whole * 100), 1), 99));

const P = (light, dark) => ({ light, dark });
const S = system({ ground: P("#FFFFFF", "#1C1C1E"), well: P("#F2F2F7", "#2C2C2E"), ink: P("#1C1C1E", "#F2F2F7"), gray: P("#1C1C1EB3", "#F2F2F7B3"), accent: P("#2F6FEB", "#6E9BF5"), muted: P("#1C1C1E9E", "#F2F2F78C") });
const { t, second, box, root: base } = S;
const TRACK = { color: S.ink, opacity: 0.15 }, MIN = 60000, HOUR = 3600000;

// "7", "7:30", "7am", "11 pm", "23:00" -> minutes after midnight
const minutesOf = (text, fallback) => {
  const m = String(text ?? "").trim().toLowerCase().match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a|p)?$/);
  if (!m) return fallback;
  let h = +m[1]; const min = +(m[2] ?? 0);
  if (h > 24 || min > 59) return fallback;
  if (m[3]) { if (h > 12 || h === 0) return fallback; h = h % 12 + (m[3][0] === "p" ? 12 : 0); }
  return Math.min(h * 60 + min, 1440);
};
const at = (now, shift, minutes) => { const d = new Date(now); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + shift, 0, minutes).getTime(); };
const view = ctx => {
  const s = settingsOf(ctx), a = minutesOf(s.dayStart, 420); let b = minutesOf(s.dayEnd, 1380); if (b <= a) b += 1440;
  const now = ctx.now; let start = at(now, 0, a), end = at(now, 0, b);
  if (now < start && at(now, -1, b) > now) { start = at(now, -1, a); end = at(now, -1, b); }
  const phase = now < start ? "before" : now >= end ? "after" : "on", len = end - start;
  const gone = phase === "on" ? now - start : phase === "after" ? len : 0;
  return { start, end, len, phase, gone, left: len - gone, k: gone / len, next: phase === "after" ? at(now, 1, a) : start };
};
const span = ms => { const m = Math.max(0, Math.ceil(ms / MIN)), h = Math.floor(m / 60), r = m % 60; return h ? (r ? h + "h " + r + "m" : h + "h") : r + "m"; };
const hm = (ctx, ms) => { const h12 = ctx.units?.hours !== 24, d = new Date(ms);
  return formatOf(ctx.locale, { hour: "numeric", ...(h12 && d.getMinutes() === 0 ? {} : { minute: "2-digit" }), hourCycle: h12 ? "h12" : "h23", timeZone: ctx.timeZone }).format(d); };
// The day split into its parts, by the clock where it can be.
const partsOf = v => {
  const noon = at(v.start, 0, 720), five = at(v.start, 0, 1020);
  let parts = [["Morning", v.start, Math.min(noon, v.end)], ["Afternoon", Math.max(noon, v.start), Math.min(five, v.end)], ["Evening", Math.max(five, v.start), v.end]].filter(([, a, b]) => b - a >= 30 * MIN);
  if (parts.length < 3) { const third = v.len / 3; parts = ["Early", "Middle", "Late"].map((n, i) => [n, v.start + i * third, v.start + (i + 1) * third]); }
  return parts;
};

widget = {
  layout: 2,
  settings: {
    dayStart: { title: "Day starts at", type: "text", default: "7:00" },
    dayEnd: { title: "Day ends at", type: "text", default: "23:00" },
  },
  initialState: {},
  refreshMinutes: 60,
  timeline(ctx) {
    const v = view(ctx), first = Math.ceil((ctx.now + 1000) / (5 * MIN)) * 5 * MIN;
    const ats = [...Array.from({ length: 60 }, (_, i) => first + i * 5 * MIN), v.start, v.end, v.next].filter(x => x > ctx.now);
    return [...new Set(ats)].sort((x, y) => x - y).slice(0, 60).map(x => ({ at: x, state: {} }));
  },
  render(ctx) {
    const f = ctx.family, v = view(ctx), W = ctx.width - 40, root = { ...base, align: "leading", spacing: 0 };
    const label = v.phase === "on" ? "Left today" : v.phase === "before" ? "Day ahead" : "Day is over";
    const value = v.phase === "after" ? "Done" : span(v.left);
    const foot = v.phase === "after" ? "Starts " + hm(ctx, v.next) : v.phase === "before" ? "Starts " + hm(ctx, v.start) : "Ends " + hm(ctx, v.end);
    const pct = share(v.gone, v.len) + "% gone";
    const bar = (w, h) => ZStack({ align: "leading", width: w, height: h, clip: "capsule", label: pct }, Rectangle({ fill: TRACK }), Rectangle({ fill: S.accent, width: Math.max(0, Math.min(1, v.k)) * w }));
    const ends = HStack({ spacing: 8, maxWidth: "infinity" }, second(hm(ctx, v.start), 13), Spacer({ minLength: 0 }), second(pct, 13), Spacer({ minLength: 0 }), second(hm(ctx, v.end), 13));
    const hero = font => VStack({ align: "leading", spacing: 2 }, second(label), t(value, font, "bold", { contentTransition: "numericText", accentable: true, minScale: 0.7 }));

    if (f === "small") return VStack(root, hero(28), Spacer({ minLength: 6 }), bar(W, 10), Spacer({ minLength: 6 }), second(foot, 13, { color: S.muted }));
    const head = HStack({ align: "top", spacing: 8, maxWidth: "infinity" }, hero(34), Spacer({ minLength: 0 }), VStack({ align: "trailing", spacing: 6 }, second("Bedtime"), t(hm(ctx, v.end), 17, "semibold")));
    if (f === "medium") return VStack(root, head, Spacer({ minLength: 8 }), bar(W, 10), Spacer({ minLength: 6 }), ends);

    // Large: the parts of the day as rows, each with what is left in it.
    const row = ([name, a, b]) => { const done = ctx.now >= b, now = ctx.now >= a && !done;
      return HStack({ spacing: 12, height: 56, maxWidth: "infinity" },
        Circle({ fill: done ? S.accent : now ? { color: S.accent, opacity: 0.45 } : TRACK, width: 12, height: 12 }),
        VStack({ align: "leading", spacing: 6, maxWidth: "infinity", frameAlign: "leading" }, t(name, 15, "semibold"), second(hm(ctx, a) + " – " + hm(ctx, b), 15)),
        t(done ? "Done" : now ? span(b - ctx.now) + " left" : span(b - a), 15, now ? "semibold" : "regular", { color: done ? S.muted : now ? S.accent : S.ink })); };
    const rows = VStack({ spacing: 0, maxWidth: "infinity" }, partsOf(v).map(row));
    if (f !== "extraLarge") return VStack(root, head, Spacer({ minLength: 12 }), bar(W, 12), Spacer({ minLength: 6 }), ends, Spacer({ minLength: 16 }), rows);
    // Extra large adds the waking hours, 1 dot for each.
    const hours = Math.ceil(v.len / HOUR), past = Math.floor(v.gone / HOUR);
    const dots = Dots({ data: Array.from({ length: hours }, (_, i) => i < past ? 1 : i === past && v.phase === "on" ? 0.45 : 0), columns: 8, gap: 0.35, color: S.accent, today: v.phase === "on" ? past : undefined, maxWidth: "infinity", label: count(past, "hour") + " gone" });
    return VStack(root, head, Spacer({ minLength: 12 }), bar(W, 12), Spacer({ minLength: 6 }), ends, Spacer({ minLength: 16 }), rows, Spacer({ minLength: 16 }),
      box({ spacing: 10, padding: 16, maxWidth: "infinity", cornerRadius: "concentric" }, HStack({ maxWidth: "infinity" }, t("Waking hours", 15, "semibold"), Spacer({ minLength: 0 }), second(Math.min(past, hours) + " of " + hours + " gone")), dots));
  },
  lockScreen: {
    circular: ctx => { const v = view(ctx); return Gauge({ value: 1 - Math.min(1, v.k), min: 0, max: 1, style: "circularCapacity", label: "Day", valueLabel: v.phase === "after" ? "0h" : Math.floor(v.left / HOUR) + "h" }); },
    rectangular: ctx => { const v = view(ctx); return VStack({ align: "leading", spacing: 2, maxWidth: "infinity", frameAlign: "leading" },
      Text("Day left", { font: 15, weight: "semibold", lineLimit: 1 }), Text(v.phase === "after" ? "Day is over" : span(v.left) + " left", { font: 15, lineLimit: 1 }), Progress({ value: Math.min(1, v.k), total: 1 })); },
    inline: ctx => { const v = view(ctx); return Text(v.phase === "after" ? "Day is over" : span(v.left) + " left today"); },
  },
};
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
