// Year in dots: 1 dot for each day of the year, the days gone filled, today ringed.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o, hidden: undefined })),
    quiet: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o, hidden: undefined })),
    round: (icon, label, action, args, o) => Button({ action, args, hidden: o?.hidden }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o, hidden: undefined })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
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
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const weekNumber = day => { const thursday = day - (partsOf(day).weekday + 6) % 7 + 3; return 1 + Math.floor((thursday - dayAt(partsOf(thursday).year, 1, 1)) / 7); };
const daysInMonth = (year, month) => partsOf(dayAt(year, month + 1, 0)).n;
const share = (part, whole) => (!(whole > 0) || !(part > 0) ? 0 : part >= whole ? 100 : Math.min(Math.max(Math.round(part / whole * 100), 1), 99));

const P = (light, dark) => ({ light, dark });
const S = system({ ground: P("#A5DDFE", "#012A3E"), well: P("#7DCFFE", "#003A54"), ink: P("#012333", "#E5F4FE"), gray: P("#012333BF", "#E5F4FEB8"), accent: P("#024E6E", "#85D2FE"), muted: P("#012333B8", "#E5F4FE9E") });
const { t, second, pair, box, root: base } = S;

// Today's place in its year: the index of today, days left with today, and the dots.
const yearOf = ctx => {
  const today = dayOf(ctx.now, ctx.timeZone), { year, month, n } = partsOf(today), first = dayAt(year, 1, 1), total = dayAt(year + 1, 1, 1) - first, at = today - first;
  return { today, year, month, n, total, at, left: total - at, gone: share(at, total), data: Array.from({ length: total }, (_, i) => (i <= at ? 1 : 0)) };
};

widget = {
  layout: 2,
  initialState: {},
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  render(ctx) {
    const f = ctx.family, y = yearOf(ctx), root = { ...base, align: "leading", spacing: 0 };
    const label = "Left in " + y.year, value = count(y.left, "day");
    const head = font => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: S.gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, minScale: 0.8 }));
    const dots = (columns, o = {}) => Dots({ data: y.data, columns, gap: 0.3, color: S.accent, today: y.at, label: (y.at + 1) + " of " + y.total + " days gone", maxWidth: "infinity", ...o });
    const goneLine = (font = 13) => second(y.gone + "% gone", font);

    if (f === "small") return VStack({ ...root, spacing: 8 }, head(28), Spacer({ minLength: 0 }), dots(30));
    if (f === "medium") return HStack({ ...root, align: "top", spacing: 16 },
      VStack({ align: "leading", spacing: 6, width: 110, maxHeight: "infinity" }, head(28), goneLine(15), Spacer({ minLength: 0 })),
      VStack({ ...FULL, frameAlign: "topTrailing" }, dots(24)));

    const monthLeft = daysInMonth(y.year, y.month) - y.n + 1;
    const fact = (value, words) => HStack({ spacing: 12, maxWidth: "infinity" }, t(value, 15, "semibold", { width: 80, frameAlign: "leading" }), second(words, 15, { maxWidth: "infinity", frameAlign: "leading" }));
    const facts = () => VStack({ align: "leading", spacing: 12, maxWidth: "infinity" },
      fact(count(monthLeft, "day"), "Left this month"), fact("Week " + weekNumber(y.today), "Of the year"), fact(y.gone + "%", "Of the year gone"));
    const top = HStack({ align: "top", spacing: 8 }, head(34), Spacer({ minLength: 0 }), VStack({ align: "trailing", spacing: 6 }, second("Day " + (y.at + 1) + " of " + y.total, 13), goneLine()));
    if (f === "extraWide") return HStack({ ...root, align: "top", spacing: 32 },
      VStack({ align: "leading", spacing: 24, ...FULL }, top, Spacer({ minLength: 0 }), box({ maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 }, padding: 16 }, facts())),
      VStack({ ...FULL }, dots(28)));
    if (f === "large") return VStack({ ...root, spacing: 16 }, top, dots(23), Spacer({ minLength: 0 }));
    return VStack({ ...root, spacing: 20 }, top, dots(20), Spacer({ minLength: 0 }), box({ maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 }, padding: 16 }, facts()));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const y = yearOf(ctx); return Gauge({ value: y.at + 1, max: y.total, valueLabel: String(y.left), label: "Days", style: "circularCapacity" }); },
    rectangular: ctx => { const y = yearOf(ctx); return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text("Left in " + y.year, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
      Text(count(y.left, "day"), { font: 15, lineLimit: 1, minScale: 0.6 }),
      Progress({ value: y.at + 1, total: y.total })); },
    inline: ctx => { const y = yearOf(ctx); return Text(count(y.left, "day") + " left in " + y.year); },
  },
};
