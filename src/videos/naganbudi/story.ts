// Nagan & Budi — FULL 60 s bridge (0-60 s of the WA Tanpa Simpan Nomor voiceover).
// Same camera grammar as the 15 s test: smootherstep glides 18-40 f, hard cuts on big reframes,
// every hold creeps (push-in), reactions land 0-3 f before their word. Night room, one light: "night".
// Shot map follows SCRIPT-V3-60s.md (13 blocks). Shots 1-4 are the proven 15 s test, shot 4's
// entrance is now 60 f (was 30 f); shots 5-13 are new: two-shots, phone-desk inserts for the
// tutorial steps (browser -> type wa.me/6281234567890 -> tap Lanjutkan ke Chat -> chat opens),
// Budi shock, CTA, closing.
export const FPS = 30;
export const TOTAL = 1800;
export const D0 = 0; // floor y = 0
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- blocking ----------------
// Budi stands at the origin the whole video. Nagan walks in from screen-left at f 394 (13.13 s, her line
// "Eh, ngapain sih repot-repot disimpen?" starts 13.15 s) and stops at x -0.95. Entrance is 60 f
// (f 394-454: profile march, then front + wave 454-486) — longer than the 15 s test's 30 f.
export const BUDI_AT: V3 = [0, 0, 0];
export const NAGAN_HOME: V3 = [-0.95, 0, 0.25];
export const NAGAN_ENTER_START = 394;
export const NAGAN_ENTER_END = 454; // front-facing from here
export const naganX = (f: number) => {
  if (f < NAGAN_ENTER_START) return -2.6; // off-frame left
  return -2.6 + (-0.95 + 2.6) * easeOut((f - NAGAN_ENTER_START) / (NAGAN_ENTER_END - NAGAN_ENTER_START));
};
export const naganAt = (f: number): V3 => [naganX(f), 0, 0.25];

// Phone on the low table (world.ts): screen texture swaps by frame (browser -> typing -> chat).
export const PHONE_AT: V3 = [1.75, 0.64, 1.35];
export const PHONE_TYPING_START = 851; // 28.36 s: "6281234567890" starts being spoken
export const PHONE_TYPING_END = 1000; // 33.34 s: number fully spoken
export const PHONE_TAP = 1092; // ~36.4 s: "ketuk tombol"
export const PHONE_CHAT_OPEN = 1150; // 38.33 s: chat opens (notif SFX here)

// ---------------- shots ----------------
export type Light = "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 168, light: "night", tau: (t) => t },    // Budi hook MCU: "kontak hape gue penuh..."
  { id: 2, a: 168, b: 300, light: "night", tau: (t) => t },  // Budi MS ribet: "Harus simpan nomor dulu... Ribet banget."
  { id: 3, a: 300, b: 394, light: "night", tau: (t) => t },  // Budi tanya: "Lah, emang bisa chat tanpa simpan nomor?"
  { id: 4, a: 394, b: 486, light: "night", tau: (t) => t },  // Nagan masuk (jalan 60 f, hadap depan + wave), two-shot
  { id: 5, a: 486, b: 618, light: "night", tau: (t) => t },  // two-shot: "Bisa dong, nih, gue kasih tahu caranya. Gampang banget."
  { id: 6, a: 618, b: 715, light: "night", tau: (t) => t },  // PHONE INSERT: Langkah 1 "buka browser di hape kamu"
  { id: 7, a: 715, b: 1054, light: "night", tau: (t) => t }, // PHONE INSERT: Langkah 2 ketik wa.me/6281234567890 (typing 851-1000)
  { id: 8, a: 1054, b: 1165, light: "night", tau: (t) => t },// PHONE INSERT: Langkah 3 ketuk "Lanjutkan ke Chat" (tap 1092, chat kebuka 1150)
  { id: 9, a: 1165, b: 1329, light: "night", tau: (t) => t },// two-shot: "Udah, sekarang kamu bisa langsung masuk ke chat..."
  { id: 10, a: 1329, b: 1422, light: "night", tau: (t) => t },// Budi CU shock: "Lah, serius, langsung kebuka gini?"
  { id: 11, a: 1422, b: 1561, light: "night", tau: (t) => t },// two-shot: "Iya dong, ini namanya fitur resmi WhatsApp, klik to chat."
  { id: 12, a: 1561, b: 1696, light: "night", tau: (t) => t },// two-shot CTA: "Makanya, save video ini buat nanti..." (notif 1564)
  { id: 13, a: 1696, b: TOTAL, light: "night", tau: (t) => t },// Budi CU: "Wah, baru tahu gue." hold to end
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -1; // no flash in this video

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });

