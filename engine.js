"use strict";
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  R = Math.random,
  pick = (a) => a[Math.floor(R() * a.length)];
/* files climb in size and worth */
const FT = [
  ["Text", 1, 1, ""],
  ["Images", 16, 25, ""],
  ["Audio", 256, 640, "Takes twice the upload unless you pack it."],
  ["Video", 4096, 16500, "Arrives locked. Needs a Decryptor before anything else can touch it."],
  ["Programs", 65536, 430000, "Half of them are infected."],
  ["Games", 1048576, 11500000, "Sells for a tenth of its worth unless it is signed."],
  [
    "Simulations",
    16777216,
    3.2e8,
    "Arrive as raw numbers. Sells for a twentieth of its worth until a Renderer draws it.",
  ],
  ["Minds", 268435456, 8.6e9, "Four out of five are infected, and nobody buys one without an AI tag."],
  ["Worlds", 4294967296, 2.4e11, "The price crashes three times as fast when you flood the market."],
].map((f) => ({ n: f[0], s: f[1], v: f[2], r: f[3] }));
const LOCK = 64,
  CURED = 32;
/* what a file has been through: bit, worth, size, work per unit of size */
const DO = {
  scan: { b: 1, v: 2.6, s: 1, w: 1 },
  pack: { b: 2, v: 1, s: 0.45, w: 1.4 },
  enh: { b: 4, v: 2.6, s: 1.35, w: 3.5 },
  tag: { b: 8, v: 3.5, s: 1, w: 1.6 },
  sign: { b: 16, v: 3, s: 1, w: 7 },
  rend: { b: 128, v: 1.5, s: 1, w: 2.5 },
};
const ND = {
  // i inputs, o outputs, $ price, g price growth per copy, c base speed, lc level cost
  line: { n: "Line", o: ["down", "up"], d: "Your connection to the internet.", $: 4000, g: 60 },
  grab: {
    n: "Grabber",
    i: ["down"],
    o: ["file"],
    $: 10,
    g: 3.2,
    c: 5,
    d: "Pulls files off the internet. Bigger file types are worth more.",
  },
  send: { n: "Sender", i: ["file", "up"], $: 10, g: 3.2, c: 5, d: "Sells files by sending them out." },
  rig: { n: "Rig", o: ["comp", "gpu"], $: 60, g: 4, d: "A computer. Fit parts inside it to get compute." },
  scan: {
    n: "Scanner",
    i: ["file", "comp"],
    o: ["file", "inf"],
    $: 40,
    g: 3.2,
    c: 4,
    lc: 22,
    d: "Sorts clean files from infected ones. Clean files sell for 2.6 times more, but the infected ones need somewhere to go.",
  },
  shred: {
    n: "Shredder",
    i: ["inf"],
    $: 15,
    g: 2,
    d: "Destroys infected files. Costs nothing to run, and earns nothing.",
  },
  dec: {
    n: "Decryptor",
    i: ["file", "comp"],
    o: ["file"],
    $: 9000,
    g: 3.2,
    c: 40,
    d: "Unlocks files that arrive locked. Put it before the Scanner.",
  },
  quar: {
    n: "Quarantine",
    i: ["inf", "comp"],
    o: ["file"],
    $: 900,
    g: 3.2,
    c: 8,
    lc: 200,
    d: "Repairs infected files. Repaired files sell for 50% more than clean ones.",
  },
  trap: {
    n: "Sandbox",
    i: ["inf", "comp"],
    $: 2500,
    g: 4,
    c: 10,
    lc: 420,
    d: "Studies infected files. Every level makes your Firewalls 12% stronger.",
  },
  lab: {
    n: "Lab",
    i: ["file", "comp"],
    $: 60,
    g: 3.2,
    c: 4,
    lc: 26,
    d: "Studies files and turns them into research.",
  },
  pack: {
    n: "Packer",
    i: ["file", "comp"],
    o: ["file"],
    $: 300,
    g: 3.2,
    c: 6,
    d: "Shrinks files by 55%, so they need less upload.",
  },
  enh: {
    n: "Enhancer",
    i: ["file", "comp"],
    o: ["file"],
    $: 700,
    g: 3.2,
    c: 14,
    lc: 180,
    d: "Improves files. Worth 2.6 times more, but 35% bigger.",
  },
  fw: {
    n: "Firewall",
    i: ["comp"],
    $: 800,
    g: 3.5,
    c: 10,
    lc: 240,
    d: "Turns compute into defense against break-ins.",
  },
  mine: {
    n: "Miner",
    i: ["gpu"],
    $: 6000,
    g: 3.5,
    c: 6,
    lc: 1500,
    d: "Turns graphics power straight into cash.",
  },
  atk: {
    n: "Attack box",
    i: ["comp"],
    o: ["force"],
    $: 20000,
    g: 3.5,
    c: 40,
    lc: 5000,
    d: "Turns compute into attack force.",
  },
  tgt: {
    n: "Target",
    i: ["force"],
    $: 20000,
    g: 8,
    d: "Break through before the timer runs out. Pays exploits and cash.",
  },
  edit: { n: "Editor", i: ["comp"], o: ["code"], $: 9e4, g: 3.5, c: 60, lc: 2.2e4, d: "Writes code." },
  build: {
    n: "Compiler",
    i: ["code", "comp"],
    $: 9e4,
    g: 3.5,
    c: 60,
    lc: 2.2e4,
    d: "Turns code into patches.",
  },
  tag: {
    n: "AI tagger",
    i: ["file", "gpu"],
    o: ["file"],
    $: 4e5,
    g: 3.2,
    c: 60,
    lc: 9e4,
    d: "Labels files with your graphics cards. Worth 3.5 times more.",
  },
  train: {
    n: "Trainer",
    i: ["file", "gpu"],
    $: 1.5e6,
    g: 5,
    c: 80,
    lc: 4e5,
    d: "Trains a model on your files. Every level makes all files worth 12% more.",
  },
  sign: {
    n: "Signer",
    i: ["file", "comp"],
    o: ["file"],
    $: 2e7,
    g: 3.2,
    c: 900,
    lc: 5e6,
    d: "Signs files so that people trust them. Worth 3 times more.",
  },
};
Object.assign(ND, {
  rend: {
    n: "Renderer",
    i: ["file", "gpu"],
    o: ["file"],
    $: 4e8,
    g: 3.2,
    c: 4000,
    lc: 8e7,
    d: "Draws files with your graphics cards. Worth 1.5 times more, and Simulations are close to worthless without it.",
  },
  medic: {
    n: "Medic",
    i: ["comp"],
    $: 5e10,
    g: 9,
    c: 2e5,
    lc: 8e9,
    d: "Cleans infected nodes inside its circle by itself, one at a time.",
  },
  honey: {
    n: "Honeypot",
    i: ["comp"],
    $: 2500,
    g: 6,
    c: 6,
    d: "Bait. Intruders within five cables of it go there first and waste 25 seconds.",
  },
  vault: {
    n: "Warehouse",
    i: ["file"],
    o: ["file"],
    $: 4000,
    g: 4,
    c: 60,
    d: "Holds files until their price is good, then lets them all go.",
  },
  copy: {
    n: "Copier",
    i: ["file", "gpu"],
    o: ["file"],
    $: 3e4,
    g: 9,
    c: 20,
    lc: 9000,
    d: "Turns every file into two. Needs graphics.",
  },
});
const FLOW = {
  down: "Download",
  up: "Upload",
  comp: "Compute",
  gpu: "Graphics",
  file: "Files",
  inf: "Infected",
  force: "Force",
  code: "Code",
};
/* hardware tiers */
const HW = {
  cpu: {
    n: "CPU",
    v: (k) => 4 * Math.pow(2.5, k - 1),
    w: (k) => 14 * Math.pow(1.45, k - 1),
    $: (k) => 28 * Math.pow(3.9, k - 1),
    u: " compute",
  },
  ram: {
    n: "RAM",
    v: (k) => 1 + 2 * k,
    w: (k) => 3 * Math.pow(1.3, k - 1),
    $: (k) => 16 * Math.pow(3.4, k - 1),
    u: " cables",
  },
  disk: {
    n: "Disk",
    v: (k) => 1.5 * k,
    w: (k) => 3 * Math.pow(1.25, k - 1),
    $: (k) => 80 * Math.pow(5, k - 1),
    u: " h away",
  },
  psu: {
    n: "Power supply",
    v: (k) => 45 * Math.pow(1.75, k - 1),
    w: () => 0,
    $: (k) => 12 * Math.pow(3.1, k - 1),
    u: " W",
  },
  gpu: {
    n: "Graphics card",
    v: (k) => 4 * Math.pow(2.5, k - 1),
    w: (k) => 55 * Math.pow(1.45, k - 1),
    $: (k) => 2500 * Math.pow(4, k - 1),
    u: " graphics",
  },
};
const CASE = [
  ["cpu", "ram", "psu", "disk", "gpu"],
  ["cpu", "cpu", "ram", "ram", "psu", "disk", "gpu", "gpu"],
  ["cpu", "cpu", "cpu", "cpu", "ram", "ram", "ram", "psu", "psu", "disk", "gpu", "gpu", "gpu", "gpu"],
];
for (const k in HW) {
  const f = HW[k].$;
  HW[k].$ = (q) => f(q) * cl();
}
/* research: price, what it needs, what it opens */
const RS = {
  img: { n: "Images", $: 12, d: "Grabbers can fetch images." },
  pack: { n: "Packer", $: 35, d: "Shrink files before you send them.", r: "img" },
  enh: { n: "Enhancer", $: 140, d: "Make files worth more.", r: "pack" },
  aud: { n: "Audio", $: 320, d: "Grabbers can fetch audio.", r: "img" },
  chip: { n: "Chips", $: 350, d: "Pack a working section into one node, then build copies of it.", r: "enh" },
  quar: { n: "Quarantine", $: 90, d: "Repair infected files and sell them.", r: "pack" },
  trap: { n: "Sandbox", $: 900, d: "Learn from infected files to strengthen your defense.", r: "fw" },
  fw: { n: "Firewall", $: 260, d: "Defense, for when someone notices you.", r: "pack" },
  gpu: { n: "Graphics cards", $: 1600, d: "New slot in every rig, and the Miner.", r: "enh" },
  case2: { n: "Bigger cases", $: 2600, d: "Rigs can grow to 8 slots.", r: "gpu" },
  vid: {
    n: "Video",
    $: 6500,
    d: "Grabbers can fetch video. It arrives locked, so this opens the Decryptor too.",
    r: "aud",
  },
  hack: { n: "Hacking", $: 5000, d: "Attack box and Target. Break in and take exploits.", r: "fw" },
  line: { n: "Second line", $: 9000, d: "Place another Line.", r: "aud" },
  auto: { n: "Autopilot", $: 14000, d: "Choose nodes that level up by themselves.", r: "case2" },
  code: { n: "Coding", $: 3.5e4, d: "Editor and Compiler. Write patches for everything.", r: "hack" },
  prog: { n: "Programs", $: 1.4e5, d: "Grabbers can fetch programs.", r: "vid" },
  tag: { n: "AI tagger", $: 1.1e5, d: "Put your graphics cards to work on files.", r: "gpu" },
  case3: { n: "Server cases", $: 4.5e5, d: "Rigs can grow to 14 slots.", r: "case2" },
  train: { n: "Model training", $: 7e5, d: "Train a model that lifts everything.", r: "tag" },
  sign: { n: "Signer", $: 2.5e6, d: "Trusted files sell for far more.", r: "prog" },
  game: { n: "Games", $: 6e6, d: "Grabbers can fetch games. Stores want them signed.", r: "sign" },
  boot: {
    n: "Reboot",
    $: 2.5e7,
    d: "Start over with kernel points that last forever, and something new to find.",
    r: "train",
  },
  sim: {
    n: "Simulations",
    $: 8e7,
    d: "Grabbers can fetch simulations. Opens the Renderer, which they need.",
    r: "game",
    t: 1,
  },
  mind: {
    n: "Minds",
    $: 8e8,
    d: "Grabbers can fetch minds. Opens the Medic, which cleans up after break-ins.",
    r: "sim",
    t: 2,
  },
  world: {
    n: "Worlds",
    $: 2e10,
    d: "Grabbers can fetch worlds. You can also place a third Line.",
    r: "mind",
    t: 3,
  },
};
/* each reboot opens one more layer, and the next reboot sits behind it */
const LAY = ["train", "sim", "mind", "world"],
  tier = () => S.tier ?? S.boots ?? 0,
  needs = (r) => (r === "boot" ? LAY[Math.min(3, tier())] : RS[r].r),
  rcost = (r) =>
    (S.rl || 1) * (r === "boot" ? RB[Math.min(3, tier())] * Math.pow(60, Math.max(0, tier() - 3)) : RS[r].$),
  tierOk = (r) => (RS[r].t || 0) <= tier(),
  canRes = (r) => r !== "boot" && !has(r) && tierOk(r) && (!needs(r) || has(needs(r)));
