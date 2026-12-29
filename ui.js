{
  const $ = (i) => document.getElementById(i),
    KEY = "hardwired-v3",
    view = $("view"),
    world = $("world"),
    cv = $("cv"),
    g = cv.getContext("2d"),
    dlg = $("dlg");
  const KC = {
    down: "#6fb8e0",
    up: "#9b8fe0",
    comp: "#e8a15e",
    gpu: "#e07fb4",
    file: "#a9d873",
    force: "#f4efe6",
    inf: "#ff5f52",
    code: "#e9d56c",
  };
  const DIM = Object.fromEntries(
    Object.entries(KC).map(([k, h]) => [
      k,
      "#" +
        [1, 3, 5]
          .map((i, j) =>
            Math.round(parseInt(h.slice(i, i + 2), 16) * 0.42 + [12, 42, 33][j] * 0.58)
              .toString(16)
              .padStart(2, "0"),
          )
          .join(""),
    ]),
  );
  /* board colors for each place: ground, dots, panel, raised, line */
  const PAL = {
    home: ["#0c2a21", "#1d4a3b", "#17211e", "#25332e", "#41564d"],
    orbit: ["#0e1830", "#28406e", "#161d2e", "#242e47", "#43527a"],
    floor: ["#2b2110", "#54431f", "#221d14", "#352d20", "#64573d"],
    heat: ["#30140f", "#5e2b20", "#241815", "#392621", "#6e483e"],
    fade: ["#0d2a33", "#1f5160", "#16221f", "#24353a", "#40606a"],
    dark: ["#141416", "#34343a", "#1b1b1e", "#2a2a2f", "#4c4c55"],
  };
  let pal = PAL.home,
    palK = "";
  const paintPlace = () => {
    const k = RULE[S.rule]?.env ? S.rule : "home";
    if (k === palK) return;
    palK = k;
    pal = PAL[k];
    ND.grab.n = k === "floor" ? "Sensor" : "Grabber";
    const s = document.documentElement.style;
    ["--bg", "", "--card", "--up", "--line"].forEach((v, i) => v && s.setProperty(v, pal[i]));
  };
  const HC = {
    rend: "#e59cc4",
    medic: "#8fd0ff",
    honey: "#f0b05a",
    vault: "#b5d98a",
    copy: "#e59cc4",
    chip: "#c9d3cf",
    line: "#7fc0e2",
    grab: "#9fd3c0",
    send: "#9fd3c0",
    rig: "#e8a15e",
    scan: "#b5d98a",
    dec: "#b5d98a",
    shred: "#ff8d82",
    quar: "#ff8d82",
    trap: "#f0b05a",
    pack: "#b5d98a",
    enh: "#b5d98a",
    tag: "#e59cc4",
    sign: "#b5d98a",
    lab: "#c3b3ee",
    fw: "#f0b05a",
    mine: "#e59cc4",
    atk: "#ff9a86",
    tgt: "#ff9a86",
    edit: "#ecdc86",
    build: "#ecdc86",
    train: "#e59cc4",
  };
  let vx = 30,
    vy = 190,
    vz = 0.78,
    W = 0,
    H = 0,
    sheet = null,
    shown = "",
    wire = null,
    cur = null,
    refs = {},
    cutId = null,
    press = false,
    shopT = "x",
    alert = 0,
    LV = 0,
    V = [],
    VC = [],
    VS = {},
    sel = null,
    locking = false,
    tab = "goals";
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => "&#" + c.charCodeAt(0) + ";"),
    item = (id) => V.find((n) => n.id === id),
    top_ = () => (LV ? 160 : 112);
  /* what a cable end is called, seen from where you are standing */
  const nm = (n) =>
    n.t === "chip"
      ? esc(n.name)
      : n.io
        ? n.g !== LV
          ? esc(chip(n.g).name)
          : n.io === "in"
            ? "Input pin"
            : "Output pin"
        : ND[n.t].n;
  const parts = (g) => {
    const m = {};
    for (const n of S.n) if (n.g === g) m[ND[n.t].n] = (m[ND[n.t].n] || 0) + 1;
    for (const x of S.g) if (x.p === g) m[esc(x.name)] = (m[esc(x.name)] || 0) + 1;
    return Object.entries(m)
      .map(([k, v]) => k + (v > 1 ? " x" + v : ""))
      .join(", ");
  };
  const B = (a, v, t, c = "", dis = false, x = "") =>
      `<button class="${c}" data-a="${a}" data-v="${v}" ${dis ? "disabled" : ""} ${x}>${t}</button>`,
    m$ = (x) => "$" + short(x),
    pl = (n, w) => n + " " + w + (n === 1 ? "" : "s"),
    mmss = (t) => Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
  const say = (t) => {
    if ([...$("toast").children].some((d) => d.textContent === t)) return;
    const d = document.createElement("div");
    d.textContent = t;
    $("toast").append(d);
    while ($("toast").children.length > 2) $("toast").firstChild.remove();
    setTimeout(() => d.remove(), 3400);
  };
  TELL = say;
  const save = () => {
    S.at = Date.now();
    S.view = LV ? VS[0] || S.view : [vx, vy, vz];
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch {}
  };
  /* ---------- buying one or as many as the money covers ---------- */
  const bulk = (cost, have) => {
    let t = 0,
      n = 0;
    if (S.max)
      while (n < 400) {
        const c = cost(n);
        if (t + c > have) break;
        t += c;
        n++;
      }
    return n ? [n, t] : [1, cost(0)];
  };
  const lb = (n, k) => bulk((i) => lvlCost(k ? { ...n, [k]: n[k] + i } : { ...n, lv: n.lv + i }, k), S.cash),
    pb = (n, i) => {
      const x = HW[slots(n)[i]];
      return bulk((q) => x.$(n.hw[i] + 1 + q), S.cash);
    },
    mb = () => bulk((i) => mainsCost() * Math.pow(2.5, i), S.cash),
    PUR = { x: "exp", p: "patch", k: "ker" },
    sb = (s, k) =>
      bulk((i) => Math.ceil(SHOP[s].c[k][2] * Math.pow(s === "k" ? 1.8 : 1.38, sh(s, k) + i)), S[PUR[s]]),
    xn = (n) => (n > 1 ? " x" + n : "");
  const rep = (n, f) => {
    while (n-- > 0 && f());
  };
  /* ---------- nodes on the board ---------- */
  /* every cable gets its own input port, plus one spare for the next */
  const inY = (i) => 60 + i * 36,
    ck = (c) => c.a + c.k + c.b;
  let rows = {},
    sig = "",
    spotOf = {};
  const sigOf = () =>
    S.c.map(ck).join() +
    "|" +
    S.n.length +
    "|" +
    S.g.map((g) => g.name + g.p).join() +
    "|" +
    S.q.length +
    "|" +
    LV;
  const look = () => {
    if (LV && !chip(LV)) LV = 0;
    V = [
      ...S.n.filter((n) => (n.g || 0) === LV),
      ...S.g.filter((g) => g.p === LV),
      ...(LV ? pinsOf(LV) : []),
    ];
    VC = S.c.filter((c) => {
      const a = node(c.a),
        b = node(c.b);
      return a && b && !(c.tmp && (a.g || 0) !== (b.g || 0)) && lvOf(a, true) === LV;
    });
  };
  const inPort = (id, k) => {
    const y = (c) => {
        const n = node(c.a);
        return (item(n.io && n.g !== LV ? n.g : n.id) || n).y;
      },
      l = VC.filter((c) => c.b === id && c.k === k).sort((a, b) => y(a) - y(b) || a.a - b.a);
    return l.map((c) => ({ id, k, c: ck(c) }));
  };
  const ports = (n) => {
    if (n.t === "chip") {
      const P = pinsOf(n.id).sort((a, b) => a.y - b.y);
      return {
        i: P.filter((p) => p.io === "in").flatMap((p) => {
          const l = inPort(p.id, p.k);
          return l.length ? l : [{ id: p.id, k: p.k }];
        }),
        o: P.filter((p) => p.io === "out").map((p) => ({ id: p.id, k: p.k })),
      };
    }
    const I = n.io === "in" ? [] : iK(n),
      O = n.io === "out" ? [] : oK(n);
    return {
      i: I.flatMap((k) => {
        const l = inPort(n.id, k);
        return [...l, { id: n.id, k, more: l.length > 0 }];
      }),
      o: O.filter((x) => x !== "gpu" || has("gpu")).map((k) => ({ id: n.id, k })),
    };
  };
  const portXY = (n, k, out, key) => {
    const z = n.id + k + (out ? 1 : 0),
      s = spotOf[z + (key || "")] || spotOf[z] || Object.entries(spotOf).find((e) => e[0].startsWith(z))?.[1];
    if (!s) return [n.x, n.y];
    return [s[0].x + (out ? 216 : 0), s[0].y + inY(s[1])];
  };
  function build() {
    refs = {};
    rows = {};
    sig = sigOf();
    paintPlace();
    look();
    spotOf = {};
    for (const n of V) {
      const R = (rows[n.id] = ports(n));
      R.i.forEach((x, j) => (spotOf[x.id + x.k + 0 + (x.c || "")] = [n, j]));
      R.o.forEach((x, j) => (spotOf[x.id + x.k + 1] = [n, j]));
    }
    world.innerHTML = V.map((n) => {
      const D = ND[n.t],
        { i: I, o: O } = rows[n.id],
        r = Math.max(I.length, O.length),
        name = n.t === "chip" ? esc(n.name) : n.io ? (n.io === "in" ? "Input pin" : "Output pin") : D.n;
      return `<div class="nd ${n.t === "chip" ? "chip" : n.io ? "pin" : ""}" data-n="${n.id}" style="left:${n.x}px;top:${n.y}px"><header style="background:${n.io ? KC[n.k] : HC[n.t]}"><span>${name}</span><i></i></header>${Array.from({ length: r }, (_, i) => `<div class="pr"><span class="${I[i]?.more ? "fr" : ""}">${I[i] ? (I[i].more ? "More" : FLOW[I[i].k]) : ""}</span><span>${O[i] ? FLOW[O[i].k] : ""}</span></div>`).join("")}${I.map(({ id, k, c }, i) => `<button class="po in${c ? "" : " free"}" data-p="${id}:${k}:0" style="--c:${KC[k]};top:${inY(i) - 18}px" aria-label="${name}, ${FLOW[k]} in"></button>`).join("")}${O.map(({ id, k }, i) => `<button class="po out" data-p="${id}:${k}:1" style="--c:${KC[k]};top:${inY(i) - 18}px" aria-label="${name}, ${FLOW[k]} out"></button>`).join("")}${n.io ? "" : '<div class="m"></div>'}${n.t === "tgt" ? '<div class="bar"><i></i></div>' : ""}<div class="s"></div>${n.io ? "" : `<div class="bt">${n.t === "chip" ? B("enter", n.id, "Open") + B("lvc", n.id, "") : n.t === "line" ? B("lvd", n.id, "") + B("lvu", n.id, "") : n.t === "rig" ? B("open", n.id, "Open it up") : ND[n.t].lc ? B("lv", n.id, "") : ""}</div>`}</div>`;
    }).join("");
    for (const e of world.children) {
      const q = (s) => e.querySelector(s);
      refs[e.dataset.n] = {
        e,
        h: e.offsetHeight,
        i: q("header i"),
        m: q(".m"),
        s: q(".s"),
        b: [...e.querySelectorAll(".bt button")],
        bar: q(".bar i"),
      };
    }
    settle();
    route();
    marks();
    live();
  }
  const setT = (e, t) => {
    if (e && e.textContent !== t) e.textContent = t;
  };
  const kindOf = (n) => {
    let b = null;
    for (const k in n.buf || {}) if (!b || n.buf[k] > n.buf[b]) b = k;
    return b ? FT[+b.split("|")[0]].n : "";
  };
  /* the node inside a chip that is holding it back, and what levelling it costs */
  const slow = (g) => {
    const L = deep(g).filter((n) => ND[n.t].lc),
      B = L.filter((n) => n.busy > 0.5);
    return (B.length ? B : L).sort((a, b) => (b.busy || 0) - (a.busy || 0) || lvlCost(a) - lvlCost(b))[0];
  };
  /* follow a full output to the node that is really holding things up */
  const okWhy = (n) => {
    if (n.st !== "Output is full") return n.st || n.why || "";
    let x = n;
    for (let i = 0; i < 30; i++) {
      const o = outs(x, "file")
          .map((c) => node(c.b))
          .filter(Boolean),
        z = o.find((m) => m.st === "Output is full") || o.sort((a, b) => (b.busy || 0) - (a.busy || 0))[0];
      if (!z) break;
      x = z;
      if (x.st !== "Output is full") break;
    }
    return x === n ? n.st : "Waiting on " + ND[x.t].n;
  };
  function live() {
    if (sig !== sigOf()) return build();
    for (const n of V) {
      const r = refs[n.id];
      if (!r) continue;
      let m = "",
        s = n.st === "Output is full" ? okWhy(n) : n.st,
        ok = false;
      if (n.io) {
        const f = VC.some((c) => (c.a === n.id || c.b === n.id) && c.p > 1e-4);
        setT(
          r.s,
          f
            ? n.io === "in"
              ? "Coming in"
              : "Going out"
            : n.io === "in"
              ? "Nothing coming in"
              : "Nothing going out",
        );
        r.s.style.color = f ? "" : "#f0ca6a";
        continue;
      }
      if (n.t === "chip") {
        r.e.classList.toggle("lock", S.lk?.id === n.id);
        const D = deep(n.id),
          bad = D.some((x) => x.bad),
          t = D.find((x) => okWhy(x) && !okWhy(x).startsWith("Waiting on")),
          z = slow(n.id),
          c = z ? lvlCost(z) : 0;
        r.e.classList.toggle("ill", bad);
        setT(r.i, pl(D.length, "node"));
        setT(
          r.m,
          z
            ? (z.busy > 0.5 ? "Slowest: " : "") + ND[z.t].n + " " + Math.round((z.busy || 0) * 100) + "%"
            : "",
        );
        setT(
          r.s,
          bad ? "Infected inside. Tap to clean" : t ? ND[t.t].n + ": " + okWhy(t).toLowerCase() : "Running",
        );
        r.s.style.color = bad ? "#ff8f7d" : t ? "#f0ca6a" : "";
        if (z) {
          setT(r.b[1], "Level " + m$(c));
          r.b[1].disabled = S.cash < c;
          r.b[1].className = S.cash >= c && z.busy > 0.9 ? "go" : "";
        } else r.b[1].hidden = true;
        continue;
      }
      r.e.classList.toggle("ill", !!n.bad);
      if (n.t === "line") {
        const d = n.load?.down || [0, 1],
          u = n.load?.up || [0, 1];
        m = short(lineRate(n, "down")) + " down, " + short(lineRate(n, "up")) + " up";
        const a = d[0] / d[1],
          b = u[0] / u[1];
        s =
          a > 0.97 && b > 0.97
            ? "Maxed out both ways"
            : a > 0.97
              ? "Download maxed out"
              : b > 0.97
                ? "Upload maxed out"
                : "";
        if (!s) {
          s = "Has room to spare";
          ok = true;
        }
        setT(r.i, "");
        const [q1, c1] = lb(n, "down"),
          [q2, c2] = lb(n, "up");
        setT(r.b[0], q1 > 1 ? "Down +" + q1 : "Down " + m$(c1));
        setT(r.b[1], q2 > 1 ? "Up +" + q2 : "Up " + m$(c2));
        r.b[0].disabled = S.cash < c1;
        r.b[1].disabled = S.cash < c2;
        r.b[0].className = S.cash >= c1 && a > 0.97 ? "go" : "";
        r.b[1].className = S.cash >= c2 && b > 0.97 ? "go" : "";
      } else if (n.t === "rig") {
        const ht = heatOf(n),
          c = n.load?.comp || [0, 0],
          u = n.load?.gpu || [0, 0];
        m = n.on ? short(c[1]) + (u[1] ? " cpu, " + short(u[1]) + " gfx" : " compute") : "Off";
        s =
          n.why ||
          (outs(n, "comp")
            .concat(outs(n, "gpu"))
            .some((x) => x.dead)
            ? "More cables than RAM"
            : c[1] && c[0] / c[1] > 0.97
              ? "Compute maxed out"
              : u[1] && u[0] / u[1] > 0.97
                ? "Graphics maxed out"
                : "");
        if (ht > 0) {
          s = "Heat takes " + Math.round(ht * 100) + "%" + (s ? ". " + s : "");
          ok = ht < 0.2 && !n.why;
        }
        if (!s) {
          s = short(rigW(n)) + " W";
          ok = true;
        }
        setT(r.i, ["", "Big", "Server"][n.cs]);
      } else if (n.t === "tgt") {
        if (n.cool > 0) {
          m = "Resetting";
          s = "";
          ok = true;
        } else {
          const w = n.wall > 0,
            t = w ? n.wall / tWall(n) : 1 - n.core / tCore(n);
          m = (w ? "Wall " : "Core ") + short(w ? n.wall : tCore(n) - n.core);
          if (r.bar) r.bar.style.width = clamp(t * 100, 0, 100) + "%";
          s = n.rate > 0.01 ? mmss(Math.max(0, n.time || 0)) + " left" : "Needs force";
          ok = n.rate > 0.01;
        }
        setT(r.i, WHO[n.who || "crew"].n + " " + tLv(n));
      } else if (n.t === "shred") {
        m = short(n.busy || 0) + " destroyed/s";
        if (!s) {
          s = "Nothing earned";
          ok = true;
        }
        setT(r.i, "");
      } else {
        const F = !!FIX[n.t],
          [q, c] = F ? [1, 0] : lb(n);
        setT(r.i, F ? "" : (n.auto ? "Auto " : "Lv ") + n.lv);
        if (F && n.t === "grab" && s === "Short on download") s = "";
        if (F && !s && !n.bad && n.t !== "vault" && n.t !== "honey") {
          const go = (n.got || 0) > 1e-6;
          s = !go
            ? "Waiting"
            : ((n.t === "grab" || n.t === "send") && n.busy > 0.9) || n.st === "Short on download"
              ? "As fast as your Line allows"
              : "Keeping up";
          ok = true;
        }
        const v = n.busy * speed(n) || 0;
        m =
          n.t === "grab"
            ? (n.bk && S.un.broker ? "Broker: " : "") +
              FT[n.ft].n +
              ", " +
              (v / FT[n.ft].s < 0.1 && v > 0
                ? short((v / FT[n.ft].s) * 60) + "/min"
                : short(v / FT[n.ft].s) + "/s")
            : n.t === "send"
              ? m$(S.n.filter((x) => x.t === "send").length > 1 ? v : S.ci) +
                (S.n.filter((x) => x.t === "send").length > 1 ? " sent/s" : "/s")
              : n.t === "lab"
                ? short(S.ri) + " research/s"
                : n.t === "fw"
                  ? short(n.df || 0) + " defense"
                  : n.t === "honey"
                    ? "Bait is out"
                    : n.t === "medic"
                      ? n.mt && node(n.mt)
                        ? "Cleaning " + ND[node(n.mt).t].n
                        : "On watch"
                      : n.t === "vault"
                        ? "Holding " + short(Object.entries(n.buf).reduce((a, [k, v]) => a + v, 0)) + " files"
                        : n.t === "copy"
                          ? "Doubling " + (kindOf(n) || "files").toLowerCase()
                          : n.t === "mine"
                            ? m$(v * 7 * bonus()) + "/s"
                            : n.t === "dec"
                              ? "Unlocking " + (kindOf(n) || "files").toLowerCase()
                              : n.t === "quar"
                                ? "Repairing " + (kindOf(n) || "files").toLowerCase()
                                : n.t === "trap"
                                  ? "Defense +" +
                                    Math.round((Math.pow(1.12, S.smpL) - 1) * 100) +
                                    "%, " +
                                    Math.floor((S.smp / smpNeed()) * 100) +
                                    "%"
                                  : n.t === "atk"
                                    ? short(v) + " force"
                                    : n.t === "edit"
                                      ? short(v) + " code/s"
                                      : n.t === "build"
                                        ? "Patch " + Math.floor((S.px / patchNeed()) * 100) + "%"
                                        : n.t === "train"
                                          ? "Model " +
                                            S.model +
                                            ", " +
                                            Math.floor((S.mx / modelNeed()) * 100) +
                                            "% to next"
                                          : (kindOf(n) || "Files") +
                                            " x" +
                                            DO[n.t].v +
                                            (n.t === "pack" ? ", small" : " worth");
        if (n.t === "pack") m = (kindOf(n) || "Files") + ", 55% smaller";
        if (!s) {
          s =
            n.busy > 0.93
              ? "Running flat out"
              : n.busy > 0.02
                ? Math.round(n.busy * 100) + "% busy"
                : "Waiting";
          ok = true;
        }
        if (r.b[0]) {
          setT(r.b[0], (q > 1 ? "+" + q + " levels " : "Level up ") + m$(c));
          r.b[0].disabled = S.cash < c;
          r.b[0].className = S.cash >= c && n.busy > 0.9 ? "go" : "";
        }
      }
      if (n.t === "send" && S.mk && !n.st) {
        const k = Object.keys(n.buf)[0],
          z = px(+(k || 0)[0] || S.ms.indexOf(Math.max(...S.ms)));
        if (k) {
          s = "Paying " + z.toFixed(2) + "x";
          ok = z > 0.75;
        }
      }
      if (n.t === "vault" && !n.st) {
        s =
          n.busy > 0.98
            ? "Full, letting files through"
            : Math.round((n.busy || 0) * 100) + "% full, waits for " + (n.th || 1.2) + "x";
        ok = true;
      }
      if (n.t === "fw" && S.rule === "dark" && !n.g) {
        s = "Only works inside a chip";
        ok = false;
      }
      if (
        S.rule === "orbit" &&
        ((n.t === "grab" && dishUp()) || (n.t === "send" && !dishUp())) &&
        !n.bad &&
        (!s || s.startsWith("Short") || s.startsWith("As fast") || s === "Keeping up" || s === "Waiting")
      ) {
        s = "Waiting for the dish";
        ok = true;
      }
      if (n.t === "fw" && n.on_) {
        s = "Fighting";
        ok = true;
      }
      r.e.classList.toggle("lock", S.lk?.id === n.id);
      if (n.bad) {
        s = "Infected. Tap to clean";
        ok = false;
      }
      setT(r.m, m);
      setT(r.s, s);
      r.s.style.color = n.bad ? "#ff8f7d" : ok ? "" : "#f0ca6a";
    }
    hud();
  }
  function hint() {
    const f = (t) => S.n.find((n) => n.t === t),
      w = (a, k, b) => E.some((c) => c.k === k && node(c.a)?.t === a && node(c.b)?.t === b),
      bad = S.n.find((n) => n.bad),
      E = flat(),
      rig = f("rig");
    if (sel) {
      const I = packInfo([...sel], LV);
      return sel.size
        ? `<b class="${I.err && sel.size > 1 ? "warn" : ""}">${sel.size > 1 && I.err ? I.err + "." : pl(sel.size, "node") + " picked."}</b> ${sel.size > 1 ? "Uses " + I.pins + " of 8 pins." : "Tap more to add them."}`
        : "<b>Tap the nodes that belong together.</b> Tap again to drop one.";
    }
    if (bad)
      return `<b class="bad">${ND[bad.t].n} is infected.</b> ${(bad.g || 0) === LV ? "Tap it to clean it." : bad.g ? "It is inside " + esc(chip(bad.g).name) + "." : "It is back on the board."}`;
    if (S.bank > 0 && f("tgt") && !S.n.some((n) => n.who === "bank"))
      return `<b class="good">A Bank is open for ${mmss(S.bank)}.</b> Tap your Target to go after it.`;
    if (S.last && !S.plan && S.n.length < 4)
      return "<b>Tap Add to rebuild your last board.</b> It places nodes as you can afford them.";
    if (!f("grab")) return "<b>Tap Add and place a Grabber.</b> It pulls files off the internet.";
    if (!f("send")) return "<b>Now add a Sender</b> to sell those files.";
    if (S.rule !== "floor" && !w("line", "down", "grab"))
      return "<b>Drag from Download on the Line to the Grabber.</b> Or tap both dots.";
    if (!S.c.some((c) => c.k === "file")) return "<b>Connect Files</b> from the Grabber to the Sender.";
    if (!w("line", "up", "send")) return "<b>Connect Upload</b> from the Line to the Sender.";
    if (!rig && !S.boots)
      return S.cash < price("rig")
        ? "<b>Money is coming in.</b> Save $" + price("rig") + " for a Rig."
        : "<b>Add a Rig.</b> Everything clever needs compute.";
    if (rig && !rig.on)
      return `<b>${rig.why || "Your rig is off"}.</b> ${rig.why === "Not enough power" ? "Tap Power at the top to get more." : "Open the rig and fit the part."}`;
    if (!f("scan") && !S.boots)
      return "<b>Add a Scanner</b> between Grabber and Sender. Clean files sell for 2.6 times more.";
    if (f("scan") && !E.some((c) => c.k === "inf"))
      return f("shred")
        ? "<b>Connect Infected</b> from the Scanner to the Shredder, or it will stop."
        : "<b>Add a Shredder.</b> The Scanner stops when infected files have nowhere to go.";
    if (!f("lab") && !S.boots)
      return "<b>Add a Lab</b> and give it files and compute. It opens everything else.";
    {
      const z = S.n.find((n) => n.t === "scan" && n.st === "Infected queue is full");
      if (z) {
        const t = outs(z, "inf")
            .map((c) => node(c.b))
            .filter(Boolean)[0],
          w = ND[t?.t || "quar"].n;
        return `<b class="warn">Your Scanner is waiting on the ${w}.</b> Level it up, or also run Infected to a Shredder and set the ${w} cable to First.`;
      }
    }
    if (f("dec") && S.n.some((n) => n.t === "scan" && n.st === "Files are still locked"))
      return '<b class="warn">Locked files are skipping your Scanner.</b> Run them through the Decryptor first.';
    if (S.n.some((n) => n.t === "grab" && n.ft >= 3) && !f("dec"))
      return "<b>These files arrive locked.</b> Put a Decryptor right after the Grabber.";
    if (S.top && !S.seen["f" + S.top] && S.n.some((n) => n.t === "grab" && n.ft < S.top))
      return `<b class="good">Tap the Grabber to try ${FT[S.top].n}.</b> ${FT[S.top].r}`;
    if (S.plan)
      return `<b>Rebuilding:</b> ${Object.keys(S.plan.map).filter((i) => !S.plan.bp.n[i].io).length} of ${nn(S.plan.bp)} nodes placed. Some need research or money first.`;
    if (LV && full(LV))
      return "<b>This chip is full.</b> Tap Add to make it bigger, or pack part of it into its own chip.";
    if (!LV && full(0))
      return `<b>Your board is full.</b> ${has("chip") ? "Pack some nodes into a chip" : "Sell a node"}, or make room for ${m$(boardCost())} under Add.`;
    if (has("chip") && !S.g.length && !S.seen.chip && S.n.length > 6)
      return '<b class="good">You can make chips.</b> Tap Add, then Make a chip, to pack a few nodes into one.';
    const u = Object.keys(ND).find((t) => open(t) && !count(t) && S.cash >= price(t));
    if (u) return `<b>You can place a ${ND[u].n}.</b> ${ND[u].d}`;
    const r = Object.keys(RS)
      .filter(canRes)
      .sort((a, b) => rcost(a) - rcost(b))[0];
    if (r)
      return S.rp >= rcost(r)
        ? `<b class="good">${RS[r].n} is ready to research.</b> ${RS[r].d}`
        : `Next: <b>${RS[r].n}</b>, ${short(S.rp)} of ${short(rcost(r))} research.`;
    const go = S.goals?.find((g) => !g.done);
    return go ? `Goal: <b>${goalText(go)}</b>.` : "";
  }
  const nn = (b) => b.n.filter((n) => !n.io).length,
    avail = () => Object.keys(RS).some((r) => canRes(r) && S.rp >= rcost(r)),
    shopOk = () =>
      [
        ["x", "exp"],
        ["p", "patch"],
        ["k", "ker"],
      ].some(([s, w]) => Object.keys(SHOP[s].c).some((k) => S[w] >= shopCost(s, k)));
  let hudH = "",
    barH = "";
  function hud() {
    const t = S.atkN === undefined ? null : S.atkT,
      p = t === null ? 0 : thPow(),
      h = `<button data-a="help" data-v="1"><b class="num">${m$(S.cash)}</b><span>+${m$(S.ci)}/s</span></button><button data-a="sheet" data-v="res"><b class="num">${short(S.rp)}</b><span>${S.n.some((n) => n.t === "lab") ? "+" + short(S.ri) + " research/s" : "research"}</span></button><button data-a="sheet" data-v="power"><b class="num ${wantW() > mainsW() ? "bad" : ""}">${short(wantW())} W</b><span>of ${short(mainsW())} power</span></button>`;
    if (h !== hudH && !press) {
      $("hr").innerHTML = hudH = h;
    }
    const where = (b) => {
        const n = node(b.at);
        return n ? nm(n) : "the board";
      },
      a =
        S.boss && !locking && !sel
          ? `<b class="${S.boss.sick >= S.boss.max - 1 ? "bad" : "warn"}">Final test, ${mmss(Math.max(0, S.boss.left))} left.</b> ${S.boss.sick} infected, and ${S.boss.max} at once ends it. Tap red nodes to clean them.`
          : !sel && !locking && !S.ix.length && !S.nx && goalsMet() && !S.n.some((n) => n.bad)
            ? `<button data-a="world" data-v="goals"><b class="good">${S.won ? "You can move on." : "The final test is ready."}</b> ${S.won ? "Tap to pick your next place." : "Tap when you want to start it."}</button>`
            : sel || (locking && !(S.ix.length || S.nx))
              ? hint()
              : locking
                ? "<b>Tap a node to lock it.</b> Nothing can get into it for 25 seconds."
                : S.ix.length
                  ? `<b class="bad">${S.ix.length > 1 ? S.ix.length + " intruders inside." : "A " + BUG[S.ix[0].k].n + " is at the " + where(S.ix[0]) + "."}</b> ${BUG[S.ix[0].k].d}`
                  : S.nx && t > 0
                    ? `<button data-a="world" data-v="sec"><b class="warn">${BUG[S.nx.k].n} coming in ${mmss(t)}</b>, through the ${nm(node(S.nx.door))}. ${BUG[S.nx.k].d}</button>`
                    : S.n.some((n) => n.bad)
                      ? hint()
                      : S.hype
                        ? `<b class="good">${FT[S.hype.t].n} pays ${px(S.hype.t).toFixed(1)}x for ${mmss(S.hype.left)}.</b> ${S.n.some((n) => n.t === "grab" && n.ft === S.hype.t) ? "You are on it." : "Tap a Grabber to switch."}`
                        : S.job
                          ? `<button data-a="world" data-v="jobs"><b>${jobText(S.job)}:</b> ${short(S.job.got)} of ${short(S.job.n)}, ${mmss(S.job.time)} left</button>`
                          : hint();
    if ($("hint")._h !== a) {
      $("hint")._h = a;
      $("hint").innerHTML = a;
    }
    const qk =
      (S.rule === "orbit"
        ? `<span class="tag">${dishUp() ? "Upload" : "Download"} ${mmss(dishLeft())}</span>`
        : "") +
      (S.un.over && !sel
        ? B(
            "over",
            1,
            S.ov > 0 ? "Overdrive " + mmss(S.ov) : S.ovc > 0 ? "Overdrive in " + mmss(S.ovc) : "Overdrive",
            S.ov > 0 || S.ovc > 0 ? "" : "go",
            S.ovc > 0,
          )
        : "") +
      ((S.ix.length || S.nx) && !sel
        ? B(
            "lock",
            1,
            locking
              ? "Cancel lock"
              : S.lk
                ? "Locked, " + Math.ceil(S.lk.left) + "s"
                : S.lkc > 0
                  ? "Lock in " + Math.ceil(S.lkc) + "s"
                  : "Lock a node",
            locking ? "" : "go",
            !locking && S.lkc > 0,
          )
        : "");
    if ($("quick")._h !== qk && !press) {
      $("quick")._h = qk;
      $("quick").innerHTML = qk;
    }
    if (locking && !(S.ix.length || S.nx)) {
      locking = false;
      marks();
    }
    const cr =
        LV && chip(LV)
          ? B("leave", 1, "&lsaquo; " + (chip(LV).p ? esc(chip(chip(LV).p).name) : "Board")) +
            `<span><b>${esc(chip(LV).name)}</b> <span class="dim">${seats(LV)} of ${capOf(LV)} nodes</span></span>`
          : "",
      ce = $("crumb");
    if (ce._h !== cr && !press) {
      ce._h = cr;
      ce.innerHTML = cr;
      ce.hidden = !cr;
    }
    const b = sel
      ? B("unsel", 1, "Cancel", "", "", 'style="grid-column:span 2"') +
        B(
          "pack",
          1,
          "Make a chip, " + m$(chipCost()),
          "go",
          !!packInfo([...sel], LV).err || S.cash < chipCost(),
          'style="grid-column:span 3"',
        )
      : B(
          "sheet",
          "add",
          "Add",
          Object.keys(ND).some((t) => open(t) && !count(t) && S.cash >= price(t)) ? "dot" : "",
        ) +
        B("sheet", "res", "Research", avail() ? "dot" : "") +
        B("sheet", "shop", "Shops", shopOk() ? "dot" : "") +
        B("world", "", "World", S.mk && !S.job && !S.seen.jobs ? "dot" : "") +
        B(
          "fit",
          1,
          '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 7V2h5M13 2h5v5M18 13v5h-5M7 18H2v-5" stroke="currentColor" stroke-width="2.200" fill="none"/></svg>',
          "",
          false,
          'aria-label="Show everything" style="width:46px"',
        );
    const mx = $("max");
    mx.hidden = !!sel || (S.earn < 400 && !S.boots);
    setT(mx, S.max ? "Buying max" : "Buying 1");
    mx.setAttribute("aria-pressed", !!S.max);
    if (b !== barH && !press) $("bar").firstChild.innerHTML = barH = b;
  }
  /* ---------- sheets ---------- */
  const hd = (t, r = "") => `<div class="top"><h2 id="dt">${t}</h2>${r}${B("close", 1, "Close")}</div>`,
    meter = (n, a, b, u) =>
      `<div><div class="lab"><span>${n}</span><span class="${a > b ? "bad" : ""}">${short(a)} of ${short(b)}${u}</span></div><div class="mt"><i class="${a > b ? "r" : ""}" style="width:${clamp(b ? (a / b) * 100 : a ? 100 : 0, 0, 100)}%"></i></div></div>`;
  const SH = {
    add() {
      const T = Object.keys(ND).filter((t) => open(t)),
        L = Object.keys(ND).filter((t) => NEED[t] && !has(NEED[t]));
      const fl = full(LV),
        G = LV && chip(LV),
        plan = (b, k, t) =>
          b
            ? B(
                "plan",
                k,
                `<span>${t}<span>${pl(nn(b), "node")}, wired the same way. Builds itself as you can afford it.</span></span><i>Build</i>`,
                "tog can",
              )
            : "";
      return (
        hd("Add a node") +
        (G
          ? `<div class="it"><div class="lab"><span>Room in ${esc(G.name)}</span><span class="${fl ? "warn" : ""}">${seats(LV)} of ${capOf(LV)} nodes</span></div><div class="lab"><span>Pins</span><span>${pinsOf(LV).length} of ${pinCap(LV)}</span></div><div class="acts">${B("size", LV, "Make it bigger, " + m$(sizeCost(LV)), fl && S.cash >= sizeCost(LV) ? "go" : "", S.cash < sizeCost(LV))}${B("sheet", "pins", "Add a pin", "", pinsOf(LV).length >= pinCap(LV))}</div></div>`
          : `<div class="it"><div class="lab"><span>Board space</span><span class="${fl ? "warn" : ""}">${seats(0)} of ${cap()} nodes</span></div><div class="acts">${B("board", 1, "Make room for " + (S.rule === "tight" ? "more" : "4 more") + ", " + m$(boardCost()), fl && S.cash >= boardCost() ? "go" : "", S.cash < boardCost())}</div></div>`) +
        (has("chip")
          ? `<div class="it"><h3>Chips</h3><p class="sm dim">Pack 2 to 8 nodes into one. It takes one space, and one cable can feed everything inside, which saves RAM too.</p><div class="acts">${B("select", 0, "Make a chip, " + m$(chipCost()), "go", S.cash < chipCost() || seats(LV) < 2)}${S.lib.length ? B("sheet", "lib", "Saved designs (" + S.lib.length + ")") : ""}</div></div>`
          : "") +
        (S.plan
          ? B("stop", 1, "Stop rebuilding")
          : S.n.length < 8 && !S.g.length && !LV
            ? plan(S.last, "last", "Your board from last run") + plan(S.bp, "bp", "Your saved blueprint")
            : "") +
        T.map((t) =>
          B(
            "add",
            t,
            `<span>${ND[t].n}${count(t) ? ' <span style="display:inline">(' + count(t) + ")</span>" : ""}<span>${ND[t].d}</span></span><i>${m$(price(t))}</i>`,
            "tog" + (S.cash >= price(t) && !fl ? " can" : ""),
            S.cash < price(t) || fl,
          ),
        ).join("") +
        (L.length
          ? `<p class="sm dim">Research opens ${L.slice(0, 3)
              .map((t) => ND[t].n)
              .join(", ")}${L.length > 3 ? " and more" : ""}.</p>`
          : "") +
        (S.n.length > 7 && !LV
          ? `<div class="it"><h3>Blueprint</h3><p class="sm dim">Saves every node, chip and cable, not levels or parts. ${S.bp ? "You have one with " + pl(nn(S.bp), "node") + "." : ""} It survives a reboot.</p><div class="acts">${B("snap", 1, "Save this board")}${S.bp && !S.plan && !S.g.length ? B("plan", "bp", "Build the saved one") : ""}</div></div>`
          : "")
      );
    },
    res() {
      const o = Object.keys(RS)
          .filter((r) => r !== "boot")
          .sort((a, b) => rcost(a) - rcost(b)),
        A = o.filter(canRes),
        L = o
          .filter((r) => !has(r) && !A.includes(r))
          .sort((a, b) => tierOk(b) - tierOk(a) || rcost(a) - rcost(b)),
        D = o.filter(has);
      return (
        hd("Research") +
        `<p class="dim">You have ${short(S.rp)}. ${S.n.some((n) => n.t === "lab") ? "" : "Build a Lab to earn it."}</p>` +
        A.map((r) =>
          B(
            "res",
            r,
            `<span>${RS[r].n}<span>${RS[r].d}</span></span><i>${short(rcost(r))}</i>`,
            "tog" + (S.rp >= rcost(r) ? " can" : ""),
            S.rp < rcost(r),
          ),
        ).join("") +
        (L.length
          ? `<h3>Later</h3>${L.map((r) => `<p class="sm"><b>${RS[r].n}</b> <span class="dim">${tierOk(r) ? "needs " + RS[needs(r)].n + ". " + RS[r].d : "opens after " + pl(RS[r].t - tier(), "more reboot") + "."}</span></p>`).join("")}`
          : "") +
        (D.length ? `<h3>Done</h3><p class="sm dim">${D.map((r) => RS[r].n).join(", ")}.</p>` : "")
      );
    },
    shop() {
      const T = [
        ["x", "hack", "exp"],
        ["p", "code", "patch"],
        ["k", "boot", "ker"],
      ].filter((t) => (t[0] === "k" ? S.kt || canBoot() : has(t[1])));
      if (!T.length)
        return (
          hd("Shops") +
          "<p>Hacking opens the first shop. Coding opens another, and rebooting opens the last one.</p>"
        );
      const t = T.find((t) => t[0] === shopT) || T[0],
        s = t[0];
      return (
        hd("Shops") +
        `<div class="chips">${T.map((x) => B("shopt", x[0], SHOP[x[0]].n + " (" + S[x[2]] + ")", "", false, `aria-pressed="${x[0] === s}"`)).join("")}</div>` +
        Object.entries(SHOP[s].c)
          .map(([k, c]) =>
            B(
              "shop",
              s + ":" + k,
              `<span>${c[0]}${sh(s, k) ? ' <span style="display:inline">level ' + sh(s, k) + "</span>" : ""}<span>${c[1]}</span></span><i>${sb(s, k)[1]}${xn(sb(s, k)[0])}</i>`,
              "tog" + (S[t[2]] >= shopCost(s, k) ? " can" : ""),
              S[t[2]] < shopCost(s, k),
            ),
          )
          .join("") +
        (s === "x"
          ? '<p class="sm dim">Rival crews and Banks pay exploits. Tap a Target to pick who to hit.</p>'
          : s === "p"
            ? `<p class="sm dim">The Compiler makes patches. The next one is ${Math.floor((S.px / patchNeed()) * 100)}% done.</p>`
            : '<p class="sm dim">These stay forever, through every reboot.</p>') +
        (canBoot()
          ? `<div class="it"><h3>Reboot</h3><p class="sm">Move somewhere new. You keep kernel points, what you bought with them, and your blueprints. You would get ${pl(kerGain(), "point")} right now.</p><div class="acts">${B("sheet", "boot", "Reboot", "", kerGain() < 1)}</div></div>`
          : "")
      );
    },
    boot() {
      const x = Object.values(RS).find((x) => x.t === tier() + 1),
        L = offerRules();
      return (
        hd("Move on") +
        `<p>This run took <b>${Math.floor(S.t / 3600) ? Math.floor(S.t / 3600) + "h " : ""}${Math.floor(S.t / 60) % 60}m</b> of play. Rebooting leaves your nodes, money, research, exploits and patches behind. Blueprints, chip designs and job unlocks come with you.</p>${x ? `<p><b class="good">The next run opens ${x.n}.</b></p>` : ""}<h3>Where to?</h3>` +
        L.map((k) =>
          B(
            "reboot",
            k,
            `<span>${RULE[k].n}${S.beat[k] ? ' <span style="display:inline">finished before</span>' : ""}<span>${RULE[k].d}</span></span><i>${pl(Math.max(1, Math.floor(kerGain())), "point")}</i>`,
            "tog can",
          ),
        ).join("") +
        `<p class="sm dim">The points are for this run, so they are the same wherever you go. Prices rise with your perks, so nothing comes free. The first time you finish a place, everything sells for 25% more, forever.</p>`
      );
    },
    news5() {
      return (
        hd("Every reboot is a new place") +
        `<p>Runs no longer end by waiting for research. Each one has <b>goals</b> and a <b>final test</b>, under World.</p><p>When you reboot, you pick from three places. Each has its own physics, colors and goals, so your old layout will not just work.</p><p>${canBoot() ? '<b class="good">You already unlocked Reboot</b>, so you can move whenever you like.' : "Your current run finishes with goals too."}</p><p>Leveling is slower after a reboot now. Prices rise along with your kernel perks.</p><div class="acts">${B("world", "goals", "See your goals", "go")}</div>`
      );
    },
    chip() {
      const g = chip(sheet[1]);
      if (!g) return "";
      const D = deep(g.id),
        bad = D.filter((n) => n.bad),
        T = D.filter((n) => okWhy(n) && !n.bad).slice(0, 4),
        saved = S.lib.find((d) => d.name === g.name);
      return (
        hd(esc(g.name)) +
        `<label class="st" style="gap:4px"><span class="sm dim">Name</span><input id="cname" data-g="${g.id}" maxlength="18" autocomplete="off" value="${esc(g.name)}"></label>${bad.length ? `<p class="bad">${bad.map((n) => ND[n.t].n).join(", ")} infected.</p><div class="acts">${B("cleanc", g.id, "Clean everything inside", "go")}</div>` : ""}<p>${parts(g.id) || "Empty"}</p><p class="sm dim">${seats(g.id)} of ${capOf(g.id)} nodes, ${pinsOf(g.id).length} of ${pinCap(g.id)} pins.</p>${T.map((n) => `<p class="sm"><span class="warn">${ND[n.t].n}:</span> ${okWhy(n).toLowerCase()}.</p>`).join("")}<div class="acts">${B("enter", g.id, "Open it", "go")}${B("save", g.id, saved ? "Update saved design" : "Save this design")}</div>${has("auto") ? `<div class="acts">${B("autoc", g.id + ":1", "Autopilot on inside")}${B("autoc", g.id + ":0", "Off")}</div>` : ""}<div class="acts">${B("size", g.id, "Make it bigger, " + m$(sizeCost(g.id)), "", S.cash < sizeCost(g.id))}${B("unpack", g.id, "Unpack")}${B("sheet", "junk:" + g.id, "Sell")}</div>`
      );
    },
    junk() {
      const g = chip(+sheet[1]);
      if (!g) return "";
      return (
        hd("Sell " + esc(g.name) + "?") +
        `<p>Everything inside goes with it: ${parts(g.id)}.</p><div class="acts">${B("junk", g.id, "Sell it all", "go")}</div>`
      );
    },
    lib() {
      const L = S.lib;
      return (
        hd("Saved designs") +
        (L.length ? "" : "<p>Nothing saved. Tap a chip, then Save this design.</p>") +
        L.map((d, i) => {
          const a = designCost(d, false),
            b = designCost(d, true),
            fl = full(LV),
            m = {};
          d.n.forEach((n) => {
            if (!n.io) m[ND[n.t].n] = (m[ND[n.t].n] || 0) + 1;
          });
          return `<div class="it"><h3>${esc(d.name)}</h3><p class="sm dim">${Object.entries(m)
            .map(([k, v]) => k + (v > 1 ? " x" + v : ""))
            .join(
              ", ",
            )}</p>${a.no ? `<p class="sm warn">You cannot build ${a.no} right now.</p>` : ""}<div class="acts">${B("stamp", i + ":0", "Level 1, " + m$(a.c), S.cash >= a.c && !a.no && !fl ? "go" : "", !!a.no || fl || S.cash < a.c)}${B("stamp", i + ":1", "Same levels, " + (b.no ? "locked" : m$(b.c)), "", !!b.no || fl || S.cash < b.c)}${B("forget", i, "Forget")}</div></div>`;
        }).join("") +
        (full(LV)
          ? '<p class="warn">There is no room here for another chip.</p>'
          : '<p class="sm dim">A copy comes with its pins unplugged. Designs survive a reboot.</p>')
      );
    },
    pins() {
      const K = Object.keys(FLOW).filter((k) => k !== "gpu" || has("gpu")),
        R = (io) => `<div class="chips">${K.map((k) => B("pin", io + ":" + k, FLOW[k])).join("")}</div>`;
      return (
        hd("Add a pin") +
        `<p class="dim">Pins are how cables get in and out of a chip.</p><h3>Bring in</h3>${R("in")}<h3>Send out</h3>${R("out")}`
      );
    },
    pin() {
      const p = node(sheet[1]);
      if (!p) return "";
      return (
        hd(p.io === "in" ? "Input pin" : "Output pin") +
        `<p>${p.io === "in" ? "Anything plugged into this pin outside goes to every node you connect it to in here." : "Whatever reaches this pin comes out of the chip."} It carries ${FLOW[p.k].toLowerCase()}.</p><div class="acts">${B("unpin", p.id, "Remove this pin")}</div>`
      );
    },
    news() {
      return (
        hd("Hardwired changed") +
        `<p>Your game carried over, with a few things added so it keeps running.</p><p><b>Scanners split files.</b> Infected ones come out separately and need somewhere to go. I put in a Shredder. You can earn more by repairing or studying them.</p>${S.n.some((n) => n.t === "dec") ? "<p><b>Video and up arrive locked.</b> I put a Decryptor after your Grabber. It may need levels.</p>" : ""}<p><b>Tap a cable</b> to decide how much it gets.</p><p><b>Tap a Target</b> to pick who to hit.</p><p><b>Boards have limited space.</b> Make room under Add.</p>`
      );
    },
    cable() {
      const c = S.c.find((c) => c.id === sheet[1]);
      if (!c) return "";
      const a = node(c.a),
        b = node(c.b),
        q = S.c.filter((x) => x.a === c.a && x.k === c.k).length;
      const T = (sheet[2] || []).map((i) => S.c.find((c) => c.id === i)).filter(Boolean);
      return (
        hd(FLOW[c.k]) +
        (T.length > 1
          ? `<p>${nm(a)} feeds ${T.length} nodes here. Pick a cable.</p><div class="chips">${T.map((x) => B("pickc", x.id, "To " + nm(node(x.b)), "", false, `aria-pressed="${x.id === c.id}"`)).join("")}</div>`
          : `<p>${nm(a)} to ${nm(b)}</p>`) +
        `<h3>How much it gets</h3><div class="chips">${SHARE.map((x, i) => B("share", c.id + ":" + i, x[0], "", false, `aria-pressed="${(c.sh ?? 2) === i}"`)).join("")}</div><p class="sm dim">${q > 1 ? `${q} cables leave this dot. First is served before the others. Trickle takes a fifth of an even share.` : "This is the only cable from this dot, so it gets everything. Shares matter once there are two."} Whatever a node cannot use goes to the rest.${S.rule === "fade" && (c.k === "comp" || c.k === "gpu") ? " <b>" + Math.round(fadeOf(c) * 100) + "% of the signal gets through.</b> Shorter cables lose less." : ""}</p><div class="acts">${B("cutc", c.id, "Cut this cable")}</div>`
      );
    },
    world() {
      const T = [
          ["goals", "Goals"],
          ["jobs", "Jobs"],
          ["mkt", "Prices"],
          ["sec", "Defense"],
        ],
        head =
          hd("World") +
          `<div class="chips">${T.map((t) => B("world", t[0], t[1], "", false, `aria-pressed="${tab === t[0]}"`)).join("")}</div>`;
      if (tab === "goals") {
        const e = RULE[S.rule]?.env ? RULE[S.rule] : null,
          tm = (g) => ["craft", "mix", "floor", "heat", "fade", "dark"].includes(g.k),
          m = goalsMet(),
          wait = (S.bossC || 0) - S.t;
        return (
          head +
          `<h3>${placeName()}</h3><p>${e ? e.d : S.rule !== "none" ? RULE[S.rule].n + ". " + RULE[S.rule].d : "Where everyone starts. Nothing strange about it."}</p>` +
          (S.goals || [])
            .map(
              (g) =>
                `<div><div class="lab"><span style="flex:1;min-width:0">${g.done ? '<b class="good">Done.</b> ' : ""}${goalText(g)}</span><span style="white-space:nowrap;flex:none;padding-left:10px">${tm(g) ? Math.floor(g.got) + " of " + g.n + "s" : short(Math.floor(g.got * 10 + 1e-6) / 10) + " of " + g.n}</span></div><div class="mt"><i style="width:${clamp((g.got / g.n) * 100, 0, 100)}%"></i></div></div>`,
            )
            .join("") +
          `<div class="it"><h3>Final test</h3><p>${S.won ? "Passed." : S.boss ? "Running now." : "Waves of intruders for two and a half minutes. If too many nodes are infected at once, you fail and can try again. Stay on it and clean as they hit."}</p><div class="acts">${canBoot() ? B("sheet", "boot", "Pick your next place", "go") : B("test", 1, m ? (wait > 0 ? "Ready in " + Math.ceil(wait) + "s" : "Start the test") : "Finish your goals first", m && !(wait > 0) ? "go" : "", !m || wait > 0 || !!S.boss)}</div></div>`
        );
      }
      if (tab === "sec") {
        if (S.atkN === undefined)
          return (
            head +
            "<p>Nobody has noticed you yet. That changes once you have money and Firewall researched.</p>"
          );
        const F = S.n.filter((n) => n.t === "fw");
        return (
          head +
          (S.ix.length
            ? `<p class="bad"><b>${pl(S.ix.length, "intruder")} inside right now.</b></p>`
            : S.nx
              ? `<p><b class="warn">${BUG[S.nx.k].n} in ${mmss(Math.max(0, S.atkT))}</b>, through the ${nm(node(S.nx.door))}.</p>`
              : `<p>The next break-in is about <b>${mmss(Math.max(0, S.atkT - 45))}</b> from being spotted.</p>`) +
          `<p>Intruders walk along your cables. A Firewall hurts one at a time, and only inside its circle. Inside a chip, it covers the whole chip.</p>${F.length ? F.map((n, i) => `<div class="lab"><span>Firewall ${i + 1}${n.g ? ", in " + esc(chip(n.g)?.name || "") : ""}</span><span>${short(n.df || 0)} a second</span></div>`).join("") : '<p class="warn">You have no Firewall.</p>'}${S.smpL ? `<p class="sm dim">Your Sandbox makes them ${Math.round((Math.pow(1.12, S.smpL) - 1) * 100)}% stronger.</p>` : ""}<h3>Who shows up</h3>${Object.values(
            BUG,
          )
            .map((b) => `<p class="sm"><b>${b.n}:</b> ${b.d}</p>`)
            .join(
              "",
            )}<p class="sm dim">They bring about as much strength as you can handle, so placing Firewalls well matters more than levels. When one gets in, you can lock a node or cut a cable ahead of it.</p><p>Stopped ${S.held}, let in ${S.lost}.</p>`
        );
      }
      if (!S.mk)
        return (
          head +
          "<p>Nobody cares about you yet. Earn $20,000 in this run and the market and its jobs open up.</p>"
        );
      if (tab === "mkt")
        return (
          head +
          "<p>The more of your income comes from one file type, the less it pays. Leave it alone and it recovers.</p>" +
          (S.hype
            ? `<p><b class="good">${FT[S.hype.t].n} is in demand</b> for ${mmss(S.hype.left)}.</p>`
            : "") +
          kinds()
            .map((t) => {
              const p = px(t);
              return `<div><div class="lab"><span>${FT[t].n}${S.ms[t] > 0.05 ? ' <span class="dim">' + Math.round(S.ms[t] * 100) + "% of your sales</span>" : ""}</span><span class="${p < 0.75 ? "bad" : p > 1.2 ? "good" : ""}">${p.toFixed(2)}x</span></div><div class="mt"><i class="${p < 0.75 ? "r" : ""}" style="width:${clamp((p / 1.5) * 100, 0, 100)}%"></i></div></div>`;
            })
            .join("") +
          '<p class="sm dim">Running two or three types at once keeps them all high. Now and then one type jumps to 2.5 times more for two minutes.</p>'
        );
      const rw = (j) =>
          j.un && !S.un[j.un]
            ? `<b class="good">Unlocks ${UN[j.un].n}.</b> ${UN[j.un].d}`
            : (() => {
                const p = jobPay();
                return `Pays ${m$(p.cash)}${p.exp ? " and " + pl(p.exp, "exploit") : ""}.`;
              })(),
        got = Object.keys(UN).filter((k) => S.un[k]);
      return (
        head +
        (S.job
          ? `<div class="it"><h3>${jobText(S.job)}</h3>${meter("Done", S.job.got, S.job.n, "").replace('class="bad"', "").replace('class="r"', "")}<p>${mmss(S.job.time)} left. ${rw(S.job)}</p><div class="acts">${B("drop", 1, "Give up")}</div></div>`
          : "<p>Pick one job at a time. What you unlock is yours forever, even through a reboot.</p>" +
            S.jobs
              .map(
                (j, i) =>
                  `<div class="it"><h3>${jobText(j)}</h3><p>${rw(j)}</p><p class="sm dim">${Math.round(j.time / 60)} minutes.${j.k === "order" && j.need & 32 ? " Repaired files come from a Quarantine." : ""}${j.k === "order" && j.ban ? " Files that break the rule still sell, but do not count." : ""}</p><div class="acts">${B("job", i, "Take it", "go")}</div></div>`,
              )
              .join("") +
            `<div class="acts">${B("swap", 1, S.t < (S.jobC || 0) ? "New jobs in " + mmss(S.jobC - S.t) : "Show me other jobs", "", S.t < (S.jobC || 0))}</div>`) +
        `<p class="sm dim">${got.length ? "Unlocked: " + got.map((k) => UN[k].n).join(", ") + ". " : ""}${got.length} of ${Object.keys(UN).length}, ${pl(S.done || 0, "job")} done.</p>`
      );
    },
    news3() {
      return (
        hd("Fewer things to level") +
        `<p>Nodes that only move files no longer have levels. Grabbers, Senders, Packers, Decryptors, Warehouses and Honeypots now keep up with whatever you send them.</p>${sheet[1] > 0 ? `<p>You got <b class="good">${m$(sheet[1])}</b> back for the levels you had bought.</p>` : ""}<p>What limits you now is your <b>Line</b>, your <b>Rigs</b>, and the nodes that do the real work.</p>`
      );
    },
    news4() {
      return (
        hd("Reboots go deeper") +
        `<p>Later runs were just the same run, only faster. Now each reboot opens something new, and the next reboot sits behind it.</p><p><b class="good">Open now: Simulations</b>, after Games. They need a new node, the Renderer.</p><p>After that come <b>Minds</b>, with a Medic that cleans infected nodes, and <b>Worlds</b>, with a third Line.</p><p>Closing the game still earns money at half speed, but no research.</p>`
      );
    },
    news2() {
      return (
        hd("Sitting still got harder") +
        `<p>Your game carried over. Three things are new, and they are all under <b>World</b>.</p><p><b>Prices move.</b> Sell only one file type and it pays less and less. Run a few, or switch.</p><p><b>Intruders walk your cables.</b> A Firewall only covers the circle around it now, so move yours next to the nodes you care about.</p><p><b>Jobs unlock new abilities</b> you keep forever.</p><div class="acts">${B("world", "jobs", "See the jobs", "go")}</div>`
      );
    },
    power() {
      const [q, c] = mb();
      return (
        hd("Power") +
        meter("Your rigs want", wantW(), mainsW(), " W") +
        (wantW() > mainsW() ? '<p class="bad">Rigs that do not fit stay off. The newest go first.</p>' : "") +
        S.n
          .filter((n) => n.t === "rig")
          .map(
            (n, i) =>
              `<div class="lab"><span>Rig ${i + 1}${n.on ? "" : ' <span class="warn">off</span>'}</span><span>${short(rigW(n))} W</span></div>`,
          )
          .join("") +
        `<div class="acts">${B("mains", 1, "Upgrade to " + short(mainsW() * Math.pow(1.6, q)) + " W for " + m$(c), "go", S.cash < c)}</div>`
      );
    },
    help() {
      return (
        hd("Hardwired") +
        `<p><b>Follow the yellow text.</b> It says what is holding a node back. Fix that, and something else becomes the slow part.</p><p><b>Cables:</b> drag from a dot on the right to a matching dot on the left, or tap both. One dot can feed many nodes, and each input grows a new port when you use one. Tap a cable to choose how much it gets, or to cut it.</p><p><b>Board:</b> drag the background to move around, pinch to zoom, and drag a node to move it.</p><p><b>Chips:</b> pack nodes that belong together from the Add menu. Open a chip to work inside it, or save its design and build more.</p><p><b>World:</b> your goals, plus prices, jobs and break-ins. Selling one file type drives its price down, and intruders walk your cables until a Firewall gets them.</p><p><b>Rigs:</b> the CPU makes compute, RAM decides how many cables the rig can feed, and the power supply has to cover it all. A disk keeps you earning while you are away, currently ${short(awayH())} hours at half speed.</p><p class="sm dim">Sold ${short(S.sold)} files and earned ${m$(S.earn)} in total.${S.rule !== "none" ? " This run: " + RULE[S.rule].n + ". " + RULE[S.rule].d : ""}${S.boots ? " Rebooted " + pl(S.boots, "time") + "." : ""}</p><div class="acts">${B("sheet", "wipe", "Erase everything")}</div>`
      );
    },
    wipe() {
      return (
        hd("Erase everything?") +
        `<p>This deletes your whole game, kernel points included.</p><div class="acts">${B("wipe", 1, "Erase it")}</div>`
      );
    },
    away() {
      const a = sheet[1];
      return (
        hd("Welcome back") +
        `<p>Your machines ran for ${a.h >= 1 ? short(a.h) + " hours" : Math.round(a.h * 60) + " minutes"} at half speed. Research waits for you.</p><p><b class="good">+${m$(a.c)}</b>${a.r > 1 ? ' and <b class="good">+' + short(a.r) + " research</b>" : ""}</p>${a.full ? '<p class="sm dim">They stopped because of disk space. Bigger disks in your rigs keep them going longer.</p>' : ""}`
      );
    },
    node() {
      const n = node(sheet[1]);
      if (!n) return "";
      const D = ND[n.t],
        h = hd(D.n) + `<p class="dim">${D.d}</p>`,
        sell =
          n.t === "line" && count("line") < 2
            ? ""
            : `<div class="acts">${B("sell", n.id, "Sell for " + m$(Math.round(D.$ * Math.pow(D.g, Math.max(0, count(n.t) - 1 - (["line", "grab", "send"].includes(n.t) ? 1 : 0)))) * 0.5))}</div>`;
      if (n.bad)
        return (
          hd(D.n) +
          `<p>Someone got in and stopped it. Cleaning throws away the files inside.</p><div class="acts">${B("clean", n.id, "Clean it", "go")}</div>`
        );
      if (n.t === "rig") {
        const s = slots(n),
          cab = S.c.filter((c) => c.a === n.id).length;
        return (
          h +
          `<div class="pcb">${s
            .map((k, i) => {
              const t = n.hw[i],
                x = HW[k],
                [qn, c] = pb(n, i),
                v = (q) => short(x.v(q)) + x.u + (x.w(q) ? ", " + short(partW(k, q)) + " W" : "");
              return B(
                "part",
                n.id + ":" + i,
                `${x.n}${t ? " " + t : ""}<small>${t ? v(t) : "Empty"}</small><small>${t ? (qn > 1 ? "+" + qn + ": " : "Next: ") + v(t + qn) : "Gives " + v(1)}</small><span class="pay">${m$(c)}</span>`,
                t ? "on" : "",
                S.cash < c,
              );
            })
            .join(
              "",
            )}</div>${meter("Power supply", rigW(n), rigSum(n, "psu"), " W")}${meter("Cables RAM can feed", cab, Math.floor(rigSum(n, "ram") + 0.01), "")}${n.why ? `<p class="warn">${n.why}.</p>` : ""}${n.cs < 2 && has(n.cs ? "case3" : "case2") ? `<div class="acts">${B("grow", n.id, "Move to a case with " + (n.cs ? 14 : 8) + " slots for " + m$(caseCost(n)), "go", S.cash < caseCost(n))}</div>` : ""}${sell}`
        );
      }
      let x = "";
      if (n.t === "grab")
        x = `<h3>What to fetch</h3><div class="chips">${FT.map((f, i) => (FNEED[i] && !has(FNEED[i]) ? "" : B("kind", n.id + ":" + i, f.n + (S.mk ? " " + px(i).toFixed(1) + "x" : ""), "", false, `aria-pressed="${n.ft === i}"`))).join("")}</div><p class="sm dim">Size ${short(FT[n.ft].s)}, worth ${m$(FT[n.ft].v)}. ${FT[n.ft].r ? `<b class="warn">${FT[n.ft].r}</b>` : ""} Bigger files pay more for the same bandwidth, but need more compute per file.</p>${S.un.broker ? `<div class="acts">${B("bk", n.id, n.bk ? "Broker is on" : "Broker is off", "", false, `aria-pressed="${!!n.bk}"`)}</div><p class="sm dim">The Broker switches this Grabber to whatever pays best. It cannot tell if the rest of your setup is ready for it.</p>` : ""}`;
      if (n.t === "vault")
        x = `<h3>Let files go when the price reaches</h3><div class="chips">${[0.1, 0.8, 1, 1.2, 1.4, 2].map((p) => B("th", n.id + ":" + p, p < 0.5 ? "Any price" : p + "x", "", false, `aria-pressed="${(n.th || 1.2) === p}"`)).join("")}</div><p class="sm dim">Prices only pass 1.5x during a demand jump.</p>`;
      if (n.buf && Object.values(n.buf).some((v) => v > 0.05))
        x += `<p class="sm dim">Waiting inside: ${Object.entries(n.buf)
          .filter((e) => e[1] > 0.05)
          .slice(0, 4)
          .map(([k, v]) => short(v) + " " + FT[+k.split("|")[0]].n.toLowerCase())
          .join(", ")}.</p>`;
      if (n.t === "tgt")
        x =
          `<h3>Who to hit</h3>` +
          Object.keys(WHO)
            .map((w) => {
              const o = { ...n, who: w },
                on = (n.who || "crew") === w,
                shut = w === "bank" && !(S.bank > 0);
              return B(
                "who",
                n.id + ":" + w,
                `<span>${WHO[w].n} <span style="display:inline">level ${tLv(o)}</span><span>${WHO[w].d}</span><span>Wall ${short(tWall(o))}, core ${short(tCore(o))}. Pays ${m$(tPay(o))}${tRes(o) ? ", " + short(tRes(o)) + " research" : ""}${tExp(o) ? ", " + pl(tExp(o), "exploit") : ""}.</span></span><i>${on ? "Current" : shut ? "Closed" : w === "bank" ? mmss(S.bank) : "Hit"}</i>`,
                "tog" + (on ? "" : " can"),
                shut || on,
              );
            })
            .join("") +
          '<p class="sm dim">You get 45 seconds a try. Winning makes that one tougher, and losing eases it.</p>';
      if (n.t === "line")
        x = `<div class="acts">${B("lvd", n.id, "More download" + xn(lb(n, "down")[0]) + " " + m$(lb(n, "down")[1]), "go", S.cash < lvlCost(n, "down"))}${B("lvu", n.id, "More upload" + xn(lb(n, "up")[0]) + " " + m$(lb(n, "up")[1]), "go", S.cash < lvlCost(n, "up"))}</div>`;
      else if (FIX[n.t])
        x += `<p class="sm">${n.t === "grab" || n.t === "send" ? "Runs as fast as your Line lets it. Nothing to level." : n.t === "honey" ? "Works the same at any size. Nothing to level." : n.t === "vault" ? "Takes files at any speed. Its size grows with your Lines." : "Handles any amount, as long as it gets enough compute. Nothing to level."} ${okWhy(n) && n.st !== "Short on download" ? `<span class="warn">${okWhy(n)}.</span>` : ""}</p>`;
      else if (D.lc)
        x += `<p class="sm">Speed ${short(speed(n))}. ${lb(n)[0] > 1 ? "After " + lb(n)[0] + " levels" : "Next level"} ${short(speed(n) * Math.pow(1.5, lb(n)[0]))}. ${n.st ? `<span class="warn">${okWhy(n)}.</span>` : ""}</p><div class="acts">${B("lv", n.id, (lb(n)[0] > 1 ? "+" + lb(n)[0] + " levels " : "Level up ") + m$(lb(n)[1]), "go", S.cash < lvlCost(n))}${has("auto") ? B("auto", n.id, n.auto ? "Autopilot is on" : "Autopilot is off", "", false, `aria-pressed="${!!n.auto}"`) + B("autoall", n.auto ? 0 : 1, n.auto ? "Turn off everywhere" : "Turn on everywhere") : ""}</div>`;
      return (
        h + x + (has("chip") ? `<div class="acts">${B("select", n.id, "Pack into a chip")}</div>` : "") + sell
      );
    },
  };
  function drawSheet(force) {
    const h = sheet ? SH[sheet[0]]() : "";
    if (h === shown || (press && !force)) return;
    if (!force && document.activeElement?.id === "cname") return;
    const y = dlg.scrollTop,
      k = JSON.stringify(sheet?.[0]) + (typeof sheet?.[1] === "number" ? sheet[1] : ""),
      same = dlg.dataset.k === k;
    shown = h;
    dlg.innerHTML = h ? `<div class="st">${h}</div>` : "";
    dlg.dataset.k = k;
    if (!h || sheet[0] !== "cable") cutId = null;
    if (h) {
      if (!dlg.open) dlg.showModal();
      dlg.scrollTop = same ? y : 0;
    } else if (dlg.open) dlg.close();
  }
  /* ---------- board drawing ---------- */
  const STEP = 12;
  let ways = new Map(),
    knots = [];
  const line = (p) => {
    const l = [0];
    for (let i = 1; i < p.length; i++)
      l.push(l[i - 1] + Math.abs(p[i][0] - p[i - 1][0]) + Math.abs(p[i][1] - p[i - 1][1]));
    return { p, l, len: l.at(-1) };
  };
  const at = (w, d) => {
    let i = 1;
    while (i < w.l.length - 1 && w.l[i] < d) i++;
    const a = w.p[i - 1],
      b = w.p[i],
      t = (d - w.l[i - 1]) / (w.l[i] - w.l[i - 1] || 1);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
  const elbow = (p, q) => {
    if (q[0] >= p[0] + 48) {
      const m = (p[0] + q[0]) / 2;
      return line([p, [m, p[1]], [m, q[1]], q]);
    }
    const m = (p[1] + q[1]) / 2;
    return line([p, [p[0] + 24, p[1]], [p[0] + 24, m], [q[0] - 24, m], [q[0] - 24, q[1]], q]);
  };
  const way = (c) => {
    const a = node(c.a),
      b = node(c.b);
    if (!a || !b) return null;
    const w = ways.get(ck(c));
    if (w && !(act?.k === "node" && act.mv && [a, b].some((z) => z === act.n || (z.io && z.g === act.n.id))))
      return w;
    return elbow(portXY(a, c.k, true), portXY(b, c.k, false, ck(c)));
  };
  /* nodes never cover each other: whatever is underneath moves down */
  function settle() {
    const L = [...V].sort((a, b) => a.y - b.y || a.x - b.x);
    for (let i = 0; i < L.length; i++) {
      let go = true,
        k = 0;
      while (go && k++ < 60) {
        go = false;
        for (let j = 0; j < i; j++) {
          const n = L[i],
            p = L[j],
            h = nh(p);
          if (Math.abs(n.x - p.x) < 240 && n.y < p.y + h + 36 && n.y + nh(n) + 36 > p.y) {
            n.y = Math.ceil((p.y + h + 36) / 24) * 24;
            go = true;
          }
        }
      }
    }
    for (const n of V) {
      const e = refs[n.id].e;
      e.style.left = n.x + "px";
      e.style.top = n.y + "px";
    }
  }
  /* cables follow the grid. Going around nodes, sharing a lane with cables from the same dot and crossing others at right angles are all cheap; anything else costs */
  function route() {
    ways = new Map();
    knots = [];
    if (!V.length) return;
    const X = V.map((n) => n.x / STEP),
      Y = V.map((n) => n.y / STEP),
      ox = Math.floor(Math.min(...X)) - 14,
      oy = Math.floor(Math.min(...Y)) - 10,
      C = Math.ceil(Math.max(...X)) + 18 + 14 - ox,
      N = C * (Math.ceil(Math.max(...V.map((n) => (n.y + nh(n)) / STEP))) + 10 - oy);
    const wall = new Uint8Array(N),
      eh = new Int32Array(N),
      ev = new Int32Array(N),
      vo = new Int32Array(N),
      G = new Int32Array(N * 2),
      from = new Int32Array(N * 2),
      seen = new Uint16Array(N * 2);
    V.forEach((n) => {
      const a = Math.round(n.x / STEP) - ox,
        b = Math.round(n.y / STEP) - oy,
        h = Math.ceil(nh(n) / STEP);
      for (let y = b - 1; y <= b + h + 1; y++)
        for (let x = a - 1; x <= a + 19; x++) {
          const i = y * C + x,
            v = x < a || x > a + 18 || y < b || y > b + h ? 1 : 2;
          if (wall[i] < v) wall[i] = v;
        }
    });
    const KI = Object.keys(KC),
      J = VC.map((c) => {
        const a = node(c.a),
          b = node(c.b);
        if (!a || !b) return null;
        const p = portXY(a, c.k, true),
          q = portXY(b, c.k, false, ck(c));
        return {
          c,
          p,
          q,
          net: c.a * 16 + KI.indexOf(c.k) + 1,
          d: Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + (q[0] < p[0] ? 600 : 0),
        };
      })
        .filter(Boolean)
        .sort((a, b) => a.d - b.d),
      ends = new Map();
    J.forEach((o, run) => {
      const cell = (p) => (Math.round(p[1] / STEP) - oy) * C + Math.round(p[0] / STEP) - ox,
        s = cell(o.p) + 1,
        t = cell(o.q) - 1,
        tx = t % C,
        ty = (t / C) | 0,
        net = o.net,
        id = run + 1,
        H = [],
        F = [];
      const push = (f, v) => {
          let i = H.length;
          H.push(v);
          F.push(f);
          while (i) {
            const p = (i - 1) >> 1;
            if (F[p] <= f) break;
            H[i] = H[p];
            F[i] = F[p];
            i = p;
          }
          H[i] = v;
          F[i] = f;
        },
        pop = () => {
          const v = H[0],
            lv = H.pop(),
            lf = F.pop(),
            n = H.length;
          if (n) {
            let i = 0;
            for (;;) {
              let k = 2 * i + 1;
              if (k >= n) break;
              if (k + 1 < n && F[k + 1] < F[k]) k++;
              if (F[k] >= lf) break;
              H[i] = H[k];
              F[i] = F[k];
              i = k;
            }
            H[i] = lv;
            F[i] = lf;
          }
          return v;
        };
      G[s * 2] = 0;
      seen[s * 2] = id;
      from[s * 2] = -1;
      push(0, s * 2);
      const goal = t * 2,
        done = new Set();
      while (H.length) {
        const v = pop();
        if (v === goal) break;
        if (done.has(v)) continue;
        done.add(v);
        const i = v >> 1,
          d = v & 1,
          x = i % C;
        for (let k = 0; k < 4; k++) {
          const e = k >> 1,
            j = k === 0 ? i + 1 : k === 1 ? i - 1 : k === 2 ? i + C : i - C;
          if (j < 0 || j >= N || (k === 0 && x === C - 1) || (k === 1 && !x)) continue;
          const own = e ? ev[Math.min(i, j)] : eh[Math.min(i, j)];
          let c = own === net ? 1 : own ? 90 : 2;
          if (wall[j] === 2) c += 160;
          else if (wall[j]) c += own === net ? 1 : 5;
          if (vo[j] && vo[j] !== net) c += 6;
          if (own !== net) {
            const m = Math.min(i, j),
              l = e ? ev[m - 1] : eh[m - C],
              h = e ? ev[m + 1] : eh[m + C];
            if ((l && l !== net) || (h && h !== net)) c += 2;
          }
          if (e !== d) c += vo[i] && vo[i] !== net ? 50 : own === net ? 4 : 10;
          const w = j * 2 + e,
            g = G[v] + c;
          if (seen[w] !== id || g < G[w]) {
            seen[w] = id;
            G[w] = g;
            from[w] = v;
            push(g + Math.abs((j % C) - tx) + Math.abs(((j / C) | 0) - ty), w);
          }
        }
      }
      const P = [];
      for (let v = goal, k = 0; v >= 0 && k++ < 9999; v = from[v]) {
        if (P.at(-1) !== v >> 1) P.push(v >> 1);
      }
      P.push(s - 1);
      P.reverse();
      P.push(t + 1);
      const pt = (i) => [((i % C) + ox) * STEP, (((i / C) | 0) + oy) * STEP],
        pts = [];
      P.forEach((i, k) => {
        vo[i] = net;
        if (k) {
          const j = P[k - 1],
            m = Math.min(i, j);
          if (Math.abs(i - j) === 1) eh[m] = net;
          else ev[m] = net;
          const key = net + ":";
          for (const [a, b] of [
            [i, j],
            [j, i],
          ]) {
            const z = key + a;
            if (!ends.has(z)) ends.set(z, new Set());
            ends.get(z).add(b);
          }
        }
        if (!k || k === P.length - 1 || P[k + 1] - i !== i - P[k - 1]) pts.push(pt(i));
      });
      ways.set(ck(o.c), line(pts));
    });
    for (const [z, s] of ends)
      if (s.size > 2) {
        const i = +z.split(":")[1];
        knots.push([((i % C) + ox) * STEP, (((i / C) | 0) + oy) * STEP, KI[(+z.split(":")[0] - 1) % 16]]);
      }
  }
  /* intruders: drawn on whichever board you are looking at */
  function bugs() {
    const L = S.ix.map((b) => [b, spotsOf(b).find((s) => s.L === LV)]).filter((x) => x[1]),
      E = $("bugs");
    while (E.children.length < L.length) {
      const d = document.createElement("div");
      d.className = "bug";
      d.innerHTML = "<b><u></u></b><i></i>";
      E.append(d);
    }
    while (E.children.length > L.length) E.lastChild.remove();
    const hit = new Set(S.n.map((n) => n.on_).filter(Boolean)),
      z = clamp(0.62 / vz, 0.8, 3);
    L.forEach(([b, s], i) => {
      let [x, y] = s.p;
      if (b.to != null && s.q === 1) {
        const c = S.c.find((c) => (c.a === b.at && c.b === b.to) || (c.b === b.at && c.a === b.to)),
          w = c && way(c);
        if (w) {
          const q = b.p / b.T;
          [x, y] = at(w, w.len * (c.a === b.at ? q : 1 - q));
        }
      } else {
        x += i % 2 ? 26 : -26;
        y -= (i % 3) * 20;
      }
      const d = E.children[i];
      d.style.transform = `translate(${x}px,${y}px) scale(${z})`;
      d.classList.toggle("hurt", hit.has(b.id) && !still && performance.now() % 240 < 120);
      d.querySelector("u").style.width = clamp((b.hp / b.max) * 100, 0, 100) + "%";
    });
  }
  const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  function paint(now) {
    const d = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) {
      cv.width = Math.round(W * d);
      cv.height = Math.round(H * d);
    }
    g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = pal[0];
    g.fillRect(0, 0, W, H);
    const s = 48 * vz;
    g.fillStyle = pal[1];
    if (s > 13)
      for (let x = ((vx % s) + s) % s; x < W; x += s)
        for (let y = ((vy % s) + s) % s; y < H; y += s) g.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
    g.setTransform(d * vz, 0, 0, d * vz, d * vx, d * vy);
    g.lineCap = "round";
    if (
      S.ix.length ||
      S.nx ||
      (act?.k === "node" && ["fw", "medic"].includes(act.n.t)) ||
      (sheet?.[0] === "world" && tab === "sec")
    )
      for (const f of V)
        if ((f.t === "fw" && S.rule !== "dark") || f.t === "medic") {
          const [x, y] = mid(f);
          if (LV) continue;
          g.beginPath();
          g.arc(x, y, reach(), 0, 7);
          g.fillStyle = f.bad ? "#ff6a5512" : f.t === "medic" ? "#8fd0ff10" : "#f0b05a14";
          g.fill();
          g.strokeStyle = f.bad ? "#ff6a55" : f.t === "medic" ? "#8fd0ff" : "#f0b05a";
          g.lineWidth = 3;
          g.setLineDash([14, 12]);
          g.stroke();
          g.setLineDash([]);
        }
    const trace = (w) => {
        const p = w.p;
        g.beginPath();
        g.moveTo(...p[0]);
        for (let i = 1; i < p.length - 1; i++)
          g.arcTo(
            p[i][0],
            p[i][1],
            p[i + 1][0],
            p[i + 1][1],
            Math.min(9, (w.l[i] - w.l[i - 1]) / 2, (w.l[i + 1] - w.l[i]) / 2),
          );
        g.lineTo(...p.at(-1));
      },
      nets = {},
      TH = [2, 3, 4, 6, 7.5];
    g.lineJoin = "round";
    for (const c of VC) {
      const w = way(c);
      if (w) (nets[c.a + c.k] ??= []).push([c, w]);
    }
    for (const L of Object.values(nets)) {
      for (const [c, w] of L) {
        trace(w);
        g.strokeStyle = "#06120e";
        g.lineWidth = TH[c.sh ?? 2] + 4;
        g.stroke();
      }
      L.sort((a, b) => (a[0].p > 1e-4) - (b[0].p > 1e-4) || (a[0].id === cutId) - (b[0].id === cutId));
      for (const [c, w] of L) {
        const f = c.p > 1e-4,
          pick = cutId === c.id;
        trace(w);
        g.strokeStyle = pick ? "#fff" : c.dead ? "#d9533f" : f ? KC[c.k] : DIM[c.k];
        g.lineWidth = TH[c.sh ?? 2];
        if (c.dead) g.setLineDash([3, 11]);
        g.stroke();
        g.setLineDash([]);
      }
    }
    if (S.rule === "fade" && vz > 0.3) {
      g.font = "600 " + Math.max(15, 11 / vz) + "px Barlow,sans-serif";
      g.textAlign = "center";
      for (const c of VC)
        if (c.k === "comp" || c.k === "gpu") {
          const w = way(c),
            q = fadeOf(c);
          if (!w || q > 0.97) continue;
          const p = w.p.at(-1);
          g.lineWidth = 5;
          g.strokeStyle = pal[0];
          g.fillStyle = q < 0.6 ? "#ff8f7d" : q < 0.85 ? "#f0ca6a" : "#9bdc8e";
          const t = Math.round(q * 100) + "%";
          g.strokeText(t, p[0] - 30, p[1] - 10);
          g.fillText(t, p[0] - 30, p[1] - 10);
        }
    }
    if (!(act?.k === "node" && act.mv))
      for (const [x, y, k] of knots) {
        g.fillStyle = KC[k];
        g.beginPath();
        g.arc(x, y, 5.5, 0, 7);
        g.fill();
      }
    if (!still) {
      g.fillStyle = "#fffdf0";
      const v = (now * 0.075) % 96;
      for (const c of VC) {
        if (!(c.p > 1e-4)) continue;
        const w = way(c);
        if (!w) continue;
        const q = Math.min(3.6, 2.2 + Math.log10(1 + c.p) * 0.35);
        for (let d = v; d < w.len; d += 96) {
          const p = at(w, d);
          g.beginPath();
          g.arc(p[0], p[1], q, 0, 7);
          g.fill();
        }
      }
    }
    if (wire && cur) {
      const n = node(wire.id);
      if (!n) {
        wire = null;
        return;
      }
      const p = portXY(n, wire.k, wire.out),
        q = [(cur[0] - vx) / vz, (cur[1] - vy) / vz];
      g.setLineDash([4, 12]);
      g.strokeStyle = "#fff";
      g.lineWidth = 5;
      trace(wire.out ? elbow(p, q) : elbow(q, p));
      g.stroke();
      g.setLineDash([]);
    }
  }
  const place = () => {
    $("bugs").style.transform = world.style.transform = `translate(${vx}px,${vy}px) scale(${vz})`;
  };
  const nh = (n) => refs[n.id]?.h || 290;
  function fit() {
    if (!V.length) return;
    const x0 = Math.min(...V.map((n) => n.x)) - 52,
      y0 = Math.min(...V.map((n) => n.y)) - 40,
      x1 = Math.max(...V.map((n) => n.x)) + 268,
      y1 = Math.max(...V.map((n) => n.y + nh(n))) + 14,
      h = H - top_() - 126;
    vz = clamp(Math.min(W / (x1 - x0), h / (y1 - y0)), 0.14, 0.9);
    vx = (W - (x1 - x0) * vz) / 2 - x0 * vz;
    vy = top_() + (h - (y1 - y0) * vz) / 2 - y0 * vz;
    place();
  }
  function spot() {
    const cx = Math.round(((W / 2 - vx) / vz - 108) / 24) * 24,
      cy = Math.round(((H / 2 - vy) / vz - 90) / 24) * 24,
      hit = (x, y) => V.some((n) => Math.abs(n.x - x) < 264 && y < n.y + nh(n) + 36 && n.y < y + 300);
    const o = V[0],
      K = W < H ? 3 : 5;
    if (o)
      for (let i = 0; i < 60; i++) {
        const x = o.x + (i % K) * 312,
          y = o.y + Math.floor(i / K) * 336;
        if (!hit(x, y)) return [x, y];
      }
    for (let r = 0; r < 40; r++)
      for (let a = 0; a < Math.max(1, r * 8); a++) {
        const t = (a / Math.max(1, r * 8)) * Math.PI * 2,
          x = Math.round((cx + Math.cos(t) * r * 72) / 24) * 24,
          y = Math.round((cy + Math.sin(t) * r * 72) / 24) * 24;
        if (!hit(x, y)) return [x, y];
      }
    return [cx, cy];
  }
  function marks() {
    view.classList.toggle("wiring", !!wire);
    view.classList.toggle("picking", !!sel || locking);
    view.classList.toggle("locking", locking);
    world.querySelectorAll(".nd").forEach((e) => e.classList.toggle("sel", !!sel?.has(+e.dataset.n)));
    world.querySelectorAll(".po").forEach((p) => {
      const [i, k, o] = p.dataset.p.split(":");
      p.classList.toggle("src", !!wire && wire.id === +i && wire.k === k && wire.out === (o === "1"));
      p.classList.toggle("hot", !!wire && wire.k === k && wire.out !== (o === "1") && wire.id !== +i);
    });
  }
  function join(p) {
    const [i, k, o] = p.dataset.p.split(":");
    if (!wire || wire.k !== k || wire.out === (o === "1") || wire.id === +i) return false;
    const r = wire.out ? A.wire(wire.id, k, +i) : A.wire(+i, k, wire.id);
    if (r === "loop") say("That would go in a circle.");
    wire = null;
    cur = null;
    live();
    marks();
    save();
    return true;
  }
  /* ---------- hands ---------- */
  const P = new Map();
  let act = null;
  view.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".bt button")) return;
    P.set(e.pointerId, [e.clientX, e.clientY]);
    view.setPointerCapture(e.pointerId);
    unCut();
    if (P.size === 2) {
      const [a, b] = [...P.values()];
      act = {
        k: "zoom",
        d: Math.hypot(a[0] - b[0], a[1] - b[1]),
        z: vz,
        mx: (a[0] + b[0]) / 2,
        my: (a[1] + b[1]) / 2,
        x: vx,
        y: vy,
      };
      if (wire && !wire.armed) {
        wire = null;
        marks();
      }
      return;
    }
    const p = e.target.closest(".po"),
      n = e.target.closest(".nd");
    if (p) {
      const [i, k, o] = p.dataset.p.split(":");
      act = { k: "port", x: e.clientX, y: e.clientY, el: p };
      if (!(wire && wire.k === k && wire.out !== (o === "1") && wire.id !== +i))
        wire = { id: +i, k, out: o === "1" };
      else act.end = true;
      marks();
    } else if (n)
      act = {
        k: "node",
        n: item(+n.dataset.n),
        x: e.clientX,
        y: e.clientY,
        ox: item(+n.dataset.n).x,
        oy: item(+n.dataset.n).y,
      };
    else act = { k: "pan", x: e.clientX, y: e.clientY, vx, vy };
  });
  view.addEventListener("pointermove", (e) => {
    if (!P.has(e.pointerId)) return;
    P.set(e.pointerId, [e.clientX, e.clientY]);
    if (!act) return;
    const dx = e.clientX - act.x,
      dy = e.clientY - act.y;
    if (act.k === "zoom" && P.size > 1) {
      const [a, b] = [...P.values()],
        m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      vz = clamp((act.z * Math.hypot(a[0] - b[0], a[1] - b[1])) / act.d, 0.14, 1.5);
      vx = m[0] - ((act.mx - act.x) * vz) / act.z;
      vy = m[1] - ((act.my - act.y) * vz) / act.z;
      place();
      return;
    }
    if (!act.mv && Math.hypot(dx, dy) < 7) return;
    act.mv = true;
    if (act.k === "pan") {
      vx = act.vx + dx;
      vy = act.vy + dy;
      place();
    } else if (act.k === "node") {
      act.n.x = Math.round((act.ox + dx / vz) / 24) * 24;
      act.n.y = Math.round((act.oy + dy / vz) / 24) * 24;
      const r = refs[act.n.id].e;
      r.style.left = act.n.x + "px";
      r.style.top = act.n.y + "px";
    } else if (act.k === "port") cur = [e.clientX, e.clientY];
  });
  const up = (e) => {
    if (!P.has(e.pointerId)) return;
    P.delete(e.pointerId);
    const a = act;
    if (P.size) {
      act = null;
      return;
    }
    act = null;
    if (!a || a.k === "zoom" || e.type === "pointercancel") {
      cur = null;
      return;
    }
    if (a.k === "port") {
      const el = a.mv ? near(e.clientX, e.clientY) : a.el;
      if (a.mv) {
        if (!el || !join(el)) {
          const z = document.elementFromPoint(e.clientX, e.clientY)?.closest(".nd.chip");
          if (z && !el && +z.dataset.n !== node(wire.id)?.g)
            say(
              "That chip has no " +
                FLOW[wire.k] +
                " pin " +
                (wire.out ? "going in" : "coming out") +
                ". Open it to add one.",
            );
          wire = null;
          marks();
        }
        cur = null;
      } else if (a.end) join(a.el);
      else if (wire) {
        if (wire.armed) {
          wire = null;
        } else wire.armed = true;
        marks();
      }
      return;
    }
    if (a.mv) {
      if (a.k === "node") build();
      save();
      return;
    }
    if (wire) {
      wire = null;
      cur = null;
      marks();
      return;
    }
    if (locking) {
      if (a.k === "node" && !a.n.io) {
        A.lock(a.n.id);
        locking = false;
        marks();
        live();
      }
      return;
    }
    if (sel) {
      if (a.k === "node" && !a.n.io) {
        sel.has(a.n.id) ? sel.delete(a.n.id) : sel.add(a.n.id);
        marks();
        live();
      }
      return;
    }
    if (a.k === "node" && a.n.bad) {
      A.clean(a.n.id);
      say(ND[a.n.t].n + " cleaned.");
      live();
      return;
    }
    if (a.k === "node" && a.n.t === "chip" && S.boss) {
      const z = deep(a.n.id).find((n) => n.bad);
      if (z) {
        A.clean(z.id);
        say(ND[z.t].n + " cleaned.");
        live();
        return;
      }
    }
    if (a.k === "node") {
      sheet = [a.n.t === "chip" ? "chip" : a.n.io ? "pin" : "node", a.n.id];
      drawSheet(1);
    } else {
      const q = [(e.clientX - vx) / vz, (e.clientY - vy) / vz];
      const hit = [];
      for (const c of VC) {
        const w = way(c);
        if (!w) continue;
        let bd = 1e9;
        for (let i = 1; i < w.p.length; i++) {
          const [a, z] = [w.p[i - 1], w.p[i]];
          bd = Math.min(
            bd,
            Math.hypot(
              q[0] - clamp(q[0], Math.min(a[0], z[0]), Math.max(a[0], z[0])),
              q[1] - clamp(q[1], Math.min(a[1], z[1]), Math.max(a[1], z[1])),
            ),
          );
        }
        if (bd < 22 / vz) hit.push([bd, c]);
      }
      hit.sort((a, b) => a[0] - b[0]);
      const b = hit[0]?.[1];
      if (b) {
        cutId = b.id;
        sheet = [
          "cable",
          b.id,
          hit.filter((h) => h[0] < hit[0][0] + 1 && h[1].a === b.a && h[1].k === b.k).map((h) => h[1].id),
        ];
        drawSheet(1);
      }
    }
  };
  const near = (x, y) => {
    let b = null,
      bd = 48;
    world.querySelectorAll(".po.hot").forEach((p) => {
      const r = p.getBoundingClientRect(),
        d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y);
      if (d < bd) {
        bd = d;
        b = p;
      }
    });
    if (b) return b;
    const n = document.elementFromPoint(x, y)?.closest(".nd");
    return n?.querySelector(".po.hot") || null;
  };
  view.addEventListener("pointerup", up);
  view.addEventListener("pointercancel", up);
  view.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const z = clamp(vz * Math.exp(-e.deltaY * 0.0014), 0.14, 1.5);
      vx = e.clientX - ((e.clientX - vx) * z) / vz;
      vy = e.clientY - ((e.clientY - vy) * z) / vz;
      vz = z;
      place();
    },
    { passive: false },
  );
  view.addEventListener("keydown", (e) => {
    const p = e.target.closest?.(".po");
    if (p && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      if (!join(p)) {
        const [i, k, o] = p.dataset.p.split(":");
        wire = { id: +i, k, out: o === "1", armed: true };
        marks();
      }
    } else if (e.key === "Escape") {
      wire = null;
      marks();
    }
  });
  const unCut = () => {
    cutId = null;
  };
  const go = (v) => {
    VS[LV] = [vx, vy, vz];
    LV = v;
    sel = null;
    sheet = null;
    wire = null;
    build();
    hud();
  };
  const X = {
    world: (v) => {
      if (v) tab = v;
      if (tab === "jobs") S.seen.jobs = 1;
      sheet = ["world"];
    },
    test: () => {
      if (A.test()) {
        sheet = null;
        fit();
      }
    },
    job: (v) => {
      A.job(+v);
      sheet = null;
    },
    drop: () => A.drop(),
    swap: () => A.swap(),
    lock: () => {
      locking = !locking;
      marks();
    },
    over: () => {
      A.over();
    },
    bk: (v) => {
      const n = node(+v);
      n.bk = !n.bk;
    },
    th: (v) => {
      const [i, p] = v.split(":");
      node(+i).th = +p;
    },
    enter: (v) => {
      go(+v);
      fit();
    },
    leave: () => {
      const t = chip(LV)?.p || 0;
      go(t);
      if (VS[t]) {
        [vx, vy, vz] = VS[t];
        place();
      } else fit();
    },
    select: (v) => {
      sel = new Set(+v ? [+v] : []);
      sheet = null;
      fit();
      marks();
    },
    unsel: () => {
      sel = null;
      marks();
    },
    pack: () => {
      let k = S.g.length + 1;
      while (S.g.concat(S.lib).some((g) => g.name === "Chip " + k)) k++;
      const g = A.pack([...sel], LV, "Chip " + k);
      if (g) {
        sel = null;
        S.plan = null;
        S.seen.chip = 1;
        build();
        sheet = ["chip", g.id];
      }
    },
    lvc: (v) => {
      const g = +v;
      if (!S.max) {
        const n = slow(g);
        if (n) A.level(n.id);
        return;
      }
      const L = deep(g).filter((n) => ND[n.t].lc),
        B = L.filter((n) => n.busy > 0.5),
        Z = B.length ? B : L;
      for (let i = 0; i < 300; i++) {
        const n = Z.sort((a, b) => lvlCost(a) - lvlCost(b))[0];
        if (!n || !A.level(n.id)) break;
      }
    },
    cleanc: (v) =>
      deep(+v).forEach((n) => {
        if (n.bad) A.clean(n.id);
      }),
    save: (v) => {
      const d = design(+v),
        i = S.lib.findIndex((x) => x.name === d.name);
      if (i < 0) {
        if (S.lib.length >= 12) return say("You can keep 12 designs. Forget one first.");
        S.lib.push(d);
      } else S.lib[i] = d;
      say(d.name + " saved.");
    },
    forget: (v) => {
      S.lib.splice(+v, 1);
    },
    stamp: (v) => {
      const [i, s] = v.split(":").map(Number),
        [x, y] = spot(),
        g = A.stamp(S.lib[i], !!s, x, y, LV);
      if (g) {
        let k = 2;
        const o = g.name;
        while (S.g.some((z) => z !== g && z.name === g.name)) g.name = o.slice(0, 14) + " " + k++;
        sheet = null;
        build();
        fit();
        say(o + " built. Plug in its pins.");
      }
    },
    unpack: (v) => {
      if (A.unpack(+v)) {
        sheet = null;
        build();
        fit();
      } else say("There is not enough room out here to unpack it.");
    },
    junk: (v) => {
      if (A.junk(+v)) {
        sheet = null;
        build();
      } else say("You need to keep at least one Line.");
    },
    size: (v) => A.size(+v),
    autoc: (v) => {
      const [g, o] = v.split(":");
      deep(+g).forEach((n) => {
        if (ND[n.t].lc) n.auto = o === "1";
      });
      say("Autopilot is " + (o === "1" ? "on" : "off") + " inside.");
    },
    pin: (v) => {
      const [io, k] = v.split(":"),
        I = V.filter((n) => !n.io),
        xs = I.map((n) => n.x),
        P = pinsOf(LV).filter((p) => p.io === io),
        x = P[0]?.x ?? (I.length ? (io === "in" ? Math.min(...xs) - 312 : Math.max(...xs) + 312) : 0),
        y = P.length ? Math.max(...P.map((p) => p.y)) + 168 : I.length ? Math.min(...I.map((n) => n.y)) : 0;
      if (A.pin(LV, io, k, x, y)) {
        sheet = null;
        build();
        fit();
      }
    },
    unpin: (v) => {
      A.unpin(+v);
      sheet = null;
      build();
    },
    pickc: (v) => {
      cutId = +v;
      sheet = ["cable", +v, sheet[2]];
    },
    close: () => {
      sheet = null;
    },
    sheet: (v) => {
      const i = v.indexOf(":");
      sheet = i < 0 ? [v] : [v.slice(0, i), v.slice(i + 1)];
    },
    help: () => {
      sheet = ["help"];
    },
    open: (v) => {
      sheet = ["node", +v];
    },
    fit,
    add: (v) => {
      const [x, y] = spot(),
        n = A.place(v, x, y, LV);
      if (n) {
        sheet = n.t === "rig" ? ["node", n.id] : null;
        if (n.t === "grab")
          n.ft = Math.max(0, ...S.n.filter((x) => x.t === "grab" && x !== n).map((x) => x.ft));
        build();
        const sx = x * vz + vx,
          sy = y * vz + vy;
        if (sx < 10 || sx + 216 * vz > W || sy < top_() || sy + 226 * vz > H - 76) {
          vx = W / 2 - (x + 108) * vz;
          vy = H / 2 - (y + 100) * vz;
          place();
        }
      }
    },
    res: (v) => {
      if (A.res(v)) {
        say(RS[v].n + " researched.");
        build();
      }
    },
    shopt: (v) => {
      shopT = v;
    },
    shop: (v) => {
      const [s, k] = v.split(":");
      rep(sb(s, k)[0], () => A.shop(s, k));
    },
    lv: (v) => rep(lb(node(+v))[0], () => A.level(+v)),
    lvd: (v) => rep(lb(node(+v), "down")[0], () => A.level(+v, "down")),
    lvu: (v) => rep(lb(node(+v), "up")[0], () => A.level(+v, "up")),
    part: (v) => {
      const [i, k] = v.split(":");
      rep(pb(node(+i), +k)[0], () => A.part(+i, +k));
    },
    grow: (v) => A.grow(+v),
    mains: () => rep(mb()[0], () => A.mains()),
    board: () => A.board(),
    max: () => {
      S.max = !S.max;
    },
    share: (v) => {
      const [i, q] = v.split(":");
      A.share(+i, +q);
    },
    who: (v) => {
      const [i, w] = v.split(":");
      A.who(+i, w);
      sheet = null;
    },
    snap: () => {
      S.bp = snap();
      say("Blueprint saved.");
    },
    plan: (v) => {
      LV = 0;
      VS = {};
      startPlan(S[v]);
      sheet = null;
      build();
      fit();
    },
    stop: () => {
      S.plan = null;
      S.c.forEach((c) => delete c.tmp);
    },
    autoall: (v) =>
      S.n.forEach((n) => {
        if (ND[n.t].lc) n.auto = v === "1";
      }),
    kind: (v) => {
      const [i, t] = v.split(":");
      A.kind(+i, +t);
      S.seen["f" + t] = 1;
    },
    clean: (v) => {
      A.clean(+v);
      sheet = null;
    },
    sell: (v) => {
      A.sell(+v);
      sheet = null;
      build();
    },
    auto: (v) => {
      const n = node(+v);
      n.auto = !n.auto;
    },
    cutc: (v) => {
      A.cut(+v);
      S.plan = null;
      sheet = null;
      unCut();
    },
    reboot: (v) => {
      if (A.reboot(v)) {
        LV = 0;
        VS = {};
        sel = null;
        sheet = ["shop"];
        shopT = "k";
        build();
        vz = 0.78;
        vx = 30;
        vy = 190;
        place();
      }
    },
    wipe: () => {
      LV = 0;
      VS = {};
      sel = null;
      fresh();
      sheet = null;
      build();
      vz = 0.78;
      vx = 30;
      vy = 190;
      place();
    },
  };
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-a]");
    if (!t || t.disabled || !X[t.dataset.a]) return;
    X[t.dataset.a](t.dataset.v);
    live();
    drawSheet(1);
    save();
  });
  addEventListener(
    "pointerdown",
    () => {
      press = true;
    },
    true,
  );
  for (const k of ["pointerup", "pointercancel"])
    addEventListener(k, () => setTimeout(() => (press = false), 80), true);
  dlg.addEventListener("input", (e) => {
    if (e.target.id === "cname") {
      const g = chip(+e.target.dataset.g);
      if (g) {
        g.name = e.target.value.trim() || "Chip";
        $("dt").textContent = g.name;
      }
    }
  });
  dlg.addEventListener("keydown", (e) => {
    if (e.target.id === "cname" && e.key === "Enter") {
      e.target.blur();
      sheet = null;
      drawSheet(1);
      save();
    }
  });
  dlg.addEventListener("cancel", (e) => {
    e.preventDefault();
    sheet = null;
    drawSheet(1);
  });
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg) {
      sheet = null;
      drawSheet(1);
    }
  });
  /* ---------- time ---------- */
  let last = 0,
    acc = 0,
    tl = 0,
    ts = 0,
    tv = 0;
  function away() {
    const el = (Date.now() - (S.at || Date.now())) / 1000;
    if (el < 20 || !S.ci) return;
    const h = Math.min(el / 3600, awayH()),
      k = el < 120 ? 1 : 0.5,
      c = S.ci * h * 3600 * k,
      r = el < 120 ? S.ri * h * 3600 : 0;
    S.cash += c;
    S.earn += c;
    S.run += c;
    S.at = Date.now();
    if (el > 300) {
      sheet = ["away", { h, c, r, full: el / 3600 > awayH() }];
      drawSheet(1);
    }
  }
  function frame(t) {
    const dt = Math.min(0.5, (t - last) / 1000 || 0);
    last = t;
    acc += dt;
    let n = 0;
    while (acc >= 0.1 && n++ < 6) {
      acc -= 0.1;
      tick(0.1);
    }
    if (t - tl > 200) {
      tl = t;
      if (has("auto"))
        for (const n of S.n)
          if (n.auto && ND[n.t].lc && n.busy > 0.85 && lvlCost(n) < S.cash * 0.12) A.level(n.id);
      live();
    }
    if (t - ts > 600) {
      ts = t;
      if (S.plan && !act && !wire && !press && planStep()) build();
      if (sheet) drawSheet();
    }
    if (t - tv > 5000) {
      tv = t;
      save();
    }
    paint(t);
    bugs();
    requestAnimationFrame(frame);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) save();
    else {
      away();
      last = performance.now();
    }
  });
  const size = () => {
    W = innerWidth;
    H = innerHeight;
  };
  addEventListener("resize", () => {
    size();
    place();
  });
  const ok = (o) =>
    o &&
    o.v === 3 &&
    Array.isArray(o.n) &&
    Array.isArray(o.c) &&
    o.shop?.x &&
    o.res &&
    o.n.every((n) => ND[n.t] && Number.isFinite(n.x) && Number.isFinite(n.y)) &&
    Number.isFinite(o.cash);
  function start(d) {
    size();
    let o = null,
      refit = false,
      fresh2 = false;
    try {
      o = JSON.parse(localStorage.getItem(KEY));
    } catch {}
    if (!ok(o)) o = d;
    if (ok(o)) {
      S = o;
      S.g ??= [];
      S.q ??= [];
      S.lib ??= [];
      if (!S.ix) {
        Object.assign(S, { ix: [], un: {}, jobs: [], job: null, done: 0 });
        if (S.atkN !== undefined || S.run > 2e4) fresh2 = true;
      }
      if (S.view) [vx, vy, vz] = S.view;
      if (upgrade()) sheet = ["news"];
      if (!S.wide) {
        const w = (L, o) =>
          L?.forEach((n) => {
            n.x = Math.round((((n.x - o.x) * 13) / 12 + o.x) / 24) * 24;
            n.y = Math.round((((n.y - o.y) * 7) / 6 + o.y) / 24) * 24;
          });
        for (const L of [S.n, S.bp?.n, S.last?.n, S.plan?.bp?.n])
          if (L?.length) w(L, { x: L[0].x, y: L[0].y });
        S.wide = 1;
        refit = true;
      }
    } else {
      fresh();
      sheet = ["help"];
    }
    build();
    if (refit) fit();
    place();
    if (lay() && !sheet) {
      if (S.at) away();
      if (sheet?.[0] === "away") say("+" + m$(sheet[1].c) + " while you were away.");
      sheet = ["news4"];
    } else if (S.at && !sheet && S.fix) away();
    else if (S.at && !sheet) {
      away();
      if (sheet?.[0] === "away") {
        say("+" + m$(sheet[1].c) + " while you were away.");
        sheet = null;
      }
    }
    if (!S.fix) {
      const c = refund();
      if (!fresh2 && !sheet) sheet = ["news3", c];
      else say("Moving nodes lost their levels. You got " + m$(c) + " back.");
    }
    if (fresh2 && (!sheet || sheet[0] === "away")) {
      if (sheet) say("+" + m$(sheet[1].c) + " while you were away.");
      sheet = ["news2"];
    }
    if (!S.goals && S.t > 90 && (!sheet || sheet[0] === "away")) {
      if (sheet) say("+" + m$(sheet[1].c) + " while you were away.");
      sheet = ["news5"];
    }
    drawSheet(1);
    requestAnimationFrame((t) => {
      last = t;
      frame(t);
    });
  }
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => S);
  hot?.ready ? hot.ready(start) : start(hot?.data);
}
