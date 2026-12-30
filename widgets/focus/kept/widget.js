// Focus timer: focus sessions and breaks on a ring, with the sessions done today.
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o, hidden: undefined })),
    round: (icon, label, action, args, o) => Button({ action, args, hidden: o?.hidden }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o, hidden: undefined })),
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
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);

const P = (light, dark) => ({ light, dark });
const S = system({ ground: P("#E0C8FE", "#2E1C41"), well: P("#D5B2FF", "#3F2956"), ink: P("#261736", "#F5EEFF"), gray: P("#261736BF", "#F5EEFFB8"), accent: P("#5D258B", "#D7B6FF"), muted: P("#261736B8", "#F5EEFF9E") });
const { t, second, main, round, box, root: base } = S;
const FAINT = { color: S.ink, opacity: 0.15 }, LEFT = { maxWidth: "infinity", frameAlign: "leading" }, WIDE = { maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } };
const GOAL = 4;   // marks shown for a day; more sessions still count

const lengths = ctx => { const s = settingsOf(ctx); return { focus: Math.min(55, Math.max(1, +s.focusLength || 25)) * 60000, rest: Math.max(1, +s.breakLength || 5) * 60000 }; };
// When a run has ended, the session counts and the break waits. Actions call this first.
const settle = ctx => { const s = ctx.state;
  if (s.end && s.end <= ctx.now) { if (s.mode === "focus") { const day = dayOf(s.end, ctx.timeZone); s.log = { ...s.log, [day]: (s.log[day] ?? 0) + 1 }; s.mode = "break"; } else s.mode = "focus"; s.end = 0; s.left = 0; s.just = true; }
  const today = dayOf(ctx.now, ctx.timeZone); for (const k of Object.keys(s.log)) if (+k < today - 30) delete s.log[k]; };
// What every size shares, worked out without changing the state.
const view = ctx => {
  const s = ctx.state, L = lengths(ctx), today = dayOf(ctx.now, ctx.timeZone), ended = s.end && s.end <= ctx.now;
  const mode = ended ? (s.mode === "focus" ? "break" : "focus") : s.mode, len = mode === "focus" ? L.focus : L.rest;
  const pending = ended && s.mode === "focus" && dayOf(s.end, ctx.timeZone) === today ? 1 : 0;
  const running = !!s.end && !ended, paused = !running && s.left > 0, justEnded = ended || (s.just && !running && !paused);
  return { mode, len, running, paused, justEnded, end: s.end, left: running ? s.end - ctx.now : paused ? s.left : len, today, done: (s.log[today] ?? 0) + pending, logOf: d => (s.log[d] ?? 0) + (d === today ? pending : 0) };
};
const clock = ms => { const m = Math.floor(ms / 60000), sec = Math.floor(ms / 1000) % 60; return m + ":" + String(sec).padStart(2, "0"); };