const RB = [2.5e7, 1.5e9, 6e11, 4e14];
const NEED = {
    quar: "quar",
    trap: "trap",
    dec: "vid",
    pack: "pack",
    enh: "enh",
    fw: "fw",
    mine: "gpu",
    atk: "hack",
    tgt: "hack",
    edit: "code",
    build: "code",
    tag: "tag",
    train: "train",
    sign: "sign",
    rend: "sim",
    medic: "mind",
  },
  FNEED = [null, "img", "aud", "vid", "prog", "game", "sim", "mind", "world"];
/* shops: exploits, patches, kernel points. price for the next level */
const SHOP = {
  x: {
    n: "Exploits",
    c: {
      worth: ["Black market", "All files sell for 20% more", 1],
      down: ["Stolen bandwidth", "15% more download and upload", 1],
      def: ["Know the enemy", "Firewalls are 30% stronger", 1],
      loot: ["Bigger hauls", "Targets pay 50% more cash", 2],
      lab: ["Leaked papers", "25% more research", 2],
    },
  },
  p: {
    n: "Patches",
    c: {
      comp: ["Faster kernels", "Rigs give 12% more compute", 1],
      work: ["Leaner code", "File work takes 8% less compute", 1],
      watt: ["Power tuning", "Parts use 7% less power", 1],
      gpu: ["Better drivers", "15% more graphics power", 1],
      cap: ["Threading", "All nodes run 20% faster", 2],
    },
  },
  k: {
    n: "Kernel",
    c: {
      all: ["Core", "Everything sells for twice as much", 1],
      res: ["Memory", "Twice as much research", 1],
      rig: ["Silicon", "50% more compute and graphics", 1],
      start: ["Head start", "Keep one more early research, starting from the cheapest", 1],
      cash: ["Seed money", "Start with 20 times more cash", 2],
    },
  },
};
const shopCost = (s, k) => Math.ceil(SHOP[s].c[k][2] * Math.pow(s === "k" ? 1.8 : 1.38, S.shop[s][k] || 0)),
  sh = (s, k) => S.shop[s][k] || 0;

let S = null,
  TELL = () => {};
const has = (r) => !!S.res[r] || r === "vid0",
  node = (id) => S.n.find((n) => n.id === id) || S.q.find((p) => p.id === id),
  count = (t) => S.n.filter((n) => n.t === t).length,
  open = (t) =>
    t === "honey"
      ? !!S.un?.honey && count(t) < 2
      : t === "vault"
        ? !!S.un?.vault || S.rule === "orbit"
        : t === "copy"
          ? !!S.un?.copy && count(t) < 1
          : t === "line"
            ? has("line") && count("line") < (has("world") ? 3 : 2)
            : t === "tgt"
              ? has("hack") && count("tgt") < 2
              : t === "medic"
                ? has("mind") && count(t) < 2
                : !NEED[t] || has(NEED[t]) || (t === "dec" && S.rule === "lock");
const lk = (t) => t === "dec" && S.rule === "lock";
const price = (t) =>
  Math.round(
    cl() *
      (t === "vault" && S.rule === "orbit" ? 80 : lk(t) ? 60 : ND[t].$) *
      (t === "grab" && S.rule === "floor" ? 0.2 : 1) *
      Math.pow(ND[t].g, Math.max(0, count(t) - (t === "line" || t === "grab" || t === "send" ? 1 : 0))),
  );
const lvlCost = (n, k) =>
  cl() *
  (n.t === "line"
    ? (k === "up" ? 9 : 8) * Math.pow(1.62, n[k] - 1)
    : (lk(n.t) ? 40 : ND[n.t].lc) * Math.pow(1.72, n.lv - 1));
const lineRate = (n, k, raw) =>
  ovx() *
  (S.rule === "orbit" ? (raw ? 2.3 : (k === "up") === dishUp() ? 2.3 : 0) : 1) *
  (k === "up" ? 3 : 4) *
  Math.pow(1.36, n[k] - 1) *
  Math.pow(1.15, sh("x", "down")) *
  (S.rule === "dial" ? 0.33 : 1);
const ovx = () => (S.ov > 0 ? 3 : 1);
/* nodes that only move files have no levels: they keep up with your Lines. Nodes that make something better do */
const FIX = { grab: 9, send: 9, dec: 1800, pack: 70, honey: 900, vault: 1200 };
const flow = (k) => {
    let s = 0;
    for (const n of S.n) if (n.t === "line") s += lineRate(n, k, 1);
    return s;
  },
  fast = (t) =>
    t === "grab"
      ? flow("down")
      : t === "send"
        ? flow("up")
        : t === "honey"
          ? 6
          : Math.max(flow("down"), flow("up")) * (t === "vault" ? 1 : 3),
  holds = () => Math.max(4e4, (fast("vault") / ovx()) * 300);
const speed = (n) =>
  FIX[n.t] ? fast(n.t) : ovx() * ND[n.t].c * Math.pow(1.5, n.lv - 1) * Math.pow(1.2, sh("p", "cap"));
const mainsW = () => 90 * Math.pow(1.6, S.mains) * (S.rule === "dim" ? 0.45 : 1),
  mainsCost = () => cl() * 45 * Math.pow(2.5, S.mains);
const partW = (k, t) => (t ? HW[k].w(t) * Math.pow(0.93, sh("p", "watt")) : 0),
  slots = (n) => CASE[n.cs || 0].filter((k) => k !== "gpu" || has("gpu"));
const rigSum = (n, k) => slots(n).reduce((a, s, i) => a + (s === k && n.hw[i] ? HW[k].v(n.hw[i]) : 0), 0),
  rigW = (n) => slots(n).reduce((a, s, i) => a + partW(s, n.hw[i]), 0);
const caseCost = (n) => cl() * (n.cs === 0 ? 4e4 : 6e6);
const wantW = () => S.n.filter((n) => n.t === "rig").reduce((a, n) => a + rigW(n), 0);
const bonus = () =>
  Math.pow(1.2, sh("x", "worth")) *
  Math.pow(1.12, S.model) *
  Math.pow(2, sh("k", "all")) *
  Math.pow(1.25, Object.keys(S.beat || {}).length);
const flagV = (f) =>
    Object.values(DO).reduce((a, d) => (f & d.b ? a * d.v : a), 1) *
    (f & CURED ? 1.5 : 1) *
    (f & LOCK ? 0.12 : 1),
  flagS = (f) => Object.values(DO).reduce((a, d) => (f & d.b ? a * d.s : a), 1);
const fsize = (k) => {
    const [t, f] = k.split("|");
    return FT[t].s * flagS(+f) * (t === "2" && !(+f & 2) ? 2 : 1);
  },
  fval = (k) => {
    const [t, f] = k.split("|");
    return (
      FT[t].v *
      flagV(+f) *
      (t === "5" && !(+f & 16) ? 0.1 : t === "6" && !(+f & 128) ? 0.05 : t === "7" && !(+f & 8) ? 0.1 : 1)
    );
  };
/* chips. S.g holds the chips, S.q their pins. A pin is one end of a cable outside and one end inside, so the parts keep running exactly as they did.
   flat() follows every cable through any pins to the node that really gets it. */
let _E = null,
  _K = null;
const flat = () => {
  if (!S.q.length) return S.c;
  const K = S.c;
  if (_E && _K === K && _E.len === K.length) return _E;
  const by = new Map(),
    Q = new Map(S.q.map((p) => [p.id, p]));
  for (const c of S.c) {
    if (!by.has(c.a)) by.set(c.a, []);
    by.get(c.a).push(c);
  }
  const E = [],
    go = (c, segs, w) => {
      if (!Q.has(c.b)) {
        E.push(segs.length < 2 ? c : { id: c.id, a: segs[0].a, b: c.b, k: c.k, r: w, segs });
        return;
      }
      if (segs.length > 40) return;
      const o = by.get(c.b) || [],
        W = (x) => SHARE[x.sh ?? 2][1] || 12,
        T = o.reduce((a, x) => a + W(x), 0);
      for (const x of o) go(x, [...segs, x], (w * W(x)) / T);
    };
  for (const c of S.c) if (!Q.has(c.a)) go(c, [c], SHARE[c.sh ?? 2][1]);
  _E = E;
  _K = K;
  E.len = K.length;
  return E;
};
const outs = (n, k) => flat().filter((c) => c.a === n.id && c.k === k),
  ins = (n, k) => flat().filter((c) => c.b === n.id && c.k === k);
const chip = (id) => S.g.find((g) => g.id === id),
  deep = (g) => [
    ...S.n.filter((n) => (n.g || 0) === g),
    ...S.g.filter((x) => x.p === g).flatMap((x) => deep(x.id)),
  ],
  under = (g) => [g, ...S.g.filter((x) => x.p === g).flatMap((x) => under(x.id))];
const oK = (n) => (n.io ? [n.k] : ND[n.t].o || []),
  iK = (n) => (n.io ? [n.k] : n.t === "grab" && S.rule === "floor" ? [] : ND[n.t].i || []),
  lvOf = (n, out) => (n.io && (n.io === "in") !== out ? (chip(n.g)?.p ?? 0) : n.g || 0);
const seats = (g) => S.n.filter((n) => (n.g || 0) === g).length + S.g.filter((x) => x.p === g).length,
  capOf = (g) => (g ? 8 + 4 * (chip(g)?.sz || 0) : cap()),
  full = (g) => seats(g) >= capOf(g),
  pinCap = (g) => 8 + 4 * (chip(g)?.sz || 0),
  pinsOf = (g) => S.q.filter((p) => p.g === g);
const chipCost = () => Math.round(cl() * 600 * Math.pow(2.2, S.g.length)),
  sizeCost = (g) => cl() * 12000 * Math.pow(6, chip(g).sz || 0);
const bufN = (n) => Object.entries(n.buf || {}).reduce((a, [k, v]) => a + v * FT[+k.split("|")[0]].s, 0);
const bad = (t) => (S.rule === "sick" ? 0.65 : t === 4 ? 0.5 : t === 7 ? 0.8 : 0.22),
  inK = (n) => (ND[n.t].i.includes("inf") ? "inf" : "file");
const room = (n) => {
  if (n.t === "vault") return Math.max(0, holds() - bufN(n));
  if (n.t === "shred") return 1e15;
  const sp = n.t === "send" ? speed(n) * 6 : speed(n) * (FIX[n.t] && n.t !== "grab" ? 2 : 5);
  if (S.rule === "orbit")
    return Math.max(0, Math.max(Math.min(sp, fast("vault") * 2.5), FT[S.top].s * 4) - bufN(n));
  return Math.max(0, Math.max(sp, FT[S.top].s * 4) - bufN(n));
};
/* share a source among cables by need: nobody gets more than they ask for */
const SHARE = [
  ["Trickle", 0.2],
  ["Less", 0.5],
  ["Even", 1],
  ["More", 2.5],
  ["First", 0],
];
function share(total, list) {
  let left = total;
  list.forEach((x) => (x.g = 0));
  const go = (l) => {
    l = l.filter((x) => x.w > 1e-9);
    while (l.length && left > total * 1e-9) {
      const T = l.reduce((a, x) => a + x.r, 0),
        q = left / T,
        f = l.filter((x) => x.w - x.g <= q * x.r);
      if (!f.length) {
        l.forEach((x) => (x.g += q * x.r));
        left = 0;
        break;
      }
      f.forEach((x) => {
        left -= x.w - x.g;
        x.g = x.w;
      });
      l = l.filter((x) => !f.includes(x));
    }
  };
  list.forEach((x) => {
    const s = x.c?.segs ? x.c.r : SHARE[x.c?.sh ?? 2][1];
    x.r = s || 1;
    x.first = !s;
  });
  go(list.filter((x) => x.first));
  go(list.filter((x) => !x.first));
}
const workOf = (n, k) => {
  const d = DO[n.t] || {
    w:
      n.t === "lab"
        ? 1.6
        : n.t === "train"
          ? 2
          : n.t === "dec"
            ? 1.2
            : n.t === "quar"
              ? 2.5
              : n.t === "trap"
                ? 2
                : n.t === "copy"
                  ? 4
                  : 1,
  };
  return FT[+k.split("|")[0]].s * d.w * Math.pow(0.92, sh("p", "work"));
};
const put = (n, k, v) => {
  n.buf[k] = (n.buf[k] || 0) + v;
};
/* hand files to whatever is wired up, split evenly by free space */
function pushFiles(n, k, v, kd = "file") {
  const T = outs(n, kd)
    .map((c) => ({ c, n: node(c.b) }))
    .filter((x) => x.n && !x.n.bad);
  if (!T.length) return 0;
  const s = FT[+k.split("|")[0]].s,
    L = T.map((x) => ({ x, c: x.c, w: room(x.n) / s, g: 0 }));
  share(v, L);
  let u = 0;
  for (const l of L)
    if (l.g > 0) {
      put(l.x.n, k, l.g);
      l.x.c.f = (l.x.c.f || 0) + l.g * s;
      u += l.g;
    }
  return u;
}
const spaceOut = (n, s, kd = "file") =>
  outs(n, kd).reduce((a, c) => {
    const m = node(c.b);
    return a + (m && !m.bad ? room(m) / s : 0);
  }, 0);
