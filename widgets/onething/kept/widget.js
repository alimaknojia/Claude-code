// One Big Thing: today's single most important task, a Done stamp, and the days it got done.
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o, hidden: undefined })),
    quiet: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o, hidden: undefined })),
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
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const streak = (markOf, today) => { if (markOf(today) === false) return 0; let n = 0; for (let day = markOf(today) ? today : today - 1; markOf(day) && n < 3660; day--) n++; return n; };

const P = (light, dark) => ({ light, dark });
const S = system({ ground: P("#A5DDFE", "#012A3E"), well: P("#7DCFFE", "#003A54"), ink: P("#012333", "#E5F4FE"), gray: P("#012333BF", "#E5F4FEB8"), accent: P("#024E6E", "#85D2FE"), muted: P("#012333B8", "#E5F4FE9E") });
const { t, second, main, quiet, root: base } = S;
const LEFT = { maxWidth: "infinity", frameAlign: "leading" }, WIDE = { maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } }, FAINT = { color: S.ink, opacity: 0.15 };

// What every size shares: the task, today, the log and the streak.
const stateOf = ctx => {
  const today = dayOf(ctx.now, ctx.timeZone), log = ctx.state.log ?? {}, markOf = day => (log[day] ? true : undefined);
  const task = String(settingsOf(ctx).title ?? "").trim();
  return { today, log, markOf, task, done: !!log[today], run: streak(markOf, today) };
};

widget = {
  layout: 2,
  settings: { title: { title: "Your one big thing", type: "text", default: "" } },
  initialState: { log: {} },   // a day number for each day that got done
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    done(ctx) { const today = dayOf(ctx.now, ctx.timeZone), log = { ...(ctx.state.log ?? {}) }; log[today] = true;
      for (const k of Object.keys(log)) if (+k < today - 60) delete log[k];   // keep 2 months
      ctx.state.log = log; },
    undo(ctx) { const today = dayOf(ctx.now, ctx.timeZone), log = { ...(ctx.state.log ?? {}) }; delete log[today]; ctx.state.log = log; },
  },
  render(ctx) {
    const f = ctx.family, s = stateOf(ctx), root = { ...base, align: "leading", spacing: 0 };
    const label = t("One big thing", 15, "regular", { color: S.gray });
    const task = (font, lines) => t(s.task || "Choose your one thing", font, "bold", { lineLimit: lines, minScale: 13 / font, color: s.task ? S.ink : S.gray, privacy: !!s.task, accentable: true, ...LEFT, frameAlign: "topLeading" });
    const runLine = font => second(s.run ? count(s.run, "day") + " in a row" : "Start your streak", font);
    // The motif: a round stamp that lands on the day when it is done.
    const stamp = (d, show = s.done) => !s.done ? Circle({ fill: FAINT, width: d, height: d, hidden: !show, label: "Not done yet" }) : ZStack({ width: d, height: d, rotation: -12, label: "Done today" },
      Circle({ stroke: S.accent, lineWidth: Math.max(3, d / 20), width: d, height: d }),
      d > 80 ? VStack({ spacing: 0 }, Icon("check", { font: 28, weight: "bold", color: S.accent }), t("Done", 17, "bold", { color: S.accent })) : Icon("check", { font: 20, weight: "bold", color: S.accent }));
    const act = (o = {}) => s.done ? quiet("Undo", "undo", undefined, { ...o }) : main("Done", "done", undefined, { ...o });
    const week = (size, labels) => ZStack({ maxWidth: "infinity", label: weekOf(s.today, 0).filter(d => s.log[d]).length + " of 7 days done this week" }, HStack({ spacing: 0, maxWidth: "infinity" }, weekOf(s.today, 0).map(day =>
      VStack({ spacing: 6, maxWidth: "infinity" }, labels ? second(sayDay(day, ctx.locale, { weekday: "narrow" }), 13) : null,
        Circle({ fill: s.log[day] ? S.accent : FAINT, width: size, height: size, border: day === s.today ? { color: S.ink, width: 2 } : undefined })))));

    if (f === "small") return VStack(root, label, Spacer({ minLength: 4, maxHeight: 4 }), task(17, 3), Spacer({ minLength: 4 }),
      ZStack({ align: "bottomTrailing", height: 40, maxWidth: "infinity" }, s.done ? HStack({ spacing: 0, maxWidth: "infinity" }, act(), Spacer({ minLength: 0 }), stamp(40)) : act({ height: 36, ...WIDE })));

    if (f === "medium") return HStack({ ...root, align: "top", spacing: 16 },
      VStack({ align: "leading", spacing: 4, ...FULL }, label, task(20, 3), Spacer({ minLength: 0 }), runLine(13)),
      VStack({ spacing: 8, width: 96, maxHeight: "infinity" }, ZStack({ ...FULL }, stamp(64, true)), act({ maxWidth: "infinity" })));

    const xl = f === "extraLarge", wide = f === "extraWide";
    const top = VStack({ align: "leading", spacing: 6, maxWidth: "infinity" }, HStack({ spacing: 8, maxWidth: "infinity" }, label, Spacer({ minLength: 0 }), runLine(15)),
      ZStack({ align: "topTrailing", height: 150, maxWidth: "infinity" }, VStack({ padding: { trailing: s.done ? 96 : 0 }, ...FULL }, task(28, 4)), stamp(110)));
    const month = (columns = 14) => { const first = s.today - 27, n = daysFrom(first, 28).filter(d => s.log[d]).length;
      return VStack({ align: "leading", spacing: 10, maxWidth: "infinity" }, t(n + " of the last 28 days done", 15, "semibold"),
        Dots({ data: daysFrom(first, 28).map(d => (s.log[d] ? 1 : 0)), columns, gap: 0.3, color: S.accent, today: 27, label: n + " of the last 28 days done", maxWidth: "infinity" })); };
    if (wide) return HStack({ ...root, align: "top", spacing: 32 },
      VStack({ align: "leading", spacing: 16, ...FULL }, top, week(24, true), Spacer({ minLength: 0 }), act({ height: 44, ...WIDE })),
      VStack({ align: "leading", spacing: 24, ...FULL }, month(7), Spacer({ minLength: 0 })));
    return VStack(root, top, Spacer({ minLength: 16 }), week(xl ? 32 : 24, true), Spacer({ minLength: 16 }), xl ? month() : null, xl ? Spacer({ minLength: 16 }) : null, act({ height: 44, ...WIDE }));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const s = stateOf(ctx); return VStack({ spacing: 0 }, Icon(s.done ? "check-circle" : "target", { font: 20, style: s.done ? "fill" : "regular", label: s.done ? "Done today" : "Not done yet" }), Text(s.done ? "Done" : "Today", { font: 13, lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const s = stateOf(ctx); return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text("One big thing", { font: 15, weight: "semibold", lineLimit: 1 }),
      Text(s.task || "Choose your one thing", { font: 15, lineLimit: 1, minScale: 0.6, privacy: !!s.task }),
      Text(s.done ? "Done today" : "Not done yet", { font: 15, lineLimit: 1, color: "secondary" })); },
    inline: ctx => { const s = stateOf(ctx); return Text(s.done ? "Big thing done" : "Big thing: not done"); },
  },
  control: ctx => { const s = stateOf(ctx); return { title: "Mark done", value: s.done ? "Done today" : "Not done", icon: "check", action: "done" }; },
};