// shot 1: Budi MCU, head + shoulders, slight push-in; punch on "penuh" (~f 60)
const S1a = (f: number) => dolly([0.35, 1.62, -2.3], [0, 1.5, 0], pushK(f, 0, 0.002, 0.005, 30), { fov: 38, roll: -0.02 });
// shot 2: MS, Budi full upper body. Look y 1.05 so his feet (y 0) stay in frame.
const S2a = (f: number) => dolly([0.55, 1.45, -3.3], [0, 1.05, 0], pushK(f, 168, 0.002), { fov: 40 });
// shot 3: closer on the question, roll 3 deg; look y 1.15 keeps the feet in frame
const S3a = (f: number) => dolly([0.25, 1.58, -3.1], [0, 1.15, 0], pushK(f, 300, 0.0025, 0.005, 28), { fov: 38, roll: 0.03 });
// shot 4: two-shot — Nagan right, Budi left (the camera looks +z, so -x is screen-right); the lens
// already favours -x so she is fully in frame while she walks in, then holds
const S4a = (f: number) => dolly([-0.15, 1.55, -4.8], [-0.45, 1.15, 0.1], pushK(f, 394, 0.0015), { fov: 44 });
const S4b = (f: number) => dolly([-0.35, 1.55, -4.6], [-0.5, 1.15, 0.1], pushK(f, 430, 0.002), { fov: 43 });
// shot 5: two-shot favouring Nagan (she leads the tutorial)
const S5a = (f: number) => dolly([-0.5, 1.5, -4.7], [-0.55, 1.15, 0.1], pushK(f, 486, 0.0015), { fov: 43 });
// shots 6-8: phone-desk insert — camera above-front of the glowing phone on the low table.
// Phone at (1.75, 0.64, 1.35); camera looks down ~42 deg so the screen reads upright.
const S6a = (f: number) => dolly([1.75, 1.25, 0.65], [1.75, 0.62, 1.35], pushK(f, 618, 0.002), { fov: 38 });
const S7a = (f: number) => dolly([1.75, 1.2, 0.7], [1.75, 0.62, 1.35], pushK(f, 715, 0.0012), { fov: 38 });
const S8a = (f: number) => dolly([1.75, 1.15, 0.75], [1.75, 0.62, 1.35], pushK(f, 1054, 0.0015), { fov: 38 });
// shot 9: back to two-shot, Nagan confirms the chat is open
const S9a = (f: number) => dolly([-0.35, 1.55, -4.7], [-0.45, 1.15, 0.1], pushK(f, 1165, 0.0015), { fov: 43 });
// shot 10: Budi CU shock — "Lah, serius, langsung kebuka gini?"
const S10a = (f: number) => dolly([0.3, 1.6, -2.5], [0, 1.5, 0], pushK(f, 1329, 0.002, 0.005, 28), { fov: 38, roll: -0.02 });
// shot 11: two-shot, Nagan names the feature
const S11a = (f: number) => dolly([-0.45, 1.5, -4.7], [-0.5, 1.15, 0.1], pushK(f, 1422, 0.0015), { fov: 43 });
// shot 12: two-shot CTA — "save video ini"
const S12a = (f: number) => dolly([-0.3, 1.52, -4.6], [-0.45, 1.15, 0.1], pushK(f, 1561, 0.0015), { fov: 43 });
// shot 13: Budi CU closing — "Wah, baru tahu gue." gentle hold to the end
const S13a = (f: number) => dolly([0.35, 1.58, -2.6], [0, 1.5, 0], pushK(f, 1696, 0.0015), { fov: 38 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }],
  2: [{ f: 168, s: S2a }],
  3: [{ f: 300, s: S3a }],
  4: [
    { f: 394, s: S4a },
    { f: 430, dur: 24, s: S4b },
  ],
  5: [{ f: 486, s: S5a }],
  6: [{ f: 618, s: S6a }],
  7: [{ f: 715, s: S7a }],
  8: [{ f: 1054, s: S8a }],
  9: [{ f: 1165, s: S9a }],
  10: [{ f: 1329, s: S10a }],
  11: [{ f: 1422, s: S11a }],
  12: [{ f: 1561, s: S12a }],
  13: [{ f: 1696, s: S13a }],
};

export const camAt = (id: number, f: number): Cam => run(CAMS[id], f);
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};

// ---------------- lens: depth of field ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const budiEyes = (): V3 => [0, 1.52, 0];
const twoShot = (): V3 => [-0.35, 1.3, 0.1];
const naganLead = (): V3 => [-0.6, 1.3, 0.15];
const phoneFocus = (): V3 => [1.75, 0.64, 1.35];
export const DOF: Dof[] = [
  { f: 0, cInf: 12, focus: budiEyes },    // hook MCU: Budi sharp, room soft
  { f: 168, cInf: 8, focus: budiEyes },   // MS ribet
  { f: 300, cInf: 10, focus: budiEyes },  // question CU
  { f: 394, cInf: 6, focus: twoShot },    // two-shot: both readable
  { f: 486, cInf: 6, focus: naganLead },  // two-shot, Nagan leads
  { f: 618, cInf: 4, focus: phoneFocus }, // phone insert: screen sharp, table soft
  { f: 715, cInf: 4, focus: phoneFocus }, // typing close-up
  { f: 1054, cInf: 4, focus: phoneFocus },// tap close-up
  { f: 1165, cInf: 6, focus: twoShot },   // two-shot: chat confirmed
  { f: 1329, cInf: 10, focus: budiEyes }, // Budi shock CU
  { f: 1422, cInf: 6, focus: twoShot },   // two-shot: feature named
  { f: 1561, cInf: 6, focus: twoShot },   // two-shot CTA
  { f: 1696, cInf: 10, focus: budiEyes }, // Budi closing CU
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};

// no foreground props in the 15 s test; the tap ring for shot 8 is placed in cast.ts (stage fx)
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