/* work a node cannot or need not do: the file passes straight through */
const skip = (n, f) =>
  n.t === "dec"
    ? !(f & LOCK)
    : n.t === "copy"
      ? !!(f & LOCK)
      : n.t === "vault"
        ? true
        : DO[n.t]
          ? !!(f & LOCK) || !!(f & DO[n.t].b)
          : false;
/* leftovers: files a node could no longer be sent, because a file type or a cable changed. They would leave first and block everything behind them, so they go after a few seconds */
let _old = new Set(),
  _sw = 0;
function sweep() {
  const P = new Map(S.n.map((n) => [n.id, new Set()])),
    q = [],
    give = (n, k, kd) => {
      for (const c of outs(n, kd)) {
        const s = P.get(c.b);
        if (s && !s.has(k)) {
          s.add(k);
          q.push([c.b, k]);
        }
      }
    };
  for (const n of S.n)
    if (n.t === "grab") give(n, n.ft + "|" + (n.ft >= 3 || S.rule === "lock" ? LOCK : 0), "file");
  while (q.length) {
    const [id, k] = q.pop(),
      n = node(id),
      [t, f] = k.split("|").map(Number);
    if (!(ND[n.t].o || []).includes("file")) continue;
    if (skip(n, f)) give(n, k, "file");
    else if (n.t === "scan") {
      give(n, t + "|" + (f | 1), "file");
      give(n, k, "inf");
    } else
      give(
        n,
        t +
          "|" +
          (n.t === "dec" ? f & ~LOCK : n.t === "quar" ? f | 1 | CURED : n.t === "copy" ? f : f | DO[n.t].b),
        "file",
      );
  }
  const old = new Set();
  for (const n of S.n) {
    const p = P.get(n.id);
    if (!n.buf || !p.size) continue;
    const w = (k) => fval(k) / fsize(k),
      top = n.t === "send" ? Math.max(...[...p].map(w)) : 0;
    for (const k in n.buf) {
      if (p.has(k) || (n.t === "send" && w(k) > top * 0.5)) continue;
      const z = n.id + ":" + k;
      if (_old.has(z)) {
        delete n.buf[k];
        n.lk = -9;
      } else old.add(z);
    }
  }
  _old = old;
}
function tick(dt) {
  if ((_sw += dt) > 3) {
    _sw = 0;
    sweep();
  }
  S.t += dt;
  const inc = { cash: 0, res: 0 };
  if (S.q.length) {
    for (const x of flat())
      if (x.segs) {
        for (const s of x.segs) s.f = (s.f || 0) + (x.f || 0);
        x.f = 0;
      }
    _E = null;
  }
  for (const c of S.c) {
    c.p = (c.p || 0) * 0.8 + ((c.f || 0) / dt) * 0.2;
    c.f = 0;
  }
  /* power: rigs start in the order they were placed */
  let W = mainsW();
  S.used = 0;
  for (const n of S.n)
    if (n.t === "rig") {
      const w = rigW(n);
      n.on = w > 0 && rigSum(n, "cpu") + rigSum(n, "gpu") > 0 && rigSum(n, "psu") >= w && w <= W;
      n.why =
        !rigSum(n, "cpu") && !rigSum(n, "gpu")
          ? "Needs a CPU"
          : rigSum(n, "psu") < w
            ? rigSum(n, "psu")
              ? "Power supply too weak"
              : "Needs a power supply"
            : !rigSum(n, "ram")
              ? "Needs RAM"
              : w > W
                ? "Not enough power"
                : "";
      if (n.on) {
        W -= w;
        S.used += w;
      }
    }
  /* what everything asks for */
  const ask = {};
  for (const n of S.n) {
    n.got = 0;
    n.st = "";
    if (n.bad) {
      n.st = "Infected";
      continue;
    }
    if (n.t === "grab") {
      const f = FT[n.ft],
        sp = spaceOut(n, f.s);
      ask[n.id] = { down: Math.min(speed(n), (sp * f.s) / dt) };
      if (!outs(n, "file").length) n.st = "Connect the output";
      else if (S.rule !== "floor" && !ins(n, "down").length) n.st = "Needs download";
      else if ((sp * f.s) / dt < speed(n) * 0.05) n.st = "Output is full";
    } else if (n.t === "send") {
      let z = 0;
      for (const k in n.buf) z += n.buf[k] * fsize(k);
      ask[n.id] = { up: Math.min(speed(n), z / dt) };
      if (!ins(n, "file").length) n.st = "Needs files";
      else if (!ins(n, "up").length) n.st = "Needs upload";
    } else if (n.t === "vault") {
      n.st = !ins(n, "file").length ? "Needs files" : !outs(n, "file").length ? "Connect the output" : "";
    } else if (n.t === "shred") {
      if (!ins(n, "inf").length) n.st = "Needs infected files";
    } else if (n.buf) {
      const r = n.t === "tag" || n.t === "train" || n.t === "copy" || n.t === "rend" ? "gpu" : "comp",
        d = DO[n.t],
        end = !ND[n.t].o;
      let w = 0,
        jam = "Output is full";
      for (const k in n.buf) if (!skip(n, +k.split("|")[1])) w += n.buf[k] * workOf(n, k);
      const w0 = Math.min(speed(n), w / dt);
      if (S.t - (n.lk ?? -9) < 3) n.st = "Files are still locked";
      if (!end) {
        let sp = spaceOut(n, 1);
        if (n.t === "scan") {
          const q = Math.max(0.05, ...Object.keys(n.buf).map((k) => bad(+k.split("|")[0])));
          {
            const x = spaceOut(n, 1, "inf") / q;
            if (x < sp / (1 - q)) jam = "Infected queue is full";
            sp = Math.min(sp / (1 - q), x);
          }
          if (!outs(n, "inf").length) n.st = "Infected files have nowhere to go";
        }
        w = Math.min(w, sp * workOf(n, "0|0") * 1.01);
        if (!n.st && w / dt < w0 * 0.7) n.st = jam;
      }
      ask[n.id] = { [r]: Math.min(speed(n), w / dt) };
      if (!ins(n, inK(n)).length) n.st = inK(n) === "inf" ? "Needs infected files" : "Needs files";
      else if (!ins(n, r).length) n.st = r === "gpu" ? "Needs graphics" : "Needs compute";
      else if (!end && !outs(n, "file").length) n.st = "Connect the output";
    } else if (n.t === "build") ask[n.id] = { comp: Math.min(speed(n), n.cb / dt) };
    else if (n.t === "edit") {
      const m = outs(n, "code")
        .map((c) => node(c.b))
        .filter(Boolean);
      ask[n.id] = {
        comp: m.length
          ? Math.min(speed(n), m.reduce((a, x) => a + Math.max(0, speed(x) * 6 - x.cb), 0) / dt)
          : 0,
      };
      if (!m.length) n.st = "Connect the output";
    } else if (n.t === "atk") {
      ask[n.id] = { comp: outs(n, "force").length ? speed(n) : 0 };
      if (!outs(n, "force").length) n.st = "Connect it to a Target";
    } else if (n.t === "mine") ask[n.id] = { gpu: speed(n) };
    else if (n.t === "honey" || n.t === "medic") ask[n.id] = { comp: speed(n) };
    else if (n.t === "fw") ask[n.id] = { comp: speed(n) };
    if (!n.st && ask[n.id]) {
      const r = Object.keys(ask[n.id])[0];
      if (!ins(n, r).length && !(r === "down" && S.rule === "floor"))
        n.st = r === "gpu" ? "Needs graphics" : "Needs compute";
    }
  }
  /* hand out bandwidth, compute and graphics */
  for (const n of S.n) {
    if (n.t !== "line" && n.t !== "rig") continue;
    n.load = {};
    let ram = n.t === "rig" ? Math.floor(rigSum(n, "ram") + 0.01) : 99;
    for (const k of ND[n.t].o) {
      let v =
        n.t === "line"
          ? lineRate(n, k)
          : n.on
            ? ovx() *
              (1 - heatOf(n)) *
              rigSum(n, k === "comp" ? "cpu" : "gpu") *
              Math.pow(1.5, sh("k", "rig")) *
              (k === "comp" ? Math.pow(1.12, sh("p", "comp")) : Math.pow(1.15, sh("p", "gpu")))
            : 0;
      const L = [],
        sn = new Set();
      for (const c of outs(n, k)) {
        const m = node(c.b),
          s0 = c.segs ? c.segs[0] : c;
        if (!m) continue;
        if (!sn.has(s0)) {
          sn.add(s0);
          s0.dead = ram-- <= 0;
        }
        c.dead = s0.dead;
        if (c.dead) continue;
        const q = n.t === "rig" ? fadeOf(c) : 1;
        c.fd = q;
        L.push({ c, m, q, w: Math.max(0, (ask[m.id]?.[k] || 0) - m.got) / q, g: 0 });
      }
      share(v, L);
      let u = 0;
      for (const l of L) {
        l.m.got += l.g * l.q;
        l.c.f = l.g * dt;
        u += l.g;
      }
      n.load[k] = [u, v];
    }
  }
  if (S.rule === "floor") {
    const v = flow("down") * 0.35;
    for (const n of S.n) if (n.t === "grab" && !n.bad && ask[n.id]) n.got = Math.min(ask[n.id].down, v);
  }
  /* everyone does their work */
  let def = 0,
    force = 0;
  for (const n of S.n) {
    if (n.bad || !ask[n.id]) continue;
    const r = Object.keys(ask[n.id])[0],
      w = ask[n.id][r];
    n.busy = (n.busy || 0) * 0.85 + (n.got / Math.max(1e-9, speed(n))) * 0.15;
    if (!n.st && w > 1e-6 && n.got < w * 0.93 && n.got < speed(n) * 0.93)
      n.st =
        r === "down"
          ? "Short on download"
          : r === "up"
            ? "Short on upload"
            : r === "gpu"
              ? "Short on graphics"
              : "Short on compute";
    let q = n.got * dt;
    if (n.t === "grab") {
      const v = q / FT[n.ft].s;
      pushFiles(n, n.ft + "|" + (n.ft >= 3 || S.rule === "lock" ? LOCK : 0), v);
    } else if (n.t === "send") {
      for (const k of Object.keys(n.buf).sort(
        (a, b) => (fval(b) * px(+b[0])) / fsize(b) - (fval(a) * px(+a[0])) / fsize(a),
      )) {
        const s = fsize(k),
          v = Math.min(n.buf[k], q / s);
        if (v <= 0) continue;
        n.buf[k] -= v;
        q -= v * s;
        {
          const t = +k[0],
            c = v * fval(k) * bonus() * px(t);
          inc.cash += c;
          mIn[t] += c;
          sold(t, +k.split("|")[1], c);
          mSz += v * s;
          const j = S.job;
          if (j && j.k === "order" && j.t === t) {
            const f = +k.split("|")[1];
            if ((f & j.need) === j.need && !(f & j.ban)) j.got += v;
          }
        }
        S.sold += v;
        if (n.buf[k] < 1e-7) delete n.buf[k];
      }
    } else if (n.buf) {
      const d = DO[n.t];
      for (const k of Object.keys(n.buf)) {
        let [t, f] = k.split("|").map(Number);
        if (skip(n, f)) {
          if (f & LOCK && n.t !== "dec") n.lk = S.t;
          const u = pushFiles(n, k, n.buf[k]);
          n.buf[k] -= u;
        } else {
          const c = workOf(n, k);
          let v = Math.min(n.buf[k], q / c);
          if (v <= 0) continue;
          if (n.t === "scan") {
            const z = bad(t);
            v = Math.min(v, spaceOut(n, FT[t].s) / (1 - z), spaceOut(n, FT[t].s, "inf") / z);
            pushFiles(n, t + "|" + (f | 1), v * (1 - z));
            pushFiles(n, t + "|" + f, v * z, "inf");
          } else if (n.t === "copy") {
            v = Math.min(v, spaceOut(n, FT[t].s) / 2);
            v = pushFiles(n, k, v * 2) / 2;
          } else if (n.t === "dec" || n.t === "quar") {
            v = Math.min(v, spaceOut(n, FT[t].s));
            v = pushFiles(n, t + "|" + (n.t === "dec" ? f & ~LOCK : f | 1 | CURED), v);
          } else if (n.t === "trap") S.smp += v * FT[t].v;
          else if (d) {
            v = Math.min(v, spaceOut(n, FT[t].s));
            v = pushFiles(n, t + "|" + (f | d.b), v);
          } else if (n.t === "lab")
            inc.res +=
              v *
              Math.pow(fval(k), 0.86) *
              0.85 *
              Math.pow(1.25, sh("x", "lab")) *
              Math.pow(2, sh("k", "res"));
          else if (n.t === "train") S.mx += v * fval(k);
          n.buf[k] -= v;
          q -= v * c;
        }
        if (n.buf[k] < 1e-7) delete n.buf[k];
      }
    } else if (n.t === "edit") {
      const M = outs(n, "code").map((c) => ({ c, m: node(c.b), w: 0, g: 0 }));
      M.forEach((x) => (x.w = Math.max(0, speed(x.m) * 6 - x.m.cb)));
      share(q, M);
      M.forEach((x) => {
        x.m.cb += x.g;
        x.c.f = x.g;
      });
    } else if (n.t === "medic") {
      if (!node(n.mt)?.bad) {
        n.mt = S.n.find(
          (m) => m.bad && (m.g || 0) === (n.g || 0) && (n.g || Math.hypot(m.x - n.x, m.y - n.y) <= reach()),
        )?.id;
        n.mw = 0;
      }
      if (n.mt) {
        n.mw += dt * Math.min(1, n.got / (ND.medic.c * 0.9)) * Math.pow(1.3, n.lv - 1);
        if (n.mw >= 20) {
          node(n.mt).bad = false;
          n.mt = null;
        }
      }
    } else if (n.t === "build") {
      const v = Math.min(n.cb, q);
      n.cb -= v;
      S.px += v;
    } else if (n.t === "mine") inc.cash += q * 7 * bonus();
    else if (n.t === "fw") {
      const u = S.rule === "dark" && !n.g ? 0 : n.got;
      n.df = u * Math.pow(1.3, sh("x", "def")) * Math.pow(1.12, S.smpL);
      def += u * Math.pow(1.3, sh("x", "def"));
    } else if (n.t === "atk") {
      for (const c of outs(n, "force")) {
        const m = node(c.b);
        m.fin = (m.fin || 0) + q / outs(n, "force").length;
        c.f = q;
      }
    }
  }
  for (const n of S.n)
    if (n.t === "vault") {
      n.busy = 1 - room(n) / holds();
      if (n.bad) continue;
      const over = n.busy > 0.98;
      for (const k in n.buf)
        if (over || px(+k.split("|")[0]) >= (n.th || 1.2)) {
          n.buf[k] -= pushFiles(
            n,
            k,
            over ? Math.min(n.buf[k], (bufN(n) * 0.05) / FT[+k.split("|")[0]].s) : n.buf[k],
          );
          if (n.buf[k] < 1e-7) delete n.buf[k];
        }
    }
  for (const n of S.n)
    if (n.t === "shred") {
      n.busy = 0;
      for (const k in n.buf) {
        n.busy += (n.buf[k] * FT[+k.split("|")[0]].s) / dt;
        S.shr += n.buf[k];
      }
      n.buf = {};
    }
  def *= Math.pow(1.12, S.smpL);
  S.def = def;
  while (S.smp >= smpNeed()) {
    S.smp -= smpNeed();
    S.smpL++;
    TELL("Your Sandbox learned something. Firewalls are stronger.");
  }
  while (S.px >= patchNeed()) {
    S.px -= patchNeed();
    S.patch++;
    S.patchT++;
    TELL("You earned a patch.");
  }
  while (S.mx >= modelNeed()) {
    S.mx -= modelNeed();
    S.model++;
    TELL("Your model reached level " + S.model + ".");
  }
  for (const n of S.n) if (n.t === "tgt") target(n, dt, inc);
  S.cash += inc.cash;
  S.rp += inc.res;
  S.earn += inc.cash;
  S.run += inc.cash;
  S.ci = (S.ci || 0) * Math.pow(0.6, dt) + (inc.cash / dt) * (1 - Math.pow(0.6, dt));
  S.ri = (S.ri || 0) * Math.pow(0.6, dt) + (inc.res / dt) * (1 - Math.pow(0.6, dt));
  world(dt);
  threat(dt);
  goalStep(dt);
}
const smpNeed = () => 600 * Math.pow(1.9, S.smpL),
  patchNeed = () => 900 * Math.pow(1.42, S.patchT),
  modelNeed = () => 4e5 * Math.pow(1.75, S.model);
