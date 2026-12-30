// Wins Today: tap +1 for each win, toward a daily goal, with the week as bars.
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o, hidden: undefined })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const P = (light, dark) => ({ light, dark });
const S = system({ ground: P("#FFFFFF", "#1C1C1E"), well: P("#F2F2F7", "#2C2C2E"), ink: P("#1C1C1E", "#F2F2F7"), gray: P("#1C1C1EB3", "#F2F2F7B3"), accent: P("#1C8A4F", "#3DD68C"), muted: P("#1C1C1E9E", "#F2F2F78C") });
const { t, second, main, root: base } = S;
const TRACK = { color: S.ink, opacity: 0.15 };

const view = ctx => { const today = dayOf(ctx.now, ctx.timeZone), goal = Math.max(1, Math.round(+settingsOf(ctx).dailyGoal || 5)), n = ctx.state.log[today] ?? 0;
  return { today, goal, n, of: d => ctx.state.log[d] ?? 0, line: n >= goal ? "Goal met" : (goal - n) + " to your goal of " + goal }; };

widget = {
  layout: 2,
  settings: { dailyGoal: { title: "Daily goal", type: "number", min: 1, max: 30, step: 1, default: 5 } },
  initialState: { log: {} },   // day number -> wins that day
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    add(ctx) { const s = ctx.state, today = dayOf(ctx.now, ctx.timeZone); s.log[today] = (s.log[today] ?? 0) + 1; for (const k of Object.keys(s.log)) if (+k < today - 60) delete s.log[k]; },
    undo(ctx) { const s = ctx.state, today = dayOf(ctx.now, ctx.timeZone); if (s.log[today] > 1) s.log[today]--; else delete s.log[today]; },
  },
  render(ctx) {
    const f = ctx.family, v = view(ctx), root = { ...base, align: "leading", spacing: 0 }, W = ctx.width - 40;
    const num = font => t(v.n, font, "bold", { contentTransition: "numericText", accentable: true });
    const trophy = size => Icon("trophy", { font: size, style: "duotone", color: S.accent, fill: { color: S.accent, opacity: v.n >= v.goal ? 0.6 : 0.2 }, label: v.n >= v.goal ? "Goal met" : "Trophy" });
    const add = (o = {}) => main("+1 win", "add", undefined, { maxWidth: "infinity", ...o });
    const undo = d => Button({ action: "undo", hidden: v.n === 0 }, Icon("arrow-bend-up-left", { label: "Undo", font: 17, weight: "semibold", color: S.ink, width: d, height: d, border: { color: { color: S.ink, opacity: 0.2 }, width: 1 }, clip: "circle" }));
    const buttons = (h, o = {}) => HStack({ spacing: 8, maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 }, ...o }, add({ height: h }), undo(h));
    // The week: a column for each day, a bar as tall as its wins, a dot on the base line for a day with none.
    const week = (w, h) => { const days = daysFrom(v.today - 6, 7), top = Math.max(v.goal, ...days.map(v.of));
      return ZStack({ width: w, label: count(days.reduce((a, d) => a + v.of(d), 0), "win") + " in the last 7 days" }, HStack({ align: "bottom", spacing: 0, width: w }, days.map(d => VStack({ spacing: 4, maxWidth: "infinity" },
        ZStack({ align: "bottom", width: 12, height: h }, Capsule({ fill: v.of(d) > 0 ? S.accent : TRACK, width: 12, height: Math.max(12, h * v.of(d) / top) })),
        t(sayDay(d, ctx.locale, { weekday: "narrow" }), 13, d === v.today ? "bold" : "regular", { color: d === v.today ? S.ink : S.gray }))))); };

    if (f === "small") return VStack(root, HStack({ align: "top", spacing: 0, maxWidth: "infinity" }, VStack({ align: "leading", spacing: 2 }, second("Wins today"), num(v.n < 100 ? 48 : 34)), Spacer({ minLength: 0 }), trophy(28)),
      Spacer({ minLength: 4 }), buttons(40));
    if (f === "medium") return HStack({ ...root, spacing: 16, align: "top" },
      VStack({ align: "leading", spacing: 2, width: 120, maxHeight: "infinity" }, second("Wins today"), HStack({ spacing: 8 }, num(v.n < 100 ? 48 : 34), trophy(34)), Spacer({ minLength: 0 }), second(v.line, 13, { lineLimit: 2 })),
      VStack({ spacing: 0, maxWidth: "infinity", maxHeight: "infinity" }, week(166, 40), Spacer({ minLength: 8 }), buttons(40, { margin: { trailing: -4, bottom: -4 } })));

    // Large: the count and its goal bar, then the week, then the buttons.
    const goalBar = ZStack({ align: "leading", width: W, height: 10, clip: "capsule", label: v.n + " of " + v.goal }, Rectangle({ fill: TRACK }), Rectangle({ fill: S.accent, width: W * Math.min(1, v.n / v.goal) }));
    const head = HStack({ align: "top", spacing: 8, maxWidth: "infinity" }, VStack({ align: "leading", spacing: 2 }, second("Wins today"), num(48), second(v.line, 15)), Spacer({ minLength: 0 }), trophy(48));
    const weekBlock = VStack({ align: "leading", spacing: 10, maxWidth: "infinity" }, HStack({ maxWidth: "infinity" }, t("Last 7 days", 15, "semibold"), Spacer({ minLength: 0 }), second(count(daysFrom(v.today - 6, 7).reduce((a, d) => a + v.of(d), 0), "win"))), week(W, 56));
    if (f !== "extraLarge") return VStack(root, head, Spacer({ minLength: 12 }), goalBar, Spacer({ minLength: 16 }), weekBlock, Spacer({ minLength: 16 }), buttons(44));
    // Extra large adds 4 weeks of dots, each as strong as its share of the goal.
    const month = daysFrom(v.today - 27, 28), best = Math.max(...month.map(v.of)), full = month.filter(d => v.of(d) >= v.goal).length;
    const monthBlock = VStack({ align: "leading", spacing: 10, maxWidth: "infinity" }, HStack({ maxWidth: "infinity" }, t("Last 4 weeks", 15, "semibold"), Spacer({ minLength: 0 }), second(count(full, "goal day"))),
      Dots({ data: month.map(d => Math.min(1, v.of(d) / v.goal)), columns: 14, gap: 0.35, color: S.accent, today: 27, maxWidth: "infinity", label: count(full, "day") + " at the goal in 4 weeks" }),
      second(best ? "Best day: " + count(best, "win") : "Your first win starts the chart", 13));
    return VStack(root, head, Spacer({ minLength: 12 }), goalBar, Spacer({ minLength: 16 }), weekBlock, Spacer({ minLength: 16 }), monthBlock, Spacer({ minLength: 16 }), buttons(44));
  },
  lockScreen: {
    circular: ctx => { const v = view(ctx); return Gauge({ value: Math.min(v.n, v.goal), min: 0, max: v.goal, style: "circularCapacity", label: "Wins", valueLabel: String(v.n) }); },
    rectangular: ctx => { const v = view(ctx); return VStack({ align: "leading", spacing: 2, maxWidth: "infinity", frameAlign: "leading" },
      Text("Wins today", { font: 15, weight: "semibold", lineLimit: 1 }), Text(v.n + " of " + v.goal, { font: 15, lineLimit: 1 }), Progress({ value: Math.min(v.n, v.goal), total: v.goal })); },
    inline: ctx => Text(count(view(ctx).n, "win") + " today"),
  },
  control: ctx => { const v = view(ctx); return { title: "Add a win", value: count(v.n, "win") + " today", icon: "plus", action: "add" }; },
};
