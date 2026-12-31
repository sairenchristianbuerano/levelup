'use strict';
// Drawn exercise figures: original stick-figure art made in code (no images, works offline).
// Each exercise is a few key poses; the figure eases from one to the next and loops.
// Pose: h = hip [x,y]; t = torso angle (0 upright, 90 lying head-right, -90 lying head-left);
// a1/a2 = near/far arm, l1/l2 = near/far leg (far copies near when left out); f = foot angle (90 = flat).
// A limb is [upper, lower] angles (0 points down, 90 forward/right, 180 up) or {p:[x,y], b:±1}:
// reach that point (hands and feet stay planted), bending to side b.
// Space is 120 x 100 with the floor at y=92. Side view faces right; v:'f' is a front view (limb 2 mirrored).
// Props: ['box',x,y,w,h] chair/bench, ['wall',x], ['db'] dumbbells, ['db1'] one dumbbell, ['bar'],
// ['cable',x,y] cable from the near hand, ['plate'] leg-press plate, ['top'] seen from above (lying).
const FIG = (() => {
  const LEN = { torso: 30, neck: 13, head: 6, ua: 15, fa: 14, th: 18, sn: 18, foot: 7 }, G = 92, R = Math.PI / 180;
  const dir = a => [Math.sin(a * R), Math.cos(a * R)];
  const ang = v => Math.atan2(v[0], v[1]) / R;
  const add = (p, v, k) => [p[0] + v[0] * k, p[1] + v[1] * k];
  const lerp = (a, b, u) => a + (b - a) * u;
  const lerpA = (a, b, u) => a + ((((b - a) % 360) + 540) % 360 - 180) * u;  // shortest way round
  const lerpP = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  function ik(o, p, l1, l2, b) {
    const dx = p[0] - o[0], dy = p[1] - o[1];
    const d = Math.min(Math.max(Math.hypot(dx, dy), Math.abs(l1 - l2) + .01), l1 + l2 - .01);
    const m = Math.atan2(dy, dx) + (b || 1) * Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
    const mid = [o[0] + l1 * Math.cos(m), o[1] + l1 * Math.sin(m)], e = Math.atan2(p[1] - mid[1], p[0] - mid[0]);
    return [mid, [mid[0] + l2 * Math.cos(e), mid[1] + l2 * Math.sin(e)]];
  }
  function limb(o, s, l1, l2, mir) {
    if (Array.isArray(s)) { const k = mir ? -1 : 1, m = add(o, dir(k * s[0]), l1); return [m, add(m, dir(k * s[1]), l2)]; }
    return ik(o, s.p, l1, l2, s.b);
  }
  const full = P => ({ ...P, a2: P.a2 || P.a1 || [5, 3], a1: P.a1 || [5, 3], l2: P.l2 || P.l1 || [0, 0], l1: P.l1 || [0, 0] });
  function joints(P, v) {
    const td = [Math.sin(P.t * R), -Math.cos(P.t * R)], pp = [Math.cos(P.t * R), Math.sin(P.t * R)], f = v === 'f';
    const sh = add(P.h, td, LEN.torso), J = { hip: P.h, sh, hd: add(sh, td, LEN.neck) };
    const so = k => f ? add(sh, pp, 7 * k) : sh, ho = k => f ? add(P.h, pp, 4 * k) : P.h;
    [['a1', so(1), LEN.ua, LEN.fa, 0], ['a2', so(-1), LEN.ua, LEN.fa, f], ['l1', ho(1), LEN.th, LEN.sn, 0], ['l2', ho(-1), LEN.th, LEN.sn, f]]
      .forEach(([k, o, a, b, m]) => { J[k] = [o, ...limb(o, P[k], a, b, m)]; });
    return J;
  }
  const angOf = (j, mir) => { const k = mir ? -1 : 1; return [k * ang([j[1][0] - j[0][0], j[1][1] - j[0][1]]), k * ang([j[2][0] - j[1][0], j[2][1] - j[1][1]])]; };
  function mix(A, B, u, v) {
    const P = { h: lerpP(A.h, B.h, u), t: lerpA(A.t, B.t, u), f: lerpA(A.f ?? 90, B.f ?? 90, u) };
    const Ja = joints(A, v), Jb = joints(B, v);
    for (const k of ['a1', 'a2', 'l1', 'l2']) {
      const a = A[k], b = B[k];
      if (!Array.isArray(a) && !Array.isArray(b)) P[k] = { p: lerpP(a.p, b.p, u), b: u < .5 ? a.b : b.b };
      else { const mir = v === 'f' && k.endsWith('2'), x = angOf(Ja[k], mir), y = angOf(Jb[k], mir); P[k] = [lerpA(x[0], y[0], u), lerpA(x[1], y[1], u)]; }
    }
    return P;
  }

  // ---------- poses ----------
  const ST = { h: [60, 56], t: 0, a1: [6, 3], l1: { p: [60, 92], b: -1 } };
  const legs = x => ({ l1: { p: [x, 92], b: -1 } });
  const CR = { h: [54, 78], t: 55, a1: { p: [76, 92], b: 1 }, l1: { p: [62, 92], b: -1 } };               // crouch, hands down
  const PL = { h: [49, 76], t: 64, a1: { p: [76, 92], b: 1 }, l1: { p: [16.6, 92], b: -1 } };              // plank, arms straight
  const PLD = { h: [52, 85.4], t: 79.5, a1: { p: [76, 92], b: 1 }, l1: { p: [16.6, 92], b: -1 } };         // push-up bottom
  const PU = [{ h: [63, 76], t: 64, a1: { p: [90, 92], b: 1 }, l1: { p: [30.6, 92], b: -1 } },
              { h: [66, 85.4], t: 79.5, a1: { p: [90, 92], b: 1 }, l1: { p: [30.6, 92], b: -1 } }];
  const KPU = [{ h: [59.6, 81.4], t: 54, a1: { p: [85, 92], b: 1 }, l1: { p: [28.8, 84.1], b: -1 } },
               { h: [62.4, 87.5], t: 75.5, a1: { p: [85, 92], b: 1 }, l1: { p: [28.8, 84.1], b: -1 } }];
  const KNEEL = { h: [48, 74], t: 68, a1: [0, 0], l1: [0, -90] };                                          // hands and knees
  const BACK = (o = {}) => ({ h: [64, 89], t: -90, l1: { p: [80, 92], b: -1 }, ...o });                     // on the back, knees up
  const SEAT = { l1: [90, 0] };
  const squat = a => [{ h: [62, 56], t: 0, a1: a || [8, 8], ...legs(62) }, { h: [51, 72], t: 38, a1: a || [92, 90], ...legs(62) }];
  const curl = [{ ...ST, a1: [14, 14] }, { ...ST, a1: [14, 165] }];  // upper arm a little forward so it doesn't hide behind the body
  const march = (k, hip) => [{ h: [60, hip], t: 0, a1: [-30, -10], a2: [35, 80], l1: [k, 0], l2: [0, 0] },
                             { h: [60, hip], t: 0, a1: [35, 80], a2: [-30, -10], l1: [0, 0], l2: [k, 0] }];

  const D = {
    // push
    wall_pushup: { pr: [['wall', 92]], k: [{ h: [65.3, 56.2], t: 5, a1: { p: [90, 38], b: 1 }, ...legs(62) }, { h: [71.8, 57.6], t: 16, a1: { p: [90, 38], b: 1 }, ...legs(62) }] },
    incline_pushup: { pr: [['box', 80, 70, 24, 22]], k: [{ h: [66.5, 64.7], t: 40.7, a1: { p: [88, 70], b: 1 }, ...legs(43) }, { h: [73, 72.4], t: 56.8, a1: { p: [88, 70], b: 1 }, ...legs(43) }] },
    knee_pushup: { k: KPU }, wide_knee_pushup: { k: KPU },
    pushup: { k: PU }, diamond_pushup: { k: PU }, wide_pushup: { k: PU },
    decline_pushup: { pr: [['box', 12, 70, 22, 22]], k: [{ h: [60.9, 66.2], t: 83.7, a1: { p: [90, 92], b: 1 }, l1: { p: [26, 70], b: -1 } }, { h: [62.5, 75.5], t: 98.5, a1: { p: [90, 92], b: 1 }, l1: { p: [26, 70], b: -1 } }] },
    pike_pushup: { k: [{ h: [56, 58], t: 110, a1: { p: [94, 92], b: 1 }, ...legs(44) }, { h: [60, 62], t: 125, a1: { p: [94, 92], b: 1 }, ...legs(44) }] },
    db_floor_press: { pr: [['db']], k: [BACK({ a1: [78, 180] }), BACK({ a1: [180, 180] })] },
    db_fly: { pr: [['db']], k: [BACK({ a1: [112, 128] }), BACK({ a1: [178, 180] })] },
    chest_press: { pr: [['box', 38, 76, 24, 16], ['box', 32, 38, 6, 38]], k: [{ h: [44, 74], t: 0, a1: [-55, 90], ...SEAT }, { h: [44, 74], t: 0, a1: [90, 90], ...SEAT }] },
    bench_dip: { pr: [['box', 28, 66, 20, 26]], k: [{ h: [48, 68], t: 0, a1: { p: [46, 66], b: 1 }, ...legs(70) }, { h: [50, 80], t: 0, a1: { p: [46, 66], b: 1 }, ...legs(70) }] },
    // pull and back
    bird_dog: { s: 1.4, k: [KNEEL, { ...KNEEL, a1: [95, 95], a2: [0, 0], l1: [0, -90], l2: [-92, -92] }] },
    snow_angel: { v: 'f', s: 1.6, pr: [['top']], k: [{ h: [60, 62], t: 0, a1: [8, 8], l1: [3, 3] }, { h: [60, 62], t: 0, a1: [172, 172], l1: [3, 3] }] },
    superman: { s: 1.6, k: [{ h: [60, 89], t: 90, a1: [92, 92], l1: [-88, -88], f: -90 }, { h: [60, 89], t: 72, a1: [112, 112], l1: [-108, -108], f: -90 }] },
    backpack_row: { pr: [['db']], k: [{ h: [52, 58], t: 62, a1: [0, 0], ...legs(60) }, { h: [52, 58], t: 62, a1: [-70, 10], ...legs(60) }] },
    db_row: { pr: [['box', 44, 74, 52, 18], ['db1']], k: [{ h: [54, 56], t: 75, a1: [0, 0], a2: { p: [86, 74], b: 1 }, l1: { p: [48, 92], b: -1 }, l2: [2, -92] }, { h: [54, 56], t: 75, a1: [-125, 5], a2: { p: [86, 74], b: 1 }, l1: { p: [48, 92], b: -1 }, l2: [2, -92] }] },
    lat_pulldown: { pr: [['box', 40, 76, 24, 16], ['bar'], ['cable', 56, 4]], k: [{ h: [52, 74], t: -8, a1: [176, 178], ...SEAT }, { h: [52, 74], t: -12, a1: [-25, 165], ...SEAT }] },
    seated_row: { pr: [['box', 26, 80, 24, 12], ['box', 76, 70, 3, 22], ['cable', 106, 84]], k: [{ h: [38, 80], t: 8, a1: [88, 90], l1: { p: [72, 84], b: -1 } }, { h: [38, 80], t: -6, a1: [-35, 92], l1: { p: [72, 84], b: -1 } }] },
    // shoulders and arms
    db_press: { pr: [['box', 38, 76, 26, 16], ['db']], k: [{ h: [52, 74], t: 0, a1: [55, 178], ...SEAT }, { h: [52, 74], t: 0, a1: [178, 178], ...SEAT }] },
    shoulder_press: { pr: [['box', 38, 76, 26, 16], ['box', 32, 38, 6, 38]], k: [{ h: [44, 74], t: 0, a1: [55, 178], ...SEAT }, { h: [44, 74], t: 0, a1: [178, 178], ...SEAT }] },
    db_lateral: { v: 'f', pr: [['db']], k: [{ h: [60, 56], t: 0, a1: [10, 10], l1: [3, 3] }, { h: [60, 56], t: 0, a1: [88, 92], l1: [3, 3] }] },
    db_overhead_ext: { pr: [['db1']], k: [{ ...ST, t: -6, a1: [160, 165] }, { ...ST, t: -6, a1: [160, 20] }] },
    cable_pushdown: { pr: [['cable', 78, 4]], k: [{ ...ST, t: 8, a1: [8, 95] }, { ...ST, t: 8, a1: [8, 8] }] },
    backpack_curl: { pr: [['db']], k: curl }, db_curl: { pr: [['db']], k: curl },
    // legs and glutes
    sit_to_stand: { pr: [['box', 30, 70, 22, 22]], k: [{ h: [46, 68], t: 12, a1: [88, 88], ...legs(68) }, { h: [64, 57], t: 2, a1: [88, 88], ...legs(68) }] },
    squat: { k: squat() },
    goblet_squat: { pr: [['db1']], k: squat([25, 165]) },
    split_squat: { k: [{ h: [58, 61], t: 0, a1: [-25, 115], l1: { p: [76, 92], b: -1 }, l2: { p: [40, 92], b: -1 } }, { h: [57, 74], t: 0, a1: [-25, 115], l1: { p: [76, 92], b: -1 }, l2: { p: [40, 92], b: -1 } }] },
    bulgarian: { pr: [['box', 18, 72, 20, 20]], k: [{ h: [58, 60], t: 4, a1: [-25, 115], l1: { p: [76, 92], b: -1 }, l2: { p: [34, 72], b: -1 } }, { h: [56, 74], t: 12, a1: [-25, 115], l1: { p: [76, 92], b: -1 }, l2: { p: [34, 72], b: -1 } }] },
    wall_sit: { pr: [['wall', 29]], k: [{ h: [36, 72], t: 0, a1: [0, 0], l1: { p: [56, 92], b: -1 } }] },
    leg_press: { pr: [['box', 24, 72, 30, 20], ['plate']], k: [{ h: [40, 74], t: -55, a1: [40, 60], l1: { p: [62, 58], b: -1 } }, { h: [40, 74], t: -55, a1: [40, 60], l1: { p: [72, 48], b: -1 } }] },
    db_rdl: { pr: [['db']], k: [{ h: [61, 56], t: 0, a1: [0, 0], ...legs(62) }, { h: [50, 58], t: 72, a1: [0, 0], ...legs(62) }] },
    glute_bridge: { k: [BACK({ a1: { p: [58, 91], b: -1 } }), BACK({ h: [66, 74], t: -117, a1: { p: [58, 91], b: -1 } })] },
    sl_bridge: { k: [BACK({ a1: { p: [58, 91], b: -1 }, l2: [140, 140] }), BACK({ h: [66, 74], t: -117, a1: { p: [58, 91], b: -1 }, l2: [118, 118] })] },
    couch_thrust: { pr: [['box', 12, 70, 26, 22]], k: [{ h: [57, 86], t: -50, a1: [60, 150], ...legs(80) }, { h: [64, 70], t: -90, a1: [60, 150], ...legs(80) }] },
    calf_raise: { k: [{ h: [60, 56], t: 0, a1: [4, 4], l1: [0, 0] }, { h: [60, 48], t: 0, a1: [4, 4], l1: [0, 0], f: 12 }] },
    sl_calf_raise: { k: [{ h: [60, 56], t: 0, a1: [4, 4], l1: [0, 0], l2: [0, -60] }, { h: [60, 48], t: 0, a1: [4, 4], l1: [0, 0], l2: [0, -60], f: 12 }] },
    donkey_kick: { k: [KNEEL, { ...KNEEL, l1: [-88, 178], l2: [0, -90] }] },
    // core
    dead_bug: { s: 1.4, k: [{ h: [64, 89], t: -90, a1: [180, 180], l1: [180, 90] }, { h: [64, 89], t: -90, a1: [262, 262], a2: [180, 180], l1: [180, 90], l2: [92, 92] }] },
    plank: { k: [{ h: [56, 84], t: 77, a1: [0, 90], l1: { p: [21, 92], b: -1 } }] },
    side_plank: { k: [{ h: [56, 86], t: 72, a1: [0, 90], a2: [180, 180], l1: { p: [21, 92], b: -1 } }] },
    hollow: { k: [{ h: [62, 88], t: -76, a1: [-118, -118], l1: [100, 100] }] },
    crunch: { k: [BACK({ a1: [-130, -40] }), BACK({ t: -62, a1: [-150, -55] })] },
    bicycle: { s: .7, k: [{ h: [64, 89], t: -65, a1: [-150, -55], l1: [175, 85], l2: [96, 96] }, { h: [64, 89], t: -65, a1: [-150, -55], l1: [96, 96], l2: [175, 85] }] },
    russian_twist: { v: 'f', s: .7, k: [{ h: [60, 80], t: 12, a1: [60, 60], a2: [-60, -60], l1: [150, 20] }, { h: [60, 80], t: -12, a1: [-60, -60], a2: [60, 60], l1: [150, 20] }] },
    leg_raise: { s: 1.4, k: [{ h: [60, 89], t: -90, a1: [88, 88], l1: [93, 93] }, { h: [60, 89], t: -90, a1: [88, 88], l1: [178, 178] }] },
    v_up: { s: 1.3, k: [{ h: [60, 89], t: -90, a1: [-92, -92], l1: [92, 92] }, { h: [60, 89], t: -40, a1: [130, 130], l1: [140, 140] }] },
    // cardio
    march: { s: .5, k: march(80, 56) },
    high_knees: { s: .32, k: march(95, 54) },
    step_jack: { v: 'f', s: .6, k: [{ h: [60, 56], t: 0, a1: [12, 12], l1: [3, 3] }, { h: [60, 56], t: 0, a1: [160, 168], l1: [22, 22], l2: [3, 3] }] },
    jumping_jack: { v: 'f', s: .45, k: [{ h: [60, 56], t: 0, a1: [12, 12], l1: [4, 4] }, { h: [60, 51], t: 0, a1: [165, 172], l1: [20, 20] }] },
    squat_thrust: { s: .5, k: [{ ...ST, ...legs(61) }, CR, PL, CR] },
    burpee: { s: .45, k: [{ ...ST, ...legs(61) }, CR, PL, PLD, PL, CR, { h: [60, 47], t: 0, a1: [172, 172], l1: { p: [61, 83], b: -1 } }] },
    mountain_climber: { s: .4, k: [{ ...PU[0], l1: [48, -75], l2: [-64, -64] }, { ...PU[0], l1: [-64, -64], l2: [48, -75] }] },
    incline_walk: { s: .55, pr: [['box', 22, 90, 80, 3]], k: [{ h: [60, 55], t: 4, a1: [-25, -10], a2: [30, 60], l1: [22, 5], l2: [-18, -28] }, { h: [60, 55], t: 4, a1: [30, 60], a2: [-25, -10], l1: [-18, -28], l2: [22, 5] }] },
    // warm-up and cool-down
    arm_circles: { s: .4, k: [0, 90, 180, 270].map(a => ({ ...ST, a1: [a, a] })) },
    hip_circles: { v: 'f', s: .5, k: [[56, 56, 8], [60, 54, 0], [64, 56, -8], [60, 58, 0]].map(([x, y, t]) => ({ h: [x, y], t, a1: [35, -50], l1: { p: [66, 92], b: 1 }, l2: { p: [54, 92], b: -1 } })) },
    quad_stretch: { k: [{ h: [60, 56], t: 0, a1: { p: [50, 58], b: 1 }, a2: [100, 95], l1: [-18, -158], l2: [0, 0] }] },
    hamstring_stretch: { k: [{ h: [36, 88], t: 54, a1: { p: [74, 86], b: -1 }, l1: [90, 90], f: 180 }] },
    chest_stretch: { k: [{ ...ST, a1: [-50, -60] }] },
    child_pose: { k: [{ h: [46, 80], t: 100, a1: [92, 92], l1: [48, -90], f: -90 }] },
    cobra: { k: [{ h: [50, 89], t: 52, a1: { p: [74, 92], b: 1 }, l1: [-90, -90], f: -90 }] },
    // added 31 Dec: more bodyweight moves
    reverse_lunge: { k: [{ h: [60, 56], t: 0, a1: [-25, 115], l1: { p: [62, 92], b: -1 }, l2: { p: [58, 92], b: -1 } }, { h: [56, 74], t: 0, a1: [-25, 115], l1: { p: [74, 92], b: -1 }, l2: { p: [36, 92], b: -1 } }] },
    sumo_squat: { v: 'f', k: [{ h: [60, 56], t: 0, a1: [25, 150], l1: { p: [74, 92], b: -1 }, l2: { p: [46, 92], b: 1 } }, { h: [60, 70], t: 0, a1: [25, 150], l1: { p: [74, 92], b: -1 }, l2: { p: [46, 92], b: 1 } }] },
    step_up: { pr: [['box', 60, 74, 34, 18]], k: [{ h: [46, 57], t: 4, a1: [8, 8], a2: [-8, -8], l1: { p: [68, 74], b: -1 }, l2: { p: [44, 92], b: -1 } }, { h: [70, 39], t: 0, a1: [8, 8], a2: [-8, -8], l1: { p: [72, 74], b: -1 }, l2: { p: [66, 74], b: -1 } }] },
    jump_squat: { s: .55, k: [{ h: [51, 72], t: 38, a1: [-35, -20], ...legs(62) }, { h: [62, 54], t: 0, a1: [140, 150], l1: { p: [62, 89], b: -1 } }] },
    towel_row: { pr: [['wall', 94], ['cable', 94, 50]], k: [{ h: [58, 64], t: -20, a1: { p: [76, 52], b: 1 }, l1: { p: [82, 92], b: -1 } }, { h: [64, 62], t: -6, a1: { p: [76, 48], b: -1 }, l1: { p: [82, 92], b: -1 } }] },
    inverted_row: { pr: [['box', 70, 50, 44, 4], ['box', 108, 54, 4, 38]], k: [{ h: [48, 84], t: 80, a1: { p: [86, 52], b: -1 }, l1: { p: [16, 92], b: -1 } }, { h: [50, 74], t: 70, a1: { p: [86, 52], b: -1 }, l1: { p: [16, 92], b: -1 } }] },
    backpack_ext: { pr: [['db1']], k: [{ ...ST, t: -6, a1: [160, 165] }, { ...ST, t: -6, a1: [160, 20] }] },
    backpack_hammer: { pr: [['db']], k: curl },
    backpack_press: { pr: [['db']], k: [{ ...ST, a1: [55, 178] }, { ...ST, a1: [178, 178] }] },
    wall_angel: { v: 'f', k: [{ h: [60, 56], t: 0, a1: [90, 178], l1: [3, 3] }, { h: [60, 56], t: 0, a1: [158, 176], l1: [3, 3] }] },
    plank_tap: { s: .8, k: [PU[0], { ...PU[0], a1: [60, -120], a2: PU[0].a1 }] },
    heel_taps: { s: .6, k: [BACK({ t: -72, a1: [100, 100], a2: [82, 82] }), BACK({ t: -72, a1: [82, 82], a2: [100, 100] })] },
    flutter_kicks: { s: .35, k: [{ h: [60, 89], t: -90, a1: [88, 88], l1: [120, 120], l2: [102, 102] }, { h: [60, 89], t: -90, a1: [88, 88], l1: [102, 102], l2: [120, 120] }] },
    good_morning: { k: [{ h: [61, 56], t: 0, a1: [150, -40], ...legs(62) }, { h: [51, 58], t: 70, a1: [215, 30], ...legs(62) }] },
    butt_kicks: { s: .32, k: [{ h: [60, 56], t: 0, a1: [-30, -10], a2: [35, 80], l1: [-8, -160], l2: [0, 0] }, { h: [60, 56], t: 0, a1: [35, 80], a2: [-30, -10], l1: [0, 0], l2: [-8, -160] }] },
    jump_rope: { v: 'f', s: .3, k: [{ h: [60, 56], t: 0, a1: [22, 70], l1: [3, 3] }, { h: [60, 51], t: 0, a1: [28, 80], l1: [3, 3] }] },
    skater: { v: 'f', s: .55, k: [{ h: [48, 62], t: -8, a1: [40, 70], a2: [-30, -30], l1: { p: [44, 92], b: 1 }, l2: [40, -40] }, { h: [72, 62], t: 8, a1: [-30, -30], a2: [40, 70], l1: [40, -40], l2: { p: [76, 92], b: -1 } }] },
    inchworm: { s: .8, k: [{ h: [28, 56], t: 0, a1: [4, 4], ...legs(30) }, { h: [30, 58], t: 128, a1: { p: [54, 92], b: 1 }, ...legs(30) }, { h: [44, 66], t: 100, a1: { p: [72, 92], b: 1 }, ...legs(30) }, { h: [62, 76], t: 64, a1: { p: [89, 92], b: 1 }, l1: { p: [29.6, 92], b: -1 } }, { h: [30, 58], t: 128, a1: { p: [54, 92], b: 1 }, ...legs(30) }] },
    bear_crawl: { s: .5, k: [{ h: [48, 70], t: 74, a1: [12, 0], a2: [-8, 0], l1: [50, -40], l2: [28, -62] }, { h: [52, 70], t: 74, a1: [-8, 0], a2: [12, 0], l1: [28, -62], l2: [50, -40] }] },
    leg_swings: { s: .6, pr: [['wall', 96]], k: [{ ...ST, a1: { p: [94, 56], b: 1 }, l1: [50, 50], l2: [0, 0] }, { ...ST, a1: { p: [94, 56], b: 1 }, l1: [-30, -30], l2: [0, 0] }] },
    torso_twist: { v: 'f', s: .6, k: [{ h: [60, 56], t: 0, a1: [90, 90], a2: [45, 20], l1: [8, 8] }, { h: [60, 56], t: 0, a1: [45, 20], a2: [90, 90], l1: [8, 8] }] },
    cat_cow: { s: 1.4, k: [{ ...KNEEL, t: 62 }, { ...KNEEL, h: [48, 70], t: 76 }] },
    hip_flexor_stretch: { k: [{ h: [56, 77], t: -6, a1: [-25, 115], l1: { p: [74, 92], b: -1 }, l2: [-35, -90], f: -90 }] },
    downward_dog: { k: [{ h: [56, 58], t: 118, a1: { p: [100, 92], b: 1 }, ...legs(44) }] },
    figure_four: { k: [BACK({ l1: { p: [76, 70], b: -1 }, l2: [128, 30] })] },
    triceps_stretch: { k: [{ ...ST, a1: [172, -15], a2: [150, 125] }] },
    calf_stretch: { pr: [['wall', 92]], k: [{ h: [58, 58], t: 14, a1: { p: [90, 40], b: 1 }, l1: { p: [72, 92], b: -1 }, l2: { p: [38, 92], b: -1 } }] },
  };
  for (const d of Object.values(D)) d.k = d.k.map(full);

  // ---------- drawing ----------
  const n1 = x => x.toFixed(1);
  const ln = (a, b, w, c) => `<line x1="${n1(a[0])}" y1="${n1(a[1])}" x2="${n1(b[0])}" y2="${n1(b[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const dot = (p, r, c) => `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="${r}" fill="${c}"/>`;
  function draw(d, P, ghost) {
    const v = d.v, J = joints(P, v), MAIN = 'var(--accent,#5ee0ff)', FAR = v === 'f' ? MAIN : 'var(--fig-far,#4d6b78)', PROP = 'var(--fig-prop,#22313c)';
    const limbS = (j, c, w) => ln(j[0], j[1], w, c) + ln(j[1], j[2], w, c);
    const foot = (j, c, mir) => ln(j[2], add(j[2], dir((mir ? -1 : 1) * (P.f ?? 90)), LEN.foot), 4, c);
    const pr = d.pr || [], top = pr.some(p => p[0] === 'top');
    let back = top ? '' : ln([4, G + 3], [116, G + 3], 2, PROP), front = '';
    for (const p of pr) {
      if (p[0] === 'box') back += `<rect x="${p[1]}" y="${p[2]}" width="${p[3]}" height="${p[4]}" rx="2" fill="${PROP}"/>`;
      if (p[0] === 'wall') back += ln([p[1], 6], [p[1], G + 3], 3, PROP);
      if (p[0] === 'cable') back += ln(J.a1[2], [p[1], p[2]], 1.2, 'var(--dim,#8aa3ad)');
      if (p[0] === 'bar') back += ln(add(J.a1[2], [-1, 0], 14), add(J.a1[2], [1, 0], 14), 3, 'var(--dim,#8aa3ad)');
      if (p[0] === 'plate') { const f = J.l1[2], h = J.hip, L = Math.hypot(f[0] - h[0], f[1] - h[1]), q = [(f[1] - h[1]) / L, -(f[0] - h[0]) / L]; front += ln(add(f, q, -12), add(f, q, 12), 4, 'var(--dim,#8aa3ad)'); }
      if (p[0] === 'db' || p[0] === 'db1') front += dot(J.a1[2], 4, 'var(--text,#e8f4f8)') + (p[0] === 'db' ? dot(J.a2[2], 4, 'var(--dim,#8aa3ad)') : '');
    }
    const far = limbS(J.a2, FAR, 5) + limbS(J.l2, FAR, 6) + foot(J.l2, FAR, v === 'f');
    const body = ln(J.hip, J.sh, 7, MAIN) + dot(J.hd, LEN.head, MAIN);
    const near = limbS(J.l1, MAIN, 6) + foot(J.l1, MAIN, false) + limbS(J.a1, MAIN, 5);
    const g = back + (ghost ? `<g opacity=".16">${draw({ ...d, pr: [] }, ghost).replace(/<line x1="4"[^>]*>/, '')}</g>` : '') + far + body + near + front;
    return top ? `<g transform="rotate(-90 60 52)">${g}</g>` : g;
  }
  function poseAt(d, time) {
    const k = d.k; if (k.length === 1) return k[0];
    const s = d.s || 1.2, x = (time / s) % k.length, i = Math.floor(x), u = (1 - Math.cos(Math.PI * (x - i))) / 2;
    return mix(k[i], k[(i + 1) % k.length], u, d.v);
  }
  // Two-pose moves show the far end of the move as a faint ghost, so you can see where it's heading.
  const ghostOf = d => d.k.length === 2 ? d.k[1] : null;
  const html = (id, cls = 'fig') => D[id] ? `<svg class="${cls}" data-fig="${id}" viewBox="0 0 120 100" role="img" aria-label="How to do it">${draw(D[id], poseAt(D[id], 0), ghostOf(D[id]))}</svg>` : '';
  // The animation clock runs at the chosen speed (0.5x = half speed); changing speed never makes the figure jump.
  let running = false, last = 0, clock = 0, speed = 1;
  function loop(ts) {
    if (ts - last > 4) {  // every screen refresh (60 Hz on iPhone 11, 120 on ProMotion screens)
      clock += Math.min(ts - last, 100) / 1000 * speed; last = ts;
      document.querySelectorAll('svg[data-fig]').forEach(el => { const d = D[el.dataset.fig]; if (d && d.k.length > 1) el.innerHTML = draw(d, poseAt(d, clock), ghostOf(d)); });
    }
    requestAnimationFrame(loop);
  }
  const start = () => { if (!running) { running = true; requestAnimationFrame(loop); } };
  return { html, start, setSpeed: x => { speed = x; }, has: id => !!D[id], ids: () => Object.keys(D), _frame: (id, time) => draw(D[id], poseAt(D[id], time), ghostOf(D[id])) };
})();