/* the thing you break into */
const WHO = {
  crew: { n: "Rival crew", d: "Pays exploits.", h: 1 },
  corp: { n: "Company", d: "Pays three times the cash.", h: 1.5 },
  gov: { n: "Agency", d: "Pays research, about half a minute of it at once.", h: 1.8 },
  bank: {
    n: "Bank",
    d: "Only open now and then. One try, but it pays exploits, a patch and a lot of cash.",
    h: 2.4,
  },
};
const tLv = (n) => n.lvs?.[n.who || "crew"] || 1,
  tWall = (n) => 260 * Math.pow(1.75, tLv(n) - 1) * WHO[n.who || "crew"].h,
  tCore = (n) => 700 * Math.pow(1.75, tLv(n) - 1) * WHO[n.who || "crew"].h;
const tPay = (n) =>
  2500 *
  Math.pow(1.95, tLv(n) - 1) *
  Math.pow(1.5, sh("x", "loot")) *
  ({ corp: 3, bank: 6 }[n.who] || 1) *
  (n.who === "gov" ? 0.3 : 1);
const tExp = (n) =>
    ({ crew: 1 + Math.floor(tLv(n) / 4), bank: 3 + Math.floor(tLv(n) / 2) })[n.who || "crew"] || 0,
  tRes = (n) => (n.who === "gov" ? S.ri * 30 + 400 * Math.pow(1.6, tLv(n) - 1) : 0);
const reTgt = (n) => {
  n.wall = tWall(n);
  n.core = 0;
  n.time = 45;
};
function target(n, dt, inc) {
  n.who = n.who || "crew";
  n.lvs = n.lvs || {};
  if (n.time === undefined) reTgt(n);
  if (n.who === "bank" && !(S.bank > 0)) {
    n.who = n.prev || "crew";
    reTgt(n);
  }
  if (n.cool > 0) {
    n.cool -= dt;
    n.fin = 0;
    return;
  }
  const f = n.fin || 0;
  n.rate = f / dt;
  n.fin = 0;
  if (!f && n.core === 0 && n.wall >= tWall(n)) {
    n.time = 45;
    return;
  }
  n.time -= dt;
  let q = f;
  if (n.wall > 0) {
    const u = Math.min(n.wall, q);
    n.wall -= u;
    q -= u;
  }
  n.core += q;
  const w = n.who,
    L = tLv(n),
    done = (ok) => {
      n.lvs[w] = Math.max(1, L + (ok ? 1 : -1));
      n.cool = ok ? 4 : 6;
      if (w === "bank") {
        S.bank = 0;
        n.who = n.prev || "crew";
      }
      reTgt(n);
    };
  if (n.core >= tCore(n)) {
    const x = tExp(n),
      r = tRes(n);
    S.exp += x;
    inc.cash += tPay(n);
    S.rp += r;
    if (w === "bank") {
      S.patch++;
      S.patchT++;
    }
    S.breaks++;
    if (S.job?.k === "raid" && S.job.who === w && L >= S.job.n) S.job.won = 1;
    TELL(
      WHO[w].n +
        " breached. " +
        (x
          ? "You took " + x + (x > 1 ? " exploits." : " exploit.")
          : r
            ? "You took " + short(r) + " research."
            : "You took $" + short(tPay(n)) + "."),
    );
    done(true);
  } else if (n.time <= 0) {
    TELL(WHO[w].n + " shut you out.");
    done(false);
  }
}
/* the market: each file type sells for less the more of your income comes from it, and recovers when you leave it alone */
let mIn = FT.map(() => 0),
  mSz = 0;
const big = () => !!S.mk,
  px = (t) => (S.mk ? S.mk[t] * (S.hype?.t === t ? 2.5 : 1) : 1),
  kinds = () => FT.map((_, i) => i).filter((i) => i <= S.top && (!FNEED[i] || has(FNEED[i])));
const UN = {
  over: {
    n: "Overdrive",
    d: "A button that runs everything three times as fast for a minute. Recharges in ten.",
  },
  broker: { n: "Broker", d: "Grabbers can switch to the best-paying file type by themselves." },
  vault: { n: "Warehouse", d: "A new node that holds files until the price is good." },
  honey: { n: "Honeypot", d: "A new node that lures intruders away from everything else." },
  copy: { n: "Copier", d: "A new node that turns every file into two." },
  reach: { n: "Long reach", d: "Firewalls cover half again as much of the board." },
};
const payW = (t) =>
  ((px(t) * FT[t].v) / FT[t].s) *
  ((t === 5 && !count("sign")) || (t === 7 && !count("tag")) ? 0.1 : t === 6 && !count("rend") ? 0.05 : 1) *
  (t === 2 && !count("pack") ? 0.5 : 1);
const FL = [
  [1, "clean"],
  [2, "packed"],
  [4, "enhanced"],
  [8, "tagged"],
  [16, "signed"],
  [32, "repaired"],
  [128, "rendered"],
];
const jobText = (j) =>
  j.k === "order"
    ? "Sell " +
      short(j.n) +
      " " +
      [
        ...FL.filter((f) => j.need & f[0] && !(f[0] === 1 && j.need & 32)).map((f) => f[1]),
        ...FL.filter((f) => j.ban & f[0]).map((f) => "not " + f[1]),
      ].join(", ") +
      " " +
      FT[j.t].n.toLowerCase()
    : j.k === "raid"
      ? "Break into " +
        { crew: "a Rival crew", corp: "a Company", gov: "an Agency" }[j.who] +
        " at level " +
        j.n
      : "Stop " + j.n + " break-ins before they touch anything";
