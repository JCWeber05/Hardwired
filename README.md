# Hardwired

An incremental automation game. Wire nodes together to grab, treat and sell files, build Rigs out of real parts, keep intruders off your cables, and reboot into places with their own physics.

Plain HTML, CSS and JavaScript. No build step and nothing to install.

## Run it

Open `index.html` in a browser. It works from a folder, and it plays by touch or mouse.

To host it on GitHub Pages: **Settings > Pages > Deploy from a branch**, then pick `main` and `/ (root)`.

## Files

| File | What it does |
| --- | --- |
| `engine.js` | All the rules and numbers. Never touches the page. |
| `ui.js` | Drawing, menus, touch controls, saving. |
| `style.css` | Looks. |
| `index.html` | The page itself. |

## Try things from the console

Press F12 and open the console. The whole game state is one object called `S`.

```js
S.cash = 1e12;                          // money
S.rp = 1e9;                             // research points
for (const r in RS) S.res[r] = 1;       // research everything (then S.top = 8 for every file type)
S.nx = { k: "siege", door: S.n[0].id }; S.atkN ??= 10; S.atkT = 0;   // start a break-in
S.won = 1;                              // unlock moving on
```

## Where to change things

Everything below is in `engine.js` unless it says otherwise.

| Look for | Controls |
| --- | --- |
| `FT` | File types: name, size, worth |
| `DO` | What each treatment does to a file's worth and size |
| `ND` | Every node: inputs, outputs, price, speed, level cost |
| `HW`, `CASE` | Rig parts and cases |
| `RS`, `RB` | Research costs and what they need |
| `SHOP` | Exploits, patches and kernel perks |
| `BUG`, `thPow` | Intruder types and how strong they are |
| `UN` | Abilities unlocked by jobs |
| `CRAFT`, `goalNew`, `goalText` | Goals for each run |
| `RULE` | Places. The ones with `env: 1` are offered when you reboot |
| `tick` | One step of the simulation |
| `PAL` (in `ui.js`) | Board colors for each place |

A new place needs an entry in `RULE` with `env: 1`, a palette in `PAL`, and code wherever its physics apply. Search for `S.rule === "heat"` to see how the Hot vault does it.

## Saves

Progress is kept in the browser under `hardwired-v3`. Each address has its own save. To wipe it, tap **Erase everything** on the help screen or run `localStorage.removeItem("hardwired-v3")` with the game closed.
