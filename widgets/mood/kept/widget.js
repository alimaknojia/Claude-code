// Mood Check: tap 1 of 5 faces for today's mood, and see the week and the month.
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
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const P = (light, dark) => ({ light, dark });
const S = system({ ground: P("#FFFFFF", "#1C1C1E"), well: P("#F2F2F7", "#2C2C2E"), ink: P("#1C1C1E", "#F2F2F7"), gray: P("#1C1C1EB3", "#F2F2F7B3"), accent: P("#2F6FEB", "#6E9BF5"), muted: P("#1C1C1E9E", "#F2F2F78C") });
const { t, second, root: base } = S;
const TRACK = { color: S.ink, opacity: 0.15 };
const MOODS = [{ v: 1, name: "Awful", icon: "smiley-melting" }, { v: 2, name: "Low", icon: "smiley-sad" }, { v: 3, name: "Okay", icon: "smiley-meh" }, { v: 4, name: "Good", icon: "smiley" }, { v: 5, name: "Great", icon: "smiley-wink" }];
const moodOf = v => MOODS[Math.round(v) - 1];
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);

widget = {
  layout: 2,
  initialState: { log: {} },   // day number -> 1 to 5
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    // Tap a face to log it. Tap the same face again to clear today.
    pick(ctx, a) { const s = ctx.state, today = dayOf(ctx.now, ctx.timeZone);
      if (s.log[today] === a.v) delete s.log[today]; else s.log[today] = a.v;
      for (const k of Object.keys(s.log)) if (+k < today - 60) delete s.log[k]; },
  },
  render(ctx) {
    const f = ctx.family, s = ctx.state, today = dayOf(ctx.now, ctx.timeZone), cur = s.log[today], root = { ...base, align: "leading", spacing: 0 };
    const word = cur ? moodOf(cur).name : null;
    // A face button: the one picked is solid in the accent.
    const face = (m, size, w, h, withName) => { const on = m.v === cur, look = { background: on ? { color: S.accent, opacity: 0.12 } : S.well, cornerRadius: 12 };
      const icon = o => Icon(m.icon, { font: size, style: on ? "fill" : "regular", color: on ? S.accent : S.gray, ...o });
      return Button({ action: "pick", args: { v: m.v } }, withName ? VStack({ spacing: 4, width: w, height: h, ...look }, icon({ label: on ? "Selected" : "" }), t(m.name, 13, on ? "semibold" : "regular", { color: on ? S.accent : S.gray }))
        : icon({ width: w, height: h, label: m.name + (on ? ", selected" : ""), ...look })); };
    const fw = Math.floor((ctx.width - 32 - 32) / 5), faces = (size, h, withName) => HStack({ spacing: 8, margin: { horizontal: -4 } }, MOODS.map(m => face(m, size, fw, h, withName)));

    if (f === "small") return VStack(root, VStack({ align: "leading", spacing: 6 }, t("Mood today", 15, "semibold"), second(word ?? "Not logged yet", 13, { privacy: true, color: cur ? S.accent : S.gray })), Spacer({ minLength: 6 }),
      VStack({ spacing: 8, margin: { horizontal: -4, bottom: -4 } }, HStack({ spacing: 9 }, MOODS.slice(0, 3).map(m => face(m, 20, 36, 36))), HStack({ spacing: 9 }, MOODS.slice(3).map(m => face(m, 20, 36, 36)))));
    const head = HStack({ align: "top", spacing: 8, maxWidth: "infinity" }, VStack({ align: "leading", spacing: 2 }, second("Mood today"), t(word ?? "How are you?", f === "medium" ? 20 : 28, "bold", { privacy: !!cur, accentable: true, contentTransition: "interpolate" })), Spacer({ minLength: 0 }), Icon(cur ? moodOf(cur).icon : "smiley-blank", { font: f === "medium" ? 40 : 56, style: "duotone", color: S.accent, fill: { color: S.accent, opacity: 0.2 }, privacy: !!cur, label: "Today's mood" }));
    if (f === "medium") return VStack(root, head, Spacer({ minLength: 8 }), faces(28, 56, true));

    // Large: the last 7 days, 1 column each: a bar as tall as the mood, a dot for a day with none.
    const days = daysFrom(today - 6, 7), logged = days.map(d => s.log[d]).filter(Boolean);
    const avg = logged.length ? logged.reduce((a, b) => a + b, 0) / logged.length : 0;
    const week = VStack({ align: "leading", spacing: 10, maxWidth: "infinity" }, HStack({ maxWidth: "infinity" }, t("Last 7 days", 15, "semibold"), Spacer({ minLength: 0 }), second(logged.length ? "Mostly " + moodOf(avg).name.toLowerCase() : "Nothing logged yet", 15, { privacy: logged.length > 0 })),
      ZStack({ maxWidth: "infinity", privacy: true, label: logged.length + " of 7 days logged" }, HStack({ align: "bottom", spacing: 0, maxWidth: "infinity" }, days.map(d => { const v = s.log[d];
        return VStack({ spacing: 6, maxWidth: "infinity" }, ZStack({ align: "bottom", width: 16, height: 64 }, Capsule({ fill: v ? S.accent : TRACK, width: 16, height: v ? 16 + 48 * (v - 1) / 4 : 16 })),
          t(sayDay(d, ctx.locale, { weekday: "narrow" }), 13, d === today ? "bold" : "regular", { color: d === today ? S.ink : S.gray })); }))));
    if (f !== "extraLarge") return VStack(root, head, Spacer({ minLength: 12 }), faces(28, 60, true), Spacer({ minLength: 16 }), week);
    // Extra large adds the last 30 days and how often each mood came.
    const month = daysFrom(today - 29, 30), tally = MOODS.map(m => month.filter(d => s.log[d] === m.v).length);
    const block = VStack({ align: "leading", spacing: 10, maxWidth: "infinity" }, HStack({ maxWidth: "infinity" }, t("Last 30 days", 15, "semibold"), Spacer({ minLength: 0 }), second(count(month.filter(d => s.log[d]).length, "day") + " logged")),
      Dots({ data: month.map(d => s.log[d] ? s.log[d] / 5 : 0), columns: 15, gap: 0.3, color: S.accent, today: 29, maxWidth: "infinity", privacy: true, label: "Mood on each of the last 30 days" }),
      HStack({ spacing: 0, maxWidth: "infinity", privacy: true }, MOODS.map((m, i) => HStack({ spacing: 4, maxWidth: "infinity" }, Icon(m.icon, { font: 17, color: S.gray, label: m.name }), t(tally[i], 15, "semibold")))));
    return VStack(root, head, Spacer({ minLength: 12 }), faces(28, 60, true), Spacer({ minLength: 16 }), week, Spacer({ minLength: 16 }), block);
  },
  lockScreen: {
    circular: ctx => { const v = ctx.state.log[dayOf(ctx.now, ctx.timeZone)]; return VStack({ spacing: 0 }, Icon(v ? moodOf(v).icon : "smiley-blank", { font: 20, label: "Mood" }), Text(v ? moodOf(v).name : "Log", { font: 13, lineLimit: 1, minScale: 0.7, privacy: !!v })); },
    rectangular: ctx => { const v = ctx.state.log[dayOf(ctx.now, ctx.timeZone)]; return VStack({ align: "leading", spacing: 2, maxWidth: "infinity", frameAlign: "leading" },
      Text("Mood today", { font: 15, weight: "semibold", lineLimit: 1 }), Text(v ? moodOf(v).name : "Not logged yet", { font: 15, lineLimit: 1, privacy: !!v }), Text("Tap a face to log it", { font: 15, lineLimit: 1, color: "secondary", hidden: !!v })); },
    inline: ctx => { const v = ctx.state.log[dayOf(ctx.now, ctx.timeZone)]; return Text(v ? "Mood: " + moodOf(v).name : "Mood: not logged", { privacy: !!v }); },
  },
};