function offers() {
  const O = [],
    left = Object.keys(UN)
      .filter((u) => !S.un[u])
      .sort(() => R() - 0.5),
    K = [...kinds()].sort(() => R() - 0.5),
    rate = Math.max(4, S.sr || 0) * (170 + 20 * Math.min(10, S.done || 0));
  const can = [
    1,
    ...(has("pack") ? [2] : []),
    ...(has("enh") ? [4] : []),
    ...(has("tag") && has("gpu") ? [8] : []),
    ...(has("sign") ? [16] : []),
    ...(has("quar") ? [32] : []),
    ...(has("sim") ? [128] : []),
  ];
  for (const t of K) {
    if (O.length >= 2) break;
    const n = rate / FT[t].s;
    if (n < 4) continue;
    const c = [...can].sort(() => R() - 0.5),
      ban = has("enh") && R() < 0.45 ? (R() < 0.5 ? 4 : 2) : 0,
      q = c.filter((f) => f !== ban && f !== (ban === 4 ? 4 : 0)).slice(0, 1 + (R() < 0.5 ? 1 : 0));
    let need = q.reduce((a, b) => a | b, 0);
    if (need & 32) need |= 1;
    const z = Math.pow(10, Math.max(0, Math.floor(Math.log10(n)) - 1));
    O.push({
      k: "order",
      t,
      need,
      ban,
      n: Math.ceil((n * (need & 32 ? 0.22 : 1)) / z) * z,
      got: 0,
      time: 720,
    });
  }
  const T = S.n.find((n) => n.t === "tgt");
  if (T && has("hack")) {
    const who = pick(["crew", "corp", "gov"]);
    O.push({ k: "raid", who, n: (T.lvs?.[who] || 1) + 2, got: 0, time: 900 });
  }
  if (S.atkN !== undefined) O.push({ k: "hold", n: 2, got: 0, time: 900 });
  S.jobs = O.sort(() => R() - 0.5)
    .slice(0, 3)
    .map((o, i) => ({ ...o, un: left[i] || null }));
}
const jobPay = () => ({
  cash: Math.max(2e3, S.ci * 240),
  exp: has("hack") ? 3 + Math.floor((S.done || 0) / 2) : 0,
});
function world(dt) {
  for (const k of ["ov", "ovc", "lkc"]) if (S[k] > 0) S[k] -= dt;
  if (S.lk && (S.lk.left -= dt) <= 0) S.lk = null;
  const tot = mIn.reduce((a, b) => a + b, 0);
  S.sr = (S.sr || 0) + (mSz / dt - (S.sr || 0)) * Math.min(1, dt / 30);
  mSz = 0;
  if (!S.mk) {
    mIn.fill(0);
    if (S.run > 2e4) {
      S.mk = FT.map(() => 1);
      S.ms = FT.map(() => 0);
      S.hyT = 200;
      offers();
      TELL("You are big enough to move prices now. See World.");
    }
    return;
  }
  for (let t = 0; t < FT.length; t++) {
    const s = tot ? mIn[t] / tot : 0;
    S.ms[t] += (s - S.ms[t]) * Math.min(1, dt / 20);
    const g = 1.5 - 1.1 * S.ms[t];
    S.mk[t] += (g - S.mk[t]) * (1 - Math.exp(-dt / (g < S.mk[t] ? (t === 8 ? 140 : 420) : 260)));
  }
  mIn.fill(0);
  if (S.hype) {
    if ((S.hype.left -= dt) <= 0) S.hype = null;
  } else if ((S.hyT -= dt) <= 0) {
    const K = kinds(),
      m = S.ms.indexOf(Math.max(...S.ms)),
      t = pick(K.length > 1 ? K.filter((x) => x !== m) : K);
    S.hype = { t, left: 110 };
    S.hyT = 240 + R() * 180;
    TELL(FT[t].n + " sells for 2.5 times more for the next two minutes.");
  }
  if ((S.bkT = (S.bkT || 0) + dt) > 10) {
    S.bkT = 0;
    if (S.un.broker) {
      const w = payW,
        K = kinds().filter((t) => t < 3 || count("dec")),
        b = K.sort((x, y) => w(y) - w(x))[0];
      for (const n of S.n) if (n.t === "grab" && n.bk && n.ft !== b && w(b) > w(n.ft) * 1.25) n.ft = b;
    }
  }
  const j = S.job;
  if (j) {
    j.time -= dt;
    if (j.got >= j.n - 1e-6 || (j.k === "raid" && j.won)) {
      S.done = (S.done || 0) + 1;
      for (const g of S.goals || []) if (g.k === "jobs") g.got++;
      if (j.un && !S.un[j.un]) {
        S.un[j.un] = 1;
        TELL("Job done. You unlocked the " + UN[j.un].n + ".");
      } else {
        const p = jobPay();
        S.cash += p.cash;
        S.exp += p.exp;
        TELL("Job done. You made $" + short(p.cash) + (p.exp ? " and " + p.exp + " exploits." : "."));
      }
      S.job = null;
      offers();
    } else if (j.time <= 0) {
      TELL("You ran out of time on that job.");
      S.job = null;
      offers();
    }
  }
}
/* a run ends when its goals are met and you survive the final test, not when a number fills up */
const CRAFT = [
  [4, 1 | 4, 90],
  [6, 4 | 16 | 128, 90],
  [7, 4 | 8 | 16, 90],
  [8, 4 | 8 | 16, 90],
  [8, 4 | 8 | 16 | 128, 90],
];
const goalNew = () => {
  const p = S.rule,
    c = CRAFT[Math.min(4, tier())],
    G = [],
    own = {
      orbit: { k: "orbit", n: 3 },
      floor: { k: "floor", n: 120 },
      heat: { k: "heat", n: 90 },
      fade: { k: "fade", n: 60 },
      dark: { k: "dark", n: 90 },
    }[p];
  if (own) G.push(own);
  const more = [{ k: "mix", n: 90 }, { k: "clean", n: 3 }, ...(S.boots ? [{ k: "jobs", n: 2 }] : [])].sort(
    () => R() - 0.5,
  );
  G.push(
    ...(own
      ? more.slice(0, 1)
      : [
          { k: "mix", n: 90 },
          { k: "clean", n: 3 },
        ]),
    { k: "craft", t: c[0], need: c[1], n: c[2] },
  );
  S.goals = G.map((g) => ({ ...g, got: 0 }));
};
const goalText = (g) =>
  ({
    mix: "Have three file types each make a fifth of your sales, for 90 seconds",
    clean: "Stop 3 break-ins in a row before they touch anything",
    jobs: "Finish 2 jobs",
    orbit: "Use three quarters of your upload, 3 upload windows in a row",
    floor: "Keep 8 Sensors running with none infected, for 2 minutes",
    heat: "Run 3 Rigs that each lose less than 20% to heat, with 14 nodes on the board, for 90 seconds",
    fade: "Feed 10 nodes with at least 85% signal, for a minute",
    dark: "Have working Firewalls in 3 different chips, for 90 seconds",
  })[g.k] ||
  "Make half your money from " +
    FL.filter((f) => g.need & f[0])
      .map((f) => f[1])
      .join(", ") +
    " " +
    FT[g.t].n.toLowerCase() +
    ", for 90 seconds";
const goalsMet = () => !!S.goals && S.goals.every((g) => g.done);
function goalStep(dt) {
  if (!S.goals) goalNew();
  const hold = (g, ok) => {
    g.got = ok ? g.got + dt : Math.max(0, g.got - dt * 2);
  };
  for (const g of S.goals) {
    if (g.done) continue;
    if (g.k === "craft") {
      if (cAll > 0) {
        g.s = (g.s || 0) + (cHit / cAll - (g.s || 0)) * Math.min(1, dt / 8);
        hold(g, g.s >= 0.5);
      }
      cAll = cHit = 0;
    } else if (g.k === "mix") hold(g, !!S.ms && S.ms.filter((x) => x >= 0.19).length >= 3);
    else if (g.k === "floor")
      hold(
        g,
        S.n.filter((n) => n.t === "grab" && !n.bad && n.got > 0).length >= 8 &&
          !S.n.some((n) => n.t === "grab" && n.bad),
      );
    else if (g.k === "heat") {
      const q = S.n.filter((n) => n.t === "rig" && n.on);
      hold(
        g,
        S.n.length >= 14 && q.filter((n) => heatOf(n) < 0.2).length >= 3 && q.every((n) => heatOf(n) < 0.2),
      );
    } else if (g.k === "fade")
      hold(
        g,
        new Set(
          flat()
            .filter((c) => (c.k === "comp" || c.k === "gpu") && !c.dead && c.fd >= 0.85 && node(c.b)?.got > 0)
            .map((c) => c.b),
        ).size >= 10,
      );
    else if (g.k === "dark")
      hold(
        g,
        new Set(S.n.filter((n) => n.t === "fw" && n.g && !n.bad && n.df > 0).map((n) => n.g)).size >= 3,
      );
    else if (g.k === "orbit") {
      const u = (S.dw ??= { u: 0, v: 0 });
      if (dishUp()) {
        for (const n of S.n)
          if (n.t === "line" && n.load?.up) {
            u.u += n.load.up[0];
            u.v += n.load.up[1];
          }
      } else if (u.v > 0) {
        g.got = u.u / u.v >= 0.75 ? g.got + 1 : 0;
        TELL("That window used " + Math.round((u.u / u.v) * 100) + "% of your upload.");
        u.u = u.v = 0;
      }
    }
    if (g.got >= g.n - 1e-6) {
      g.got = g.n;
      g.done = 1;
      TELL("Goal done: " + goalText(g) + "." + (goalsMet() ? " The final test is ready, under World." : ""));
    }
  }
}
let cAll = 0,
  cHit = 0;
const sold = (t, f, c) => {
  cAll += c;
  const g = S.goals?.find((g) => g.k === "craft");
  if (g && g.t === t && (f & g.need) === g.need) cHit += c;
};
function spawn(k, door) {
  const B = BUG[k],
    n = (B.c || 1) + (k === "swarm" ? 0 : Math.min(2, Math.floor((S.atkN || 0) / 12))),
    hp = thPow() * 6 * B.hp;
  S.wv = S.wv || { hits: 0, took: 0, n };
  for (let i = 0; i < n; i++)
    S.ix.push({
      id: S.uid++,
      k,
      hp,
      max: hp,
      at: door,
      to: null,
      p: 0,
      T: 1,
      w: 1 + i * 1.4,
      seen: [door],
      hit: 0,
    });
}
/* the final test: waves for two and a half minutes. Too many infected nodes at once and it is over */
function testStep(dt) {
  const B = S.boss;
  B.left -= dt;
  B.next -= dt;
  const D = S.n.filter((n) => ["line", "grab", "send"].includes(n.t) && next(n.id).length);
  if (B.next <= 0 && B.left > 20 && D.length) {
    const k = pick(["worm", "thief", "swarm", "siege"]),
      E = k === "thief" ? D.filter((n) => n.t !== "send") : D;
    B.w++;
    B.next = 24;
    spawn(k, pick(E.length ? E : D).id);
    TELL("Wave " + B.w + ": " + BUG[k].n + ".");
  }
  if (S.ix.length) hunt(dt);
  B.sick = S.n.filter((n) => n.bad).length;
  if (B.sick >= B.max) {
    S.ix = [];
    S.wv = null;
    S.boss = null;
    S.bossC = S.t + 60;
    S.atkT = 150;
    TELL("Test failed: " + B.max + " nodes were infected at once. You can try again in a minute.");
  } else if (B.left <= 0 && (!S.ix.length || B.left < -30)) {
    S.ix = [];
    S.wv = null;
    S.boss = null;
    S.won = 1;
    S.atkT = 200;
    TELL("You passed. You can reboot and move somewhere new.");
  }
}
/* intruders come in through a node that faces the internet and move along your cables. Firewalls hurt whatever is inside their reach */
const BUG = {
  worm: { n: "Worm", d: "Infects every node it stops at.", hp: 1, t: 3.4 },
  thief: { n: "Thief", d: "Heads for a Sender and takes 12% of your cash.", hp: 0.8, t: 3.2 },
  swarm: { n: "Swarm", d: "Four small fast ones that split up.", hp: 0.35, t: 2, c: 4 },
  siege: { n: "Siege", d: "Slow and tough. Goes for your Firewalls.", hp: 1.6, t: 5 },
};
const thPow = () =>
  S.atkN === undefined
    ? 0
    : Math.max(
        (S.rule === "hunt" ? 2.2 : 1) *
          6 *
          Math.pow(1.24, Math.min(60, S.atkN)) *
          (1 + Math.sqrt(Math.max(0, S.ci)) / 60),
        S.def * Math.min(1, 0.25 + 0.04 * S.atkN),
      );
const reach = () => (S.un?.reach ? 750 : 500),
  mid = (n) => [n.x + 108, n.y + (n.t === "chip" || n.t !== "pin" ? 120 : 50)],
  shut = (n) => !n || (!!S.lk && (n.id === S.lk.id || (n.io && n.g === S.lk.id)));