widget = {
  layout: 2,
  settings: {
    focusLength: { title: "Focus (minutes)", type: "number", min: 5, max: 55, step: 5, default: 25 },
    breakLength: { title: "Break (minutes)", type: "number", min: 1, max: 30, step: 1, default: 5 },
  },
  initialState: { mode: "focus", end: 0, left: 0, just: false, log: {} },   // log: sessions done for each day number
  refreshMinutes: 720,
  leftOut: { small: ["skip"], medium: ["skip"] },   // there a break starts when focus ends, or Reset goes back to focus
  actions: {
    toggle(ctx) { settle(ctx); const s = ctx.state, L = lengths(ctx); s.just = false;
      if (s.end) { s.left = Math.max(1000, s.end - ctx.now); s.end = 0; }
      else { s.end = ctx.now + (s.left || (s.mode === "focus" ? L.focus : L.rest)); s.left = 0; } },
    reset(ctx) { settle(ctx); Object.assign(ctx.state, { mode: "focus", end: 0, left: 0, just: false }); },
    skip(ctx) { settle(ctx); const s = ctx.state; Object.assign(s, { mode: s.mode === "focus" ? "break" : "focus", end: 0, left: 0, just: false }); },
  },
  timeline(ctx) { const s = ctx.state; return [...(s.end > ctx.now ? [{ at: s.end, state: {} }, { at: s.end + 300000, state: {} }] : []), ...midnights(ctx.now)]; },
  relevantNow(ctx) { const s = ctx.state; return s.end > 0 && ctx.now < s.end + 300000; },
  render(ctx) {
    const f = ctx.family, v = view(ctx), root = { ...base, design: "rounded", align: "leading", spacing: 0 };
    const name = v.mode === "focus" ? "Focus" : "Break";
    const status = v.justEnded ? (v.mode === "break" ? "Focus done, take a break" : "Break over") : v.running ? (v.mode === "focus" ? "Focusing" : "On a break") : v.paused ? "Paused" : "Ready";
    const face = font => v.running ? Text({ timerInterval: [ctx.now, v.end], countsDown: true }, { font, weight: "bold", monospacedDigit: true, lineLimit: 1, textAlign: "center", accentable: true })
      : t(clock(v.left), font, "bold", { accentable: true });
    // The motif: 1 ring that fills as the minutes run, the time in its middle.
    const ring = (d, font) => ZStack({ width: d, height: d },
      Circle({ stroke: FAINT, lineWidth: d / 10, width: d - d / 10, height: d - d / 10 }),
      v.running ? Progress({ timerInterval: [v.end - v.len, v.end], style: "circular", tint: S.accent, width: d, height: d, label: name + " running" })
        : Circle({ trim: [0, Math.max(0.001, 1 - v.left / v.len)], stroke: S.accent, lineWidth: d / 10, lineCap: "round", rotation: -90, width: d - d / 10, height: d - d / 10, label: v.paused ? name + " paused" : name + " ready" }),
      VStack({ spacing: 0, width: d * 0.8 }, face(font)));
    const go = (o = {}) => main(v.running ? "Pause" : v.paused ? "Resume" : v.mode === "focus" ? "Start focus" : "Start break", "toggle", undefined, o);
    const playIcon = Button({ action: "toggle" }, Icon(v.running ? "pause" : "play", { label: v.running ? "Pause" : "Start", font: 17, weight: "bold", style: "fill", color: S.ground, width: 40, height: 40, background: S.ink, clip: "circle" }));
    const reset = round("arrow-counter-clockwise", "Reset", "reset", undefined, { hidden: !v.running && !v.paused && v.mode === "focus" });
    const skip = round("skip-forward", v.mode === "focus" ? "Skip to break" : "Skip break", "skip");
    const marks = h => HStack({ spacing: 6, maxWidth: "infinity", label: count(v.done, "session") + " today" }, Array.from({ length: Math.max(GOAL, Math.min(v.done, 8)) }, (_, i) => Capsule({ fill: i < v.done ? S.accent : FAINT, height: h, maxWidth: "infinity" })));
    const doneLine = font => second(count(v.done, "session") + " today", font);

    if (f === "small") return VStack(root, HStack({ spacing: 4, maxWidth: "infinity" }, t(name, 15, "semibold"), Spacer({ minLength: 0 }), second(v.done + " today", 13)), Spacer({ minLength: 4 }),
      HStack({ spacing: 0, maxWidth: "infinity" }, ring(76, 17), Spacer({ minLength: 0 }), VStack({ spacing: 4, margin: { trailing: -4, bottom: -4 } }, reset, playIcon)));

    if (f === "medium") return HStack({ ...root, align: "center", spacing: 20 }, ring(122, 28),
      VStack({ align: "leading", spacing: 6, ...FULL }, t(name + " · " + Math.round(v.len / 60000) + " min", 17, "semibold"), second(status, 15, { minScale: 0.87 }), marks(8), Spacer({ minLength: 0 }),
        HStack({ spacing: 8, maxWidth: "infinity", margin: { trailing: -4, bottom: -4 } }, go({ maxWidth: "infinity", height: 40 }), reset)));

    const xl = f === "extraLarge", wide = f === "extraWide";
    const head = HStack({ align: "top", spacing: 8, maxWidth: "infinity" }, VStack({ align: "leading", spacing: 6 }, t(name + " · " + Math.round(v.len / 60000) + " min", 17, "semibold"), second(status, 15, { minScale: 0.87 })), Spacer({ minLength: 0 }), doneLine(15));
    const buttons = HStack({ spacing: 8, ...WIDE }, go({ maxWidth: "infinity", height: 44 }), reset, skip);
    // Extra large adds the last 7 days: 1 bar for each day, its height the sessions done.
    const week = () => { const days = daysFrom(v.today - 6, 7), top = Math.max(GOAL, ...days.map(v.logOf));
      return box({ spacing: 10, padding: 16, maxWidth: "infinity", margin: { horizontal: -4 } }, t(count(days.reduce((a, d) => a + v.logOf(d), 0), "session") + " this week", 15, "semibold"),
        HStack({ align: "bottom", spacing: 0, maxWidth: "infinity", label: "Sessions on each of the last 7 days" }, days.map(d => VStack({ spacing: 6, maxWidth: "infinity" },
          ZStack({ align: "bottom", width: 14, height: 56 }, Capsule({ fill: v.logOf(d) > 0 ? S.accent : FAINT, width: 14, height: Math.max(14, 56 * v.logOf(d) / top) })),
          second(sayDay(d, ctx.locale, { weekday: "narrow" }), 13))))); };
    if (wide) return HStack({ ...root, align: "top", spacing: 32 },
      VStack({ spacing: 16, ...FULL }, head, ZStack(FULL, ring(230, 48))),
      VStack({ align: "leading", spacing: 16, ...FULL }, marks(10), week(), Spacer({ minLength: 0 }), buttons));
    return VStack(root, head, Spacer({ minLength: 12 }), HStack({ maxWidth: "infinity" }, xl ? ring(226, 48) : ring(184, 34)), Spacer({ minLength: 12 }), marks(10),
      xl ? Spacer({ minLength: 16 }) : null, xl ? week() : null, Spacer({ minLength: 16 }), buttons);
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const v = view(ctx); return VStack({ spacing: 0 }, Icon("timer", { font: 17, label: v.mode === "focus" ? "Focus" : "Break" }),
      v.running ? Text({ timerInterval: [ctx.now, v.end], countsDown: true }, { font: 13, monospacedDigit: true, lineLimit: 1, minScale: 0.6, textAlign: "center" }) : Text(clock(v.left), { font: 13, lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const v = view(ctx); return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text(v.mode === "focus" ? "Focus" : "Break", { font: 15, weight: "semibold", lineLimit: 1 }),
      v.running ? Text({ timerInterval: [ctx.now, v.end], countsDown: true }, { font: 15, monospacedDigit: true, lineLimit: 1 }) : Text(clock(v.left) + (v.paused ? " paused" : " ready"), { font: 15, lineLimit: 1, minScale: 0.6 }),
      Text(count(v.done, "session") + " today", { font: 15, lineLimit: 1, minScale: 0.6, color: "secondary" })); },
    inline: ctx => { const v = view(ctx); return v.running ? HStack(Text(v.mode === "focus" ? "Focus" : "Break"), Text({ date: v.end, style: "timer" })) : Text(count(v.done, "focus session") + " today"); },
  },
  control: ctx => { const v = view(ctx); return { title: "Start or pause", value: v.running ? "Running" : v.paused ? "Paused" : "Ready", icon: "timer", action: "toggle" }; },
};
