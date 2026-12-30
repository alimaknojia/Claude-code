// Week in 7 Dots: this week as 7 stops on a line, the days gone filled, today ringed.
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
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
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);

const P = (light, dark) => ({ light, dark });
const S = system({ ground: P("#2046B4", "#132D77"), well: P("#173796", "#0B1F5B"), ink: P("#FFFFFF", "#FFFFFF"), gray: P("#FFFFFFC7", "#FFFFFFB8"), accent: P("#F6DA6F", "#F6DA6F"), muted: P("#FFFFFFBF", "#FFFFFF9E") });
const { t, second, root: base } = S;
const TRACK = P("#5874C7", "#4E6199");   // the ink at 25%, as 1 solid color

const view = ctx => { const today = dayOf(ctx.now, ctx.timeZone), first = settingsOf(ctx).weekStartsOn === "Monday" ? 1 : 0, days = weekOf(today, first), i = today - days[0];
  return { today, days, i, left: 7 - i, range: sayDay(days[0], ctx.locale, { month: "short", day: "numeric" }) + " – " + sayDay(days[6], ctx.locale, { month: "short", day: "numeric" }) }; };
// A stop: a day gone is solid, today is a ring with a dot, a day to come is the faint track.
const stop = (d, day, today) => day < today ? Circle({ fill: S.accent, width: d, height: d })
  : day === today ? ZStack({ width: d, height: d }, Circle({ stroke: S.accent, lineWidth: Math.max(2, d / 6), width: d - d / 6, height: d - d / 6 }), Circle({ fill: S.accent, width: d * 0.4, height: d * 0.4 }))
  : Circle({ fill: TRACK, width: d, height: d });

widget = {
  layout: 2,
  settings: { weekStartsOn: { title: "Week starts on", type: "list", choices: ["Sunday", "Monday"], default: "Sunday" } },
  initialState: {},
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  render(ctx) {
    const f = ctx.family, v = view(ctx), W = ctx.width - 40, root = { ...base, design: "rounded", align: "leading", spacing: 0 };
    const hero = font => VStack({ align: "leading", spacing: 2 }, second(f === "small" ? "This week" : "Left this week"), t(count(v.left, "day"), font, "bold", { contentTransition: "numericText", accentable: true }));
    // The line: 7 stops across the width, the part gone in the accent, weekday letters under.
    const line = (w, d, letters = true) => { const cw = w / 7;
      return VStack({ spacing: 6, width: w, label: v.i + " of 7 days gone" }, ZStack({ width: w, height: d },
        ZStack({ align: "leading", width: w - cw, height: Math.max(4, d / 5) }, Capsule({ fill: TRACK }), Capsule({ fill: S.accent, width: v.i * cw, hidden: v.i === 0 })),
        HStack({ spacing: 0, width: w }, v.days.map(day => ZStack({ width: cw, height: d }, stop(d, day, v.today))))),
        letters ? HStack({ spacing: 0, width: w }, v.days.map(day => t(sayDay(day, ctx.locale, { weekday: "narrow" }), 13, day === v.today ? "bold" : "regular", { color: day === v.today ? S.accent : S.gray, width: cw, textAlign: "center" }))) : null); };

    if (f === "small") return VStack(root, hero(28), Spacer({ minLength: 6 }), line(W, 14, false));
    const head = HStack({ align: "top", spacing: 8, maxWidth: "infinity" }, hero(34), Spacer({ minLength: 0 }), VStack({ align: "trailing", spacing: 6 }, second(v.range), t("Today " + sayDay(v.today, ctx.locale, { weekday: "short" }), 15, "semibold")));
    if (f === "medium") return VStack(root, head, Spacer({ minLength: 8 }), line(W, 26));

    // Large: the line runs down the side, 1 row for each day.
    const pitch = 34, seg = (on, hidden) => Rectangle({ fill: on ? S.accent : TRACK, width: 4, maxHeight: "infinity", opacity: hidden ? 0 : 1 });
    const row = (day, k) => HStack({ spacing: 12, height: pitch, maxWidth: "infinity" },
      ZStack({ width: 22, height: pitch }, VStack({ spacing: 0, height: pitch }, seg(day <= v.today, k === 0), seg(day < v.today, k === 6)), stop(day === v.today ? 18 : 14, day, v.today)),
      t(sayDay(day, ctx.locale, { weekday: "long" }), 15, day === v.today ? "bold" : "regular", { color: day < v.today ? S.muted : S.ink, maxWidth: "infinity", frameAlign: "leading" }),
      t(day === v.today ? "Today" : sayDay(day, ctx.locale, { month: "short", day: "numeric" }), 15, day === v.today ? "bold" : "regular", { color: day === v.today ? S.accent : S.gray }));
    const days = VStack({ spacing: 0, maxWidth: "infinity" }, v.days.map(row));
    if (f !== "extraLarge") return VStack(root, head, Spacer({ minLength: 16 }), days);
    // Extra large adds a wider frame: the 2 weeks before and the 2 after, a dot for each day.
    const weeks = [-14, -7, 0, 7, 14].map(o => daysFrom(v.days[0] + o, 7));
    const wide = VStack({ align: "leading", spacing: 8, maxWidth: "infinity" }, HStack({ maxWidth: "infinity" }, t("5 weeks", 15, "semibold"), Spacer({ minLength: 0 }), second("Week of " + sayDay(v.days[0], ctx.locale, { month: "short", day: "numeric" }))),
      weeks.map(w => HStack({ spacing: 0, maxWidth: "infinity", label: "Week of " + sayDay(w[0], ctx.locale, { month: "long", day: "numeric" }) },
        second(sayDay(w[0], ctx.locale, { month: "short", day: "numeric" }), 13, { width: 64, color: w[0] === v.days[0] ? S.accent : S.gray }),
        HStack({ spacing: 0, maxWidth: "infinity" }, w.map(day => ZStack({ maxWidth: "infinity", height: 18 }, stop(12, day, v.today)))))));
    return VStack(root, head, Spacer({ minLength: 16 }), days, Spacer({ minLength: 16 }), wide);
  },
  lockScreen: {
    circular: ctx => { const v = view(ctx); return Gauge({ value: v.i, min: 0, max: 7, style: "circularCapacity", label: "Week", valueLabel: String(v.left) }); },
    rectangular: ctx => { const v = view(ctx); return VStack({ align: "leading", spacing: 4, maxWidth: "infinity", frameAlign: "leading" },
      Text(count(v.left, "day") + " left", { font: 15, weight: "semibold", lineLimit: 1 }), Text("This week", { font: 15, lineLimit: 1, color: "secondary" }),
      HStack({ spacing: 6, label: v.i + " of 7 days gone" }, v.days.map(day => day < v.today ? Circle({ fill: "primary", width: 10, height: 10 }) : Circle({ stroke: "primary", lineWidth: day === v.today ? 3 : 1.5, width: 10, height: 10 })))); },
    inline: ctx => Text(count(view(ctx).left, "day") + " left this week"),
  },
};