const next = (id) => {
  const o = [];
  for (const c of S.c) {
    if (c.tmp) continue;
    if (c.a === id) o.push(c.b);
    else if (c.b === id) o.push(c.a);
  }
  return o;
};
function seek(id, ok, max) {
  const Q = [[id, null, 0]],
    s = new Set([id]);
  while (Q.length) {
    const [x, f, d] = Q.shift();
    if (d && ok(node(x))) return f;
    if (d >= max) continue;
    for (const y of next(x))
      if (!s.has(y) && !shut(node(y))) {
        s.add(y);
        Q.push([y, f ?? y, d + (node(y).io ? 0 : 1)]);
      }
  }
  return null;
}
/* where an intruder is, on its own board and as seen from each board outside it */
function spotsOf(b) {
  const a = node(b.at);
  if (!a) return [];
  let L, p;
  if (b.to != null) {
    const z = node(b.to),
      c = S.c.find((c) => (c.a === b.at && c.b === b.to) || (c.b === b.at && c.a === b.to));
    if (!z || !c) return [];
    L = lvOf(node(c.a), true);
    const it = (n) => (n.io && n.g !== L ? chip(n.g) : n),
      u = mid(it(a)),
      v = mid(it(z)),
      q = b.p / b.T;
    p = [u[0] + (v[0] - u[0]) * q, u[1] + (v[1] - u[1]) * q];
  } else {
    L = a.g || 0;
    p = mid(a);
  }
  const o = [{ L, p, q: 1 }];
  while (L) {
    const g = chip(L);
    if (!g) break;
    L = g.p;
    o.push({ L, p: mid(g), q: 0.5 });
  }
  return o;
}
function threat(dt) {
  if (has("hack")) {
    if (S.bank > 0) {
      S.bank -= dt;
    } else if ((S.bankT -= dt) <= 0) {
      S.bankT = 260 + R() * 160;
      if (count("tgt")) {
        S.bank = 75;
        TELL("A Bank left a door open. You have 75 seconds.");
      }
    }
  }
  if (S.boss) return testStep(dt);
  if (S.atkN === undefined) {
    if (S.run > 6000 && has("fw")) {
      S.atkN = 0;
      S.atkT = 150;
      TELL("Someone has noticed you. A break-in is coming.");
    }
    return;
  }
  if (S.ix.length) return hunt(dt);
  S.atkT -= dt;
  if (S.atkT < 45 && !S.nx) {
    const D = S.n.filter((n) => ["line", "grab", "send"].includes(n.t) && next(n.id).length);
    if (!D.length) {
      S.atkT = 60;
      return;
    }
    const K = [
      "worm",
      ...(S.atkN >= 2 ? ["thief"] : []),
      ...(S.atkN >= 5 ? ["swarm"] : []),
      ...(S.atkN >= 8 ? ["siege"] : []),
    ];
    const k = pick(K),
      E = k === "thief" ? D.filter((n) => n.t !== "send") : D;
    S.nx = { k: E.length ? k : "worm", door: pick(E.length ? E : D).id };
  }
  if (S.nx && !node(S.nx.door)) S.nx = null;
  if (S.atkT > 0 || !S.nx) return;
  const { k, door } = S.nx,
    B = BUG[k],
    n = (B.c || 1) + (k === "swarm" ? 0 : Math.min(2, Math.floor(S.atkN / 12))),
    hp = thPow() * 6 * B.hp;
  S.nx = null;
  S.wv = { hits: 0, took: 0, n };
  for (let i = 0; i < n; i++)
    S.ix.push({
      id: S.uid++,
      k,
      hp,
      max: hp,
      at: door,
      to: null,
      p: 0,
      T: 1,
      w: 1 + i * 1.4,
      seen: [door],
      hit: 0,
    });
  TELL("They are in, through the " + ND[node(door).t].n + ".");
}
function hunt(dt) {
  for (const b of S.ix) {
    const a = node(b.at);
    if (!a) {
      b.gone = 1;
      continue;
    }
    if (b.to != null) {
      if (!spotsOf(b).length) {
        b.to = null;
        b.w = 1;
      } else if ((b.p += dt) >= b.T) {
        b.at = b.to;
        b.to = null;
        b.seen.push(b.at);
        const n = node(b.at);
        b.w = n.io
          ? 0
          : n.t === "honey" && !n.bad
            ? 25
            : b.k === "swarm"
              ? 2
              : b.k === "siege"
                ? 6
                : b.k === "thief"
                  ? 5
                  : 3;
      }
      continue;
    }
    if ((b.w -= dt) > 0) continue;
    const free = (y) => {
        const n = node(y);
        return n && !shut(n) && !b.seen.includes(y);
      },
      bait = seek(b.at, (n) => n.t === "honey" && !n.bad && !b.seen.includes(n.id), 5),
      can =
        bait == null &&
        !["line", "rig", "tgt", "shred", "honey", "pin"].includes(a.t) &&
        (a.t !== "fw" || b.k === "siege");
    if (b.k === "thief" && a.t === "send") {
      const c = S.cash * 0.12;
      S.cash -= c;
      S.wv.took += c;
      b.gone = 1;
      TELL("A Thief got away with $" + short(c) + ".");
      continue;
    }
    if (can && !a.bad && b.k !== "thief" && b.seen.length > 1) {
      a.bad = true;
      b.hit++;
      S.wv.hits++;
      if (b.hit >= (b.k === "swarm" ? 1 : 3)) {
        b.gone = 1;
        continue;
      }
    }
    let to = bait;
    if (to == null)
      to =
        b.k === "thief"
          ? seek(b.at, (n) => n.t === "send", 40)
          : b.k === "siege"
            ? seek(b.at, (n) => n.t === "fw" && !n.bad, 40)
            : null;
    if (to == null) {
      const o = next(b.at).filter(free);
      to = o.length ? pick(o) : null;
    }
    if (to == null) {
      const o = next(b.at).filter((y) => !shut(node(y)));
      b.stuck = (b.stuck || 0) + 1;
      if (b.stuck > 4) {
        b.gone = 1;
        continue;
      }
      if (!o.length) {
        b.w = 3;
        continue;
      }
      to = pick(o);
    }
    b.to = to;
    b.p = 0;
    b.T = BUG[b.k].t * (node(to).io ? 0.5 : 1);
  }
  /* each Firewall works on one intruder at a time */
  const at = new Map(S.ix.map((b) => [b, spotsOf(b)]));
  for (const f of S.n) {
    f.on_ = 0;
    if (f.t !== "fw" || f.bad || !(f.df > 0)) continue;
    const [x, y] = mid(f);
    let best = null;
    for (const [b, L] of at)
      if (!b.gone && b.hp > 0)
        for (const s of L)
          if (s.L === (f.g || 0) && ((s.L && s.q === 1) || Math.hypot(s.p[0] - x, s.p[1] - y) <= reach())) {
            if (!best || s.q > best.q) best = { b, q: s.q };
            break;
          }
    if (best) {
      best.b.hp -= f.df * best.q * dt;
      f.on_ = best.b.id;
    }
  }
  S.ix = S.ix.filter((b) => !b.gone && b.hp > 0);
  if (S.ix.length || S.boss) return;
  const w = S.wv || { hits: 0, took: 0, n: 1 };
  S.wv = null;
  S.atkT = (150 + R() * 100) * (S.rule === "hunt" ? 0.5 : S.rule === "dark" ? 0.55 : 1);
  if (!w.hits && !w.took) {
    S.atkN += 1;
    S.held++;
    for (const g of S.goals || []) if (g.k === "clean" && !g.done) g.got++;
    const c = S.ci * 30;
    S.cash += c;
    if (has("hack")) S.exp += 1;
    if (S.job?.k === "hold") S.job.got++;
    TELL(
      "Break-in stopped. You kept $" +
        short(c) +
        " of their money" +
        (has("hack") ? " and an exploit." : "."),
    );
  } else {
    S.lost++;
    for (const g of S.goals || []) if (g.k === "clean" && !g.done) g.got = 0;
    S.atkN = Math.max(0, S.atkN - 0.5);
    TELL(
      "They are gone. " +
        (w.hits ? w.hits + (w.hits > 1 ? " nodes are" : " node is") + " infected." : "Your nodes are fine."),
    );
  }
}
const short = (x) => {
  if (!isFinite(x)) return "0";
  const a = Math.abs(x);
  if (a < 10) return (Math.round(x * 10) / 10).toString();
  if (a < 1e4) return Math.round(x).toLocaleString("en-US");
  const u = ["K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp"],
    i = Math.min(u.length, Math.floor(Math.log10(a) / 3 + 2e-4));
  const v = x / Math.pow(10, i * 3);
  return (Math.abs(v) < 100 ? v.toFixed(1) : Math.round(v)) + u[i - 1];
};
/* building */
function mk(t, x, y) {
  const n = { id: S.uid++, t, x, y, lv: 1 };
  if (t === "line") Object.assign(n, { down: 1, up: 1 });
  if (t === "grab") n.ft = 0;
  if (t === "rig") Object.assign(n, { cs: 0, hw: Array(14).fill(0) });
  if ((ND[t].i || []).some((k) => k === "file" || k === "inf")) n.buf = {};
  if (t === "build") n.cb = 0;
  S.n.push(n);
  return n;
}
const fits = (a, k, b) =>
  a !== b && a && b && oK(a).includes(k) && iK(b).includes(k) && lvOf(a, true) === lvOf(b, false);
