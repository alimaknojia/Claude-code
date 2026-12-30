// To-do: tasks from Edit Widget (split by commas), a ring to tick on each row.
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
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
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);

const P = (light, dark) => ({ light, dark });
const S = system({ ground: P("#A5DDFE", "#012A3E"), well: P("#7DCFFE", "#003A54"), ink: P("#012333", "#E5F4FE"), gray: P("#012333BF", "#E5F4FEB8"), accent: P("#024E6E", "#85D2FE"), muted: P("#012333B8", "#E5F4FE9E") });
const { t, second, main, quiet, round, box, root: base } = S;
const LEFT = { maxWidth: "infinity", frameAlign: "leading" }, WIDE = { maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } };
const RULE = { color: S.ink, opacity: 0.15 }, OPEN = { color: S.ink, opacity: 0.6 };
const EXAMPLE = ["Reply to emails", "Pay bills", "Workout", "Buy groceries", "Plan tomorrow"];

// The tasks, the ticks and the words that every size shares.
const stats = ctx => {
  const raw = String(settingsOf(ctx).text ?? "").split(/[,;\n]/).map(s => s.trim()).filter(Boolean);
  const own = [...new Set(raw)].slice(0, 40), example = !own.length, list = example ? EXAMPLE : own;
  const done = ctx.state.done.filter(n => list.includes(n)), open = list.filter(n => !done.includes(n));
  const title = String(settingsOf(ctx).title ?? "").trim() || "To-do";
  return { list, done, open, left: open.length, example, name: example ? "Example list" : title };
};

widget = {
  layout: 2,
  settings: {
    title: { title: "Title", type: "text", default: "To-do" },
    text: { title: "Tasks, split by commas", type: "text", default: "" },
  },
  initialState: { done: [] },   // ticked names, in the order of the taps, so that undo knows the last one
  leftOut: { medium: ["undo"], large: ["undo"], extraLarge: ["undo"] },   // there a second tap on the row takes it back
  actions: {
    toggle(ctx, a) { const d = ctx.state.done; ctx.state.done = d.includes(a.name) ? d.filter(n => n !== a.name) : [...d, a.name]; },
    undo(ctx) { ctx.state.done = ctx.state.done.slice(0, -1); },
    reset(ctx) { ctx.state.done = []; },
  },
  render(ctx) {
    const f = ctx.family, H = ctx.height, s = stats(ctx), on = n => s.done.includes(n);
    const root = { ...base, align: "leading", spacing: 0 };
    const value = s.left ? s.left + " left" : f === "small" ? "Done" : "All done";
    const head = font => VStack({ align: "leading", spacing: 2 }, t(s.name, 15, "regular", { color: S.gray, minScale: 0.87 }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, minScale: 0.8 }));
    const ring = (n, font = 20) => Icon(on(n) ? "check-circle" : "circle", { style: on(n) ? "fill" : "regular", label: on(n) ? "Done" : "Not done", font, color: on(n) ? S.accent : OPEN });
    const row = h => n => Button({ action: "toggle", args: { name: n } }, VStack({ spacing: 0, height: h, maxWidth: "infinity" },
      HStack({ spacing: 12, ...FULL }, ring(n), on(n) ? t(n, 15, "regular", { color: S.muted, privacy: true, ...LEFT }) : t(n, 15, "semibold", { privacy: true, ...LEFT })),
      Rectangle({ fill: RULE, height: 1 })));
    const again = o => round("arrow-counter-clockwise", "Start over", "reset", undefined, { hidden: !s.done.length, ...o });
    const marks = h => HStack({ spacing: 6, height: h, maxWidth: "infinity", label: s.done.length + " of " + s.list.length + " done" }, s.list.map(n => Capsule({ fill: on(n) ? S.accent : RULE, height: h })));

    if (f === "small") return VStack(root,
      HStack({ align: "top", spacing: 0 }, head(28), Spacer({ minLength: 0 }), round("arrow-bend-up-left", "Undo", "undo", undefined, { hidden: !s.done.length, frameAlign: "topTrailing" })),
      Spacer({ minLength: 0 }),
      s.left ? Button({ action: "toggle", args: { name: s.open[0] } }, box({ height: 44, padding: { horizontal: 12 }, ...WIDE }, HStack({ spacing: 8 }, ring(s.open[0], 17), t(s.open[0], 13, "semibold", { lineLimit: 2, privacy: true, padding: { trailing: 4 }, ...LEFT }))))
        : main("Start over", "reset", undefined, WIDE));

    if (f === "medium") return HStack({ ...root, align: "top", spacing: 16 },
      VStack({ align: "leading", spacing: 0, width: 104, maxHeight: "infinity" }, head(28), Spacer({ minLength: 0 }), again({ frameAlign: "bottomLeading" })),
      VStack({ ...FULL, margin: { vertical: -4 } }, List({ id: "tasks", spacing: 0 }, Header({ height: 32 }, t("Tasks", 15, "semibold", { minScale: 0.87, ...LEFT })), s.list.map(row((H - 64) / 3)))));

    const xl = f === "extraLarge", wide = f === "extraWide";
    const top = HStack({ align: "top", spacing: 8 }, head(34), Spacer({ minLength: 0 }), VStack({ align: "trailing", spacing: 8 }, second(s.done.length + " of " + count(s.list.length, "task") + " done", 13),
      quiet("Start over", "reset", undefined, { hidden: !s.done.length, margin: { trailing: -4 } })));
    const room = H - 40, rows = Math.max(1, Math.min(s.list.length, 7));
    if (wide) return HStack({ ...root, align: "top", spacing: 32 },
      VStack({ align: "leading", spacing: 16, ...FULL }, top, marks(12), Spacer({ minLength: 0 })),
      VStack({ ...FULL, margin: { bottom: -4 } }, List({ id: "tasks", spacing: 0 }, s.list.map(row(Math.min(56, (room - 24) / rows))))));
    const above = 76 + 12, tail = xl ? 120 : 0;
    // Extra large adds a block of a new kind: the progress as 1 mark for each task, and the last one ticked.
    const progress = box({ spacing: 10, padding: 16, maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } },
      t(s.done.length + " of " + count(s.list.length, "task") + " done", 15, "semibold"),
      second(s.done.length ? "Last done: " + s.done[s.done.length - 1] : "Nothing ticked yet", 15, { privacy: true, minScale: 0.87 }), marks(12));
    return VStack(root, VStack({ align: "leading", height: above - 12, frameAlign: "top" }, top), Spacer({ minLength: 12, maxHeight: 12 }),
      VStack({ ...FULL, margin: { bottom: xl ? 0 : -4 } }, List({ id: "tasks", spacing: 0 }, s.list.map(row(Math.min(56, (room - above - tail - 24) / rows))))),
      xl ? Spacer({ minLength: 16, maxHeight: 16 }) : null, xl ? progress : null);
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const s = stats(ctx); return Gauge({ value: s.done.length, max: s.list.length, valueLabel: String(s.left), label: "To-do", style: "circularCapacity" }); },
    rectangular: ctx => { const s = stats(ctx); return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text(s.name, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
      Text(s.left ? count(s.left, "task") + " left" : "All tasks done", { font: 15, lineLimit: 1, minScale: 0.6 }),
      Text(s.open[0] ?? "Nothing left to do", { font: 15, lineLimit: 1, minScale: 0.6, color: "secondary", privacy: true })); },
    inline: ctx => { const s = stats(ctx); return Text(s.left ? count(s.left, "task") + " left" : "All tasks done"); },
  },
};