const A = {
  place(t, x, y, g = 0) {
    const p = price(t);
    if (!open(t) || S.cash < p || full(g)) return null;
    S.cash -= p;
    const n = mk(t, x, y);
    if (g) n.g = g;
    if (t === "vault" && S.rule === "orbit") n.th = 0.1;
    return n;
  },
  wire(a, k, b) {
    a = node(a);
    b = node(b);
    if (!fits(a, k, b)) return false;
    const o = S.c.find((c) => c.a === a.id && c.b === b.id && c.k === k);
    if (o) {
      A.cut(o.id);
      return true;
    }
    if (loop(b, a)) return "loop";
    S.c.push({ id: S.uid++, a: a.id, b: b.id, k, p: 0 });
    return true;
  },
  cut(id) {
    S.c = S.c.filter((c) => c.id !== id);
  },
  level(id, k) {
    const n = node(id),
      c = lvlCost(n, k);
    if (S.cash < c || (!ND[n.t].lc && n.t !== "line")) return false;
    S.cash -= c;
    if (n.t === "line") n[k]++;
    else n.lv++;
    return true;
  },
  part(id, i) {
    const n = node(id),
      k = slots(n)[i],
      c = HW[k].$(n.hw[i] + 1);
    if (S.cash < c) return false;
    S.cash -= c;
    n.hw[i]++;
    return true;
  },
  grow(id) {
    const n = node(id),
      c = caseCost(n);
    if (n.cs >= 2 || !has(n.cs ? "case3" : "case2") || S.cash < c) return;
    S.cash -= c;
    const old = CASE[n.cs],
      nw = CASE[n.cs + 1],
      h = Array(14).fill(0),
      u = [];
    old.forEach((k, i) => {
      const j = nw.findIndex((z, q) => z === k && !u.includes(q));
      u.push(j);
      h[j] = n.hw[i];
    });
    n.hw = h;
    n.cs++;
  },
  board() {
    const c = boardCost();
    if (S.cash < c) return false;
    S.cash -= c;
    S.bd++;
    return true;
  },
  share(id, i) {
    const c = S.c.find((c) => c.id === id);
    if (c) c.sh = i;
    _E = null;
  },
  who(id, w) {
    const n = node(id);
    if (w === "bank" && !(S.bank > 0)) return;
    if (w === "bank") n.prev = n.who || "crew";
    n.who = w;
    n.cool = 0;
    reTgt(n);
  },
  mains() {
    const c = mainsCost();
    if (S.cash < c) return false;
    S.cash -= c;
    S.mains++;
    return true;
  },
  res(r) {
    if (!canRes(r) || S.rp < rcost(r)) return false;
    S.rp -= rcost(r);
    S.res[r] = 1;
    S.top = FNEED.reduce((a, f, i) => (!f || has(f) ? i : a), 0);
    return true;
  },
  shop(s, k) {
    const c = shopCost(s, k),
      w = { x: "exp", p: "patch", k: "ker" }[s];
    if (S[w] < c) return false;
    S[w] -= c;
    S.shop[s][k] = sh(s, k) + 1;
    return true;
  },
  pack(ids, L, name) {
    const I = packInfo(ids, L);
    if (I.err || S.cash < chipCost()) return null;
    S.cash -= chipCost();
    const it = ids.map((i) => S.n.find((n) => n.id === i) || chip(i)),
      X = it.map((n) => n.x),
      Y = it.map((n) => n.y),
      g = {
        id: S.uid++,
        t: "chip",
        name,
        sz: 0,
        p: L,
        x: Math.round(X.reduce((a, b) => a + b, 0) / X.length / 24) * 24,
        y: Math.min(...Y),
      };
    S.g.push(g);
    for (const n of it) n.t === "chip" ? (n.p = g.id) : (n.g = g.id);
    let yi = Math.min(...Y),
      yo = yi;
    const cut = new Set([...I.ins, ...I.outs].flatMap((p) => p.cs));
    S.c = S.c.filter((c) => !cut.has(c));
    const add = (a, k, b, sh) => {
      if (!S.c.some((c) => c.a === a && c.b === b && c.k === k))
        S.c.push({ id: S.uid++, a, b, k, p: 0, ...(sh === undefined || sh === 2 ? {} : { sh }) });
    };
    for (const p of I.ins) {
      const q = { id: S.uid++, t: "pin", io: "in", k: p.k, g: g.id, x: Math.min(...X) - 312, y: yi };
      yi += 168;
      S.q.push(q);
      for (const s of p.src) {
        const m = p.cs.filter((c) => c.a === s);
        add(s, p.k, q.id, m.length === 1 ? m[0].sh : 2);
      }
      const first = p.cs.filter((c) => c.a === p.src[0]);
      for (const c of first) add(q.id, p.k, c.b, first.length > 1 ? c.sh : 2);
    }
    for (const p of I.outs) {
      const q = { id: S.uid++, t: "pin", io: "out", k: p.k, g: g.id, x: Math.max(...X) + 312, y: yo };
      yo += 168;
      S.q.push(q);
      add(p.cs[0].a, p.k, q.id, p.cs.length === 1 ? p.cs[0].sh : 2);
      for (const c of p.cs) add(q.id, p.k, c.b, p.cs.length > 1 ? c.sh : 2);
    }
    return g;
  },
  unpack(id) {
    const g = chip(id);
    if (!g || seats(g.p) - 1 + seats(id) > capOf(g.p)) return false;
    const mv = [...S.n.filter((n) => n.g === id), ...S.g.filter((x) => x.p === id)],
      x0 = Math.min(...mv.map((n) => n.x)),
      y0 = Math.min(...mv.map((n) => n.y));
    for (const q of pinsOf(id)) {
      const A0 = S.c.filter((c) => c.b === q.id),
        B0 = S.c.filter((c) => c.a === q.id);
      for (const a of A0)
        for (const b of B0)
          if (!S.c.some((c) => c.a === a.a && c.b === b.b && c.k === q.k))
            S.c.push({
              id: S.uid++,
              a: a.a,
              b: b.b,
              k: q.k,
              p: 0,
              sh: (a.sh ?? 2) !== 2 ? a.sh : (b.sh ?? 2),
            });
      S.c = S.c.filter((c) => c.a !== q.id && c.b !== q.id);
      S.q = S.q.filter((z) => z !== q);
    }
    for (const n of mv) {
      n.x += g.x - x0;
      n.y += g.y - y0;
      n.t === "chip" ? (n.p = g.p) : (n.g = g.p);
    }
    S.g = S.g.filter((z) => z !== g);
    S.cash += chipCost() * 0.5;
    S.plan = null;
    return true;
  },
  junk(id) {
    const G = under(id),
      D = deep(id);
    if (D.filter((n) => n.t === "line").length >= count("line")) return false;
    for (const n of D) {
      S.n = S.n.filter((z) => z !== n);
      S.cash += price(n.t) * 0.5;
    }
    S.q = S.q.filter((p) => !G.includes(p.g));
    S.g = S.g.filter((g) => !G.includes(g.id));
    S.c = S.c.filter((c) => node(c.a) && node(c.b));
    S.plan = null;
    return true;
  },
  pin(g, io, k, x, y) {
    if (pinsOf(g).length >= pinCap(g)) return null;
    const q = { id: S.uid++, t: "pin", io, k, g, x, y };
    S.q.push(q);
    return q;
  },
  unpin(id) {
    S.q = S.q.filter((p) => p.id !== id);
    S.c = S.c.filter((c) => c.a !== id && c.b !== id);
  },
  size(id) {
    const c = sizeCost(id);
    if (S.cash < c) return false;
    S.cash -= c;
    chip(id).sz = (chip(id).sz || 0) + 1;
    return true;
  },
  stamp(d, same, x, y, L = 0) {
    const z = designCost(d, same);
    if (z.no || S.cash < z.c || full(L)) return null;
    S.cash -= z.c;
    const gid = d.g.map(() => S.uid++);
    d.g.forEach((g, i) =>
      S.g.push({
        id: gid[i],
        t: "chip",
        name: g.name,
        sz: g.sz || 0,
        x: i ? g.x : x,
        y: i ? g.y : y,
        p: i ? gid[g.p] : L,
      }),
    );
    const id = d.n.map((b) => {
      if (b.io) {
        const q = { id: S.uid++, t: "pin", io: b.io, k: b.k, g: gid[b.g], x: b.x, y: b.y };
        S.q.push(q);
        return q.id;
      }
      const n = mk(b.t, b.x, b.y);
      n.g = gid[b.g];
      if (b.ft !== undefined) n.ft = Math.min(b.ft, S.top);
      if (b.who) n.who = b.who;
      if (b.auto) n.auto = true;
      if (same) {
        n.lv = b.lv || 1;
        if (b.down) {
          n.down = b.down;
          n.up = b.up;
        }
        if (b.hw) {
          n.hw = [...b.hw];
          n.cs = b.cs || 0;
        }
      }
      return n.id;
    });
    for (const [a, k, b, s] of d.c) S.c.push({ id: S.uid++, a: id[a], b: id[b], k, p: 0, sh: s });
    return chip(gid[0]);
  },
  test() {
    if (!goalsMet() || S.boss || S.won || S.t < (S.bossC || 0)) return false;
    if (S.atkN === undefined) S.atkN = 0;
    S.ix = [];
    S.nx = null;
    S.wv = null;
    S.boss = { left: 150, next: 3, w: 0, sick: 0, max: Math.max(4, Math.round(S.n.length * 0.25)) };
    return true;
  },
  job(i) {
    if (S.job || !S.jobs[i]) return;
    S.job = S.jobs[i];
    S.jobs = [];
    if (S.job.k === "hold" && !S.ix.length) S.atkT = Math.min(S.atkT, 60);
  },
  drop() {
    S.job = null;
    offers();
    S.jobC = S.t + 180;
  },
  swap() {
    if (S.t < (S.jobC || 0)) return;
    offers();
    S.jobC = S.t + 180;
  },
  lock(id) {
    if (S.lkc > 0) return false;
    S.lk = { id, left: 25 };
    S.lkc = 45;
    return true;
  },
  over() {
    if (!S.un.over || S.ovc > 0) return false;
    S.ov = 60;
    S.ovc = 600;
    return true;
  },
  sell(id) {
    const n = node(id);
    if (!n || (n.t === "line" && count("line") < 2)) return;
    S.plan = null;
    S.n = S.n.filter((x) => x !== n);
    S.c = S.c.filter((c) => c.a !== id && c.b !== id);
    S.cash += price(n.t) * 0.5;
  },
  kind(id, t) {
    const n = node(id);
    if (t <= S.top && (!FNEED[t] || has(FNEED[t]))) n.ft = t;
  },
  clean(id) {
    const n = node(id);
    n.bad = false;
    if (n.buf) n.buf = {};
  },
  reboot(rule) {
    const g = kerGain();
    if (!canBoot()) return false;
    const won = S.rule && S.rule !== "none" ? { ...S.beat, [S.rule]: 1 } : S.beat;
    const keep = {
      un: S.un,
      done: S.done,
      lib: S.lib,
      bp: S.bp,
      last: snap(),
      max: S.max,
      beat: won,
      best: Math.max(S.best || 0, S.run),
      ker: S.ker + g,
      kt: S.kt + g,
      shop: S.shop,
      boots: S.boots + 1,
      tier: tier() + 1,
      earn: S.earn,
      seen: S.seen,
    };
    fresh();
    Object.assign(S, keep);
    S.rule = RULE[rule] ? rule : "none";
    S.shop.x = {};
    S.shop.p = {};
    S.cl = Math.pow(2, 1 * sh("k", "all")) * Math.pow(1.25, 1 * Object.keys(S.beat).length);
    S.rl = Math.pow(2, 1 * sh("k", "res")) * Math.pow(2, 1 * 0.8 * sh("k", "all"));
    const l = Object.keys(RS)
      .filter((r) => r !== "boot" && !RS[r].t)
      .sort((a, b) => RS[a].$ - RS[b].$);
    let c = sh("k", "start");
    for (const r of l)
      if (c > 0 && (!RS[r].r || has(RS[r].r))) {
        S.res[r] = 1;
        c--;
      }
    S.top = FNEED.reduce((a, f, i) => (!f || has(f) ? i : a), 0);
    S.cash = 60 * S.cl * Math.pow(20, sh("k", "cash"));
    S.offer = null;
    return true;
  },
};
const kerGain = () =>
  Math.max(
    1,
    Math.floor(Math.pow(Math.max(0, Math.log10(1 + S.run / 1e7)), 1.55) * RULE[S.rule || "none"].x),
  );
/* every reboot can run under a different rule */
const RULE = {
  none: { n: "Business as usual", d: "No twist.", x: 1 },
  dim: { n: "Brownout", d: "Less than half the power.", x: 1.7 },
  sick: { n: "Outbreak", d: "Two out of three files are infected.", x: 1.6 },
  dial: { n: "Bad line", d: "A third of the bandwidth.", x: 1.8 },
  hunt: { n: "Hunted", d: "Break-ins come twice as often and hit twice as hard.", x: 1.6 },
  tight: { n: "Tiny desk", d: "Room for 40% fewer nodes.", x: 1.7 },
  lock: { n: "Locked up", d: "Every file arrives locked. Decryptors are open from the start.", x: 1.5 },
};
/* places. Every reboot moves you somewhere with its own physics and its own goals */
Object.assign(RULE, {
  orbit: {
    env: 1,
    n: "Orbit",
    x: 1.7,
    d: "Your dish points one way at a time: a minute of download, then a minute of upload, at more than twice the speed. Warehouses are open from the start.",
  },
  floor: {
    env: 1,
    n: "Factory floor",
    x: 1.6,
    d: "No internet for downloads. Grabbers become Sensors that make files on their own, a little each, and every Sensor is a way in for intruders. More board space.",
  },
  heat: {
    env: 1,
    n: "Hot vault",
    x: 1.7,
    d: "Underground, with no airflow. A Rig loses compute for every node close to it, so give Rigs room to breathe.",
  },
  fade: {
    env: 1,
    n: "Old ship",
    x: 1.6,
    d: "Bad wiring. Compute and graphics fade along the cable, so long runs lose most of it. Build tight, or put Rigs inside chips.",
  },
  dark: {
    env: 1,
    n: "Dark site",
    x: 1.8,
    d: "Someone is always watching. Firewalls only work inside chips, and break-ins come almost twice as often.",
  },
});
const PLACES = Object.keys(RULE).filter((k) => RULE[k].env),
  placeName = () => (RULE[S.rule]?.env ? RULE[S.rule].n : "Home lab");
const offerRules = () => {
  if (!S.offer || S.offer.some((k) => !RULE[k]?.env))
    S.offer = PLACES.filter((k) => k !== S.rule)
      .sort((a, b) => !!S.beat[a] - !!S.beat[b] || R() - 0.5)
      .slice(0, 3);
  return S.offer;
};
const cl = () => S?.cl || 1,
  canBoot = () => !!S.won || !!S.res.boot;
const dishUp = () => S.t % 120 >= 60,
  dishLeft = () => 60 - (S.t % 60);
/* how much a Rig loses to the nodes crowding it, and what is left of compute at the far end of a cable */
const crowd = (n) =>
    S.n.filter((m) => m !== n && (m.g || 0) === (n.g || 0) && (n.g || Math.hypot(m.x - n.x, m.y - n.y) < 430))
      .length,
  heatOf = (n) => (S.rule === "heat" ? Math.min(0.75, 0.12 * crowd(n)) : 0);
const runLen = (c) =>
    (c.segs || [c]).reduce((s, x) => {
      const a = node(x.a),
        b = node(x.b);
      if (!a || !b) return s;
      const L = lvOf(a, true),
        it = (n) => (n.io && n.g !== L ? chip(n.g) : n),
        u = it(a),
        v = it(b);
      return s + (Math.hypot(u.x - v.x, u.y - v.y) || 0);
    }, 0),
  fadeOf = (c) => (S.rule === "fade" ? Math.max(0.2, 1 - Math.max(0, runLen(c) - 340) * 0.0006) : 1);
const cap = () => Math.floor((14 + 4 * S.bd) * (S.rule === "tight" ? 0.6 : S.rule === "floor" ? 1.6 : 1)),
  boardCost = () => cl() * 2500 * Math.pow(5, S.bd);
/* blueprints: a saved board that builds itself as money comes in */
const keepN = (n, lv) =>
  n.io
    ? { t: "pin", io: n.io, k: n.k, x: n.x, y: n.y }
    : {
        t: n.t,
        x: n.x,
        y: n.y,
        ft: n.ft,
        who: n.who === "bank" ? "crew" : n.who,
        auto: n.auto,
        ...(lv ? { lv: n.lv, down: n.down, up: n.up, hw: n.hw && [...n.hw], cs: n.cs } : {}),
      };
const copyOf = (N, G, lv) => {
  const L = [...N, ...S.q.filter((p) => G.some((g) => g.id === p.g))],
    id = new Map(L.map((n, i) => [n.id, i])),
    gi = new Map(G.map((g, i) => [g.id, i]));
  return {
    n: L.map((n) => ({ ...keepN(n, lv), g: gi.get(n.g) ?? -1 })),
    g: G.map((g) => ({ name: g.name, sz: g.sz, x: g.x, y: g.y, p: gi.get(g.p) ?? -1 })),
    c: S.c
      .filter((c) => !c.tmp && id.has(c.a) && id.has(c.b))
      .map((c) => [id.get(c.a), c.k, id.get(c.b), c.sh ?? 2]),
  };
};
const snap = () => copyOf(S.n, S.g),
  design = (id) => ({ name: chip(id).name, ...copyOf(deep(id), under(id).map(chip), true) });
/* what a copy costs right now, part by part. Prices climb as you own more, so count them one at a time */
function designCost(d, same) {
  const N = S.n,
    G = S.g;
  let c = 0,
    no = "";
  S.n = [...N];
  S.g = [...G];
  try {
    for (const g of d.g) {
      c += chipCost();
      S.g.push({});
      for (let i = 0; i < (g.sz || 0); i++) c += cl() * 12000 * Math.pow(6, i);
    }
    for (const b of d.n) {
      if (b.io) continue;
      if (!open(b.t)) {
        no = ND[b.t].n;
        break;
      }
      c += price(b.t);
      S.n.push({ t: b.t });
      if (same) {
        if (b.t === "line") {
          for (let i = 1; i < b.down; i++) c += lvlCost({ t: "line", down: i }, "down");
          for (let i = 1; i < b.up; i++) c += lvlCost({ t: "line", up: i }, "up");
        } else if (ND[b.t].lc) for (let i = 1; i < b.lv; i++) c += lvlCost({ t: b.t, lv: i });
        if (b.hw) {
          if (b.cs && !has(b.cs > 1 ? "case3" : "case2")) {
            no = "a bigger case";
            break;
          }
          for (let i = 0; i < (b.cs || 0); i++) c += caseCost({ cs: i });
          slots(b).forEach((k, i) => {
            for (let q = 1; q <= b.hw[i]; q++) c += HW[k].$(q);
          });
        }
      }
    }
  } finally {
    S.n = N;
    S.g = G;
  }
  return { c: Math.round(c), no };
}
/* which cables a selection would have to bring out as pins */
function packInfo(ids, L) {
  const sel = new Set(ids),
    it = (n, out) => (n.io && n.g !== L ? n.g : n.id),
    R = S.c.filter((c) => {
      const a = node(c.a);
      return a && node(c.b) && !c.tmp && lvOf(a, true) === L;
    }),
    ins = [],
    outs = [];
  const by = new Map();
  for (const c of R) {
    const a = sel.has(it(node(c.a), true)),
      b = sel.has(it(node(c.b), false));
    if (a === b) continue;
    const z = (a ? "o" : "i") + c.a + c.k;
    if (!by.has(z)) by.set(z, { out: a, k: c.k, src: [c.a], cs: [] });
    by.get(z).cs.push(c);
  }
  const same = new Map();
  for (const p of by.values()) {
    if (p.out) {
      outs.push(p);
      continue;
    }
    const z =
        p.k +
        p.cs
          .map((c) => c.b)
          .sort()
          .join(),
      o = same.get(z);
    if (o) {
      o.src.push(...p.src);
      o.cs.push(...p.cs);
    } else {
      same.set(z, p);
      ins.push(p);
    }
  }
  const pins = ins.length + outs.length;
  return {
    ins,
    outs,
    pins,
    n: ids.length,
    err:
      ids.length < 2
        ? "Pick at least two nodes"
        : ids.length > 8
          ? "A new chip holds 8 nodes"
          : pins > 8
            ? "That needs " + pins + " pins, and a new chip has 8"
            : "",
  };
}
function startPlan(bp) {
  if (S.g.length) return;
  const map = {},
    used = new Set(),
    gid = (bp.g || []).map(() => S.uid++);
  (bp.g || []).forEach((g, i) =>
    S.g.push({ id: gid[i], t: "chip", name: g.name, sz: g.sz || 0, x: g.x, y: g.y, p: gid[g.p] || 0 }),
  );
  bp.n.forEach((b, i) => {
    if (b.io) {
      const q = { id: S.uid++, t: "pin", io: b.io, k: b.k, g: gid[b.g], x: b.x, y: b.y };
      S.q.push(q);
      map[i] = q.id;
      return;
    }
    const n = S.n.find((n) => n.t === b.t && !used.has(n));
    if (n) {
      used.add(n);
      map[i] = n.id;
      n.x = b.x;
      n.y = b.y;
      n.g = gid[b.g] || 0;
    }
  });
  S.c = S.c.filter((c) => fits(node(c.a), c.k, node(c.b)));
  S.plan = { bp, map, gid };
  planStep(true);
}
function planStep(wireOnly) {
  const P = S.plan;
  if (!P) return false;
  S.c = S.c.filter((c) => !c.tmp);
  let ch = false;
  const ord = ["line", "grab", "send", "rig", "shred", "scan", "lab"],
    q = P.bp.n
      .map((b, i) => i)
      .filter((i) => !(i in P.map))
      .sort((a, b) => {
        const f = (i) => {
          const z = ord.indexOf(P.bp.n[i].t);
          return z < 0 ? 50 + ND[P.bp.n[i].t].$ / 1e9 : z;
        };
        return f(a) - f(b);
      });
  if (!wireOnly)
    for (const i of q) {
      const b = P.bp.n[i];
      if (!open(b.t) || S.cash < price(b.t) * 1.15 || full(P.gid?.[b.g] || 0)) continue;
      if ((ND[b.t].i || []).includes("comp") && !S.n.some((n) => n.t === "rig" && n.on)) continue;
      const n = A.place(b.t, b.x, b.y, P.gid?.[b.g] || 0);
      if (!n) continue;
      if (b.ft) n.ft = Math.min(b.ft, S.top);
      if (b.who) n.who = b.who;
      n.auto = b.auto;
      P.map[i] = n.id;
      ch = true;
      break;
    }
  for (const [a, k, b, s] of P.bp.c) {
    const x = P.map[a],
      y = P.map[b];
    if (x === undefined || y === undefined || S.c.some((c) => c.a === x && c.b === y && c.k === k)) continue;
    if (A.wire(x, k, y) === true) {
      S.c.at(-1).sh = s;
      ch = true;
    }
  }
  /* skip over nodes that are not there yet, so files keep moving */
  bridge(P);
  if (!q.length) S.plan = null;
  return ch;
}
function bridge(P) {
  const F = P.bp.c.filter((c) => c[1] === "file");
  for (const i in P.map) {
    const z = node(P.map[i]);
    if (!z || z.io || !(ND[z.t].o || []).includes("file") || outs(z, "file").length) continue;
    const s = new Set(),
      q = F.filter((c) => c[0] === +i).map((c) => c[2]);
    while (q.length) {
      const j = q.shift();
      if (s.has(j)) continue;
      s.add(j);
      if (j in P.map && !P.bp.n[j].io) {
        S.c.push({ id: S.uid++, a: z.id, b: P.map[j], k: "file", p: 0, tmp: 1 });
        break;
      }
      F.filter((c) => c[0] === j).forEach((c) => q.push(c[2]));
    }
  }
}
function loop(a, b) {
  const q = [a],
    s = new Set();
  while (q.length) {
    const x = q.pop();
    if (x === b) return true;
    if (s.has(x)) continue;
    s.add(x);
    S.c
      .filter((c) => c.a === x.id)
      .forEach((c) => {
        const m = node(c.b);
        if (m) q.push(m);
      });
  }
  return false;
}
function fresh() {
  S = {
    v: 3,
    fix: 1,
    ix: [],
    un: {},
    jobs: [],
    job: null,
    done: 0,
    g: [],
    q: [],
    lib: [],
    wide: 1,
    t: 0,
    cash: 40,
    rp: 0,
    n: [],
    c: [],
    uid: 1,
    res: {},
    shop: { x: {}, p: {}, k: {} },
    mains: 0,
    top: 0,
    exp: 0,
    patch: 0,
    patchT: 0,
    px: 0,
    mx: 0,
    model: 0,
    ker: 0,
    kt: 0,
    boots: 0,
    earn: 0,
    run: 0,
    sold: 0,
    held: 0,
    lost: 0,
    breaks: 0,
    def: 0,
    used: 0,
    ci: 0,
    ri: 0,
    auto: false,
    seen: {},
    at: 0,
    bd: 0,
    smp: 0,
    smpL: 0,
    shr: 0,
    rule: "none",
    beat: {},
    bp: null,
    plan: null,
    offer: null,
    bank: 0,
    bankT: 200,
  };
  mk("line", 0, 0);
}
/* time away: disks decide for how long the machines keep going */
const lay = () => {
  for (const k of ["mk", "ms"]) if (S[k]) while (S[k].length < FT.length) S[k].push(k === "mk" ? 1 : 0);
  if (S.boots && S.tier === undefined) {
    S.tier = 1;
    return true;
  }
  return false;
};
const awayH = () => 0.5 + S.n.filter((n) => n.t === "rig").reduce((a, n) => a + rigSum(n, "disk"), 0);

/* games from before branching */
function upgrade() {
  if (S.bd !== undefined) return false;
  Object.assign(S, {
    bd: 0,
    smp: 0,
    smpL: 0,
    shr: 0,
    rule: "none",
    beat: {},
    bp: null,
    plan: null,
    offer: null,
    bank: 0,
    bankT: 200,
  });
  S.n.forEach((n) => {
    if (n.buf) n.buf = {};
    if (n.t === "tgt") {
      n.lvs = { crew: n.lv || 1 };
      n.who = "crew";
      n.time = undefined;
    }
  });
  const sc = S.n.filter((n) => n.t === "scan");
  if (sc.length) {
    const s = mk("shred", sc[0].x, Math.max(...S.n.map((n) => n.y)) + 288);
    sc.forEach((n) => S.c.push({ id: S.uid++, a: n.id, b: s.id, k: "inf", p: 0 }));
  }
  if (has("vid")) {
    const g = S.n.filter((n) => n.t === "grab" && n.ft >= 3);
    if (g.length) {
      const sh = S.n.find((n) => n.t === "shred"),
        d = sh
          ? mk("dec", sh.x + (sh.x > g[0].x ? -288 : 288), sh.y)
          : mk("dec", g[0].x, Math.max(...S.n.map((n) => n.y)) + 288);
      d.lv = Math.max(1, ...S.n.filter((n) => n.t === "scan").map((n) => n.lv - 3));
      for (const x of g)
        for (const c of outs(x, "file")) {
          if (!S.c.some((z) => z.a === d.id && z.b === c.b))
            S.c.push({ id: S.uid++, a: d.id, b: c.b, k: "file", p: 0 });
          c.b = d.id;
        }
      const rg = S.n
        .filter((n) => n.t === "rig")
        .sort(
          (a, b) => rigSum(b, "ram") - outs(b, "comp").length - rigSum(a, "ram") + outs(a, "comp").length,
        )[0];
      if (rg) S.c.push({ id: S.uid++, a: rg.id, b: d.id, k: "comp", p: 0 });
    }
  }
  while (cap() < S.n.length + 2) S.bd++;
  return true;
}

/* levels bought on nodes that no longer have any are paid back */
function refund() {
  if (S.fix) return 0;
  S.fix = 1;
  let c = 0;
  for (const n of S.n)
    if (FIX[n.t]) {
      for (let i = 0; i < (n.lv || 1) - 1; i++) c += FIX[n.t] * Math.pow(1.72, i);
      n.lv = 1;
      delete n.auto;
    }
  S.cash += c;
  return c;
}
