"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type * as Three from "three";
import type { Model, ModelPart } from "./models";

type Packed = { v: string; i: string; n: number } | null;
type Row = { k: string; whole: Packed; half: Packed; cap: Packed };
type Live = { set: (s: Partial<View>) => void; stop: () => void };
type View = { at: number; cut: boolean; ghost: boolean; spin: boolean; tags: boolean; pick: string | null; solo: boolean; layer: string[] | null };

const COLORS: Record<string, number> = {
  olive: 0x6b7450, hot: 0xff3a06, amber: 0xe0a100, steel: 0xaab0b0, slate: 0x66706f, dark: 0x33342f, rubber: 0x3b3a35, brass: 0xb08d3c,
};
const ease = (t: number) => t * t * (3 - 2 * t);

/** The 3D assembly: take it apart with the slider, cut it in half, tap a part. A map (model.layers) lights up one system at a time instead. three.js loads only here. */
export function ModelStage({ model, poster, plates }: { model: Model; poster: string; plates: { id: string; href: string; label: string }[] }) {
  const last = model.steps.length - 1;
  const box = useRef<HTMLDivElement>(null), labels = useRef<HTMLDivElement>(null), live = useRef<Live | null>(null);
  const [at, setAt] = useState(last), [goal, setGoal] = useState(last);
  const [cut, setCut] = useState(false), [ghost, setGhost] = useState(false), [spin, setSpin] = useState(false), [tags, setTags] = useState(true);
  const [pick, setPick] = useState<string | null>(null), [solo, setSolo] = useState(false), [layer, setLayer] = useState<string | null>(null);
  const layers = model.layers, lit = layers?.find((l) => l.label === layer);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading"), [got, setGot] = useState(0);
  const part = model.parts.find((p) => p.n === pick);

  useEffect(() => {
    let gone = false;
    (async () => {
      try {
        const [T, { OrbitControls }, res] = await Promise.all([import("three"), import("three/examples/jsm/controls/OrbitControls.js"), fetch(`/models/${model.slug}.json`)]);
        if (!res.ok || !res.body) throw new Error(`mesh ${res.status}`);
        const reader = res.body.getReader(), bits: BlobPart[] = [];
        let n = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          bits.push(value as BlobPart); n += value.length;
          if (!gone) setGot(n);
        }
        const mesh = JSON.parse(await new Blob(bits).text()) as { scale: number; parts: Row[] };
        if (gone || !box.current || !labels.current) return;
        live.current = start(T, OrbitControls, box.current, labels.current, model, mesh, (k) => { setPick(k); setSolo(false); });
        setState("ready");
      } catch (e) {
        console.error(e);
        if (!gone) setState("failed");
      }
    })();
    return () => { gone = true; live.current?.stop(); live.current = null; };
  }, [model]);

  useEffect(() => { live.current?.set({ at, cut, ghost, spin, tags, pick, solo, layer: lit?.items ?? null }); }, [at, cut, ghost, spin, tags, pick, solo, lit, state]);

  // the play button walks the slider to the other end
  useEffect(() => {
    if (at === goal) return;
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) { setAt(goal); return; }
    let f = 0, was = performance.now(), v = at;
    const go = (t: number) => {
      const d = Math.min(.05, (t - was) / 1000) * 1.4; was = t;
      v = Math.abs(goal - v) <= d ? goal : v + Math.sign(goal - v) * d;
      setAt(v);
      if (v !== goal) f = requestAnimationFrame(go);
    };
    f = requestAnimationFrame(go);
    return () => cancelAnimationFrame(f);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goal]);

  const slide = (v: number) => { setGoal(v); setAt(v); if (v > 0) setSpin(false); };
  const choose = useCallback((p: ModelPart) => {
    setPick(p.n); setSolo(p.modeled);
    box.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
  }, []);
  const toggle = (on: boolean, set: (b: boolean) => void, label: string, more?: (b: boolean) => void) =>
    <button type="button" aria-pressed={on} onClick={() => { set(!on); more?.(!on); }}>{label}</button>;

  return (
    <>
      <div className="mdl">
        <div className="mdl-stage" ref={box}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {state !== "ready" && <img src={poster} alt={`${model.title}, ${layers ? "3D view" : "exploded view"}`} width={1200} height={900} />}
          <div className="mdl-tags" ref={labels} aria-hidden="true" />
          {state === "loading" && <p className="mono mdl-wait" role="status">Loading the 3D model{got > 0 && `, ${(got / 1e6).toFixed(1)} MB`}</p>}
          {state === "failed" && <p className="mono mdl-wait" role="status">The 3D model did not load. The parts list below still works.</p>}
        </div>
        <div className="mdl-side">
          {layers ? (
            <div className="mdl-layers">
              <p aria-live="polite">{lit ? lit.note : model.steps[0]}</p>
              <div role="group" aria-label="Systems">
                <button type="button" aria-pressed={!lit} onClick={() => { setLayer(null); setSolo(false); }}>All</button>
                {layers.map((l) => <button key={l.label} type="button" aria-pressed={l.label === layer} onClick={() => { setLayer(l.label === layer ? null : l.label); setSolo(false); if (pick && !l.items.includes(pick)) setPick(null); }}>{l.label}</button>)}
              </div>
            </div>
          ) : (
          <div className="mdl-step">
            <p aria-live="polite">{at > 0.02 && <span className="mono">Step {Math.min(last, Math.ceil(at - .02))} of {last}</span>}{model.steps[Math.min(last, Math.ceil(at - .02))]}</p>
            <button type="button" className="mdl-play" onClick={() => { setSpin(false); setGoal(at > 0 && goal > 0 ? 0 : last); }}>{at > 0 && goal > 0 ? "Assemble" : "Take apart"}</button>
            <input type="range" min={0} max={last} step={.01} value={at} onChange={(e) => slide(+e.target.value)} aria-label="Take the assembly apart" />
          </div>
          )}
          <div className="mdl-tools">
            {model.cut && toggle(cut, setCut, "Cut in half", (on) => { if (on) setSpin(false); })}
            {model.ghost.length > 0 && toggle(ghost, setGhost, "See inside")}
            {model.spin && toggle(spin, setSpin, model.spin.note, (on) => { if (on) { setCut(false); setSolo(false); setGoal(0); if (model.ghost.length) setGhost(true); } })}
            {toggle(tags, setTags, layers ? "Names" : "Item numbers")}
          </div>
          <div className="mdl-card">
            {part ? (
              <>
                <span className="mono">{layers ? `Figure ${part.n.replace("/", ", item ")}` : `Item ${part.n.replace("/", ", item ").replace(/^(\d+), item/, "of figure $1, item")}`}</span>
                <h2>{part.name}</h2>
                {part.note && <p>{part.note}</p>}
                <dl>
                  <dt>Part number</dt><dd>{part.pn}</dd>
                  <dt>Stock number</dt><dd>{part.nsn || "None printed"}</dd>
                  <dt>Quantity</dt><dd>{part.qty === "V" ? "As needed" : part.qty}</dd>
                  {part.torque && <><dt>Torque</dt><dd>{part.torque}</dd></>}
                  <dt>Name in the TM</dt><dd>{part.tm}</dd>
                </dl>
                <p className="mono mdl-links"><a href={(plates.find((p) => part.n.startsWith(`${p.id}/`)) ?? plates[0]).href}>Open the parts plate</a>{part.links?.map(([t, href]) => <a key={href} href={href}>{t}</a>)}</p>
              </>
            ) : (
              <><h2>Tap any part</h2><p>{layers ? "Its name, part number and parts diagram show here." : "Its name, part number, quantity and torque show here."} Drag to turn the model. Pinch or scroll to zoom.</p></>
            )}
          </div>
        </div>
      </div>
      <section className="sec">
        <h2>Parts</h2>
        <ul className="mdl-list">
          {model.parts.map((p) => (
            <li key={p.n}><button type="button" aria-current={p.n === pick || undefined} onClick={() => choose(p)}>
              <span className="mono">{p.n}</span><span><strong>{p.name}</strong><span className="mono">{p.pn}</span></span><span className="mono">{p.qty === "V" ? "as needed" : `x${p.qty}`}</span>
            </button></li>
          ))}
        </ul>
      </section>
    </>
  );
}

function start(T: typeof Three, Orbit: typeof import("three/examples/jsm/controls/OrbitControls.js").OrbitControls, el: HTMLDivElement, tagBox: HTMLDivElement, model: Model,
  mesh: { scale: number; parts: Row[] }, onPick: (n: string | null) => void): Live {
  const last = model.steps.length - 1;
  const see: View = { at: last, cut: false, ghost: false, spin: false, tags: true, pick: null, solo: false, layer: null };
  const names = model.layers ? new Map(model.parts.map((p) => [p.n, p.name])) : null, main = new Set(model.mainTags ?? []);
  const ren = new T.WebGLRenderer({ antialias: true, alpha: true });
  ren.setPixelRatio(Math.min(2, devicePixelRatio));
  el.prepend(ren.domElement);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 5, 20000), root = new T.Group();
  root.rotation.x = -Math.PI / 2;
  scene.add(root, new T.HemisphereLight(0xffffff, 0x9a9684, 2.1), cam);
  for (const [x, y, z, p] of [[-.3, 1, .5, 2.1], [1, .1, -.5, .8]]) {
    const l = new T.DirectionalLight(0xffffff, p); l.position.set(x, y, z); l.target.position.set(0, 0, -1); cam.add(l, l.target);
  }
  const ctl = new Orbit(cam, ren.domElement);
  ctl.enableDamping = true; ctl.dampingFactor = .12;
  let dirty = true;
  ctl.addEventListener("change", () => { dirty = true; });

  const bytes = (s: string) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
  const geometry = (m: NonNullable<Packed>) => {
    const q = new Int16Array(bytes(m.v)), p = new Float32Array(m.n * 3), n = new Float32Array(m.n * 3);
    for (let i = 0; i < m.n; i++) for (let j = 0; j < 3; j++) { p[i * 3 + j] = q[i * 6 + j] / mesh.scale; n[i * 3 + j] = q[i * 6 + 3 + j] / 30000; }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("normal", new T.BufferAttribute(n, 3));
    g.setIndex(new T.BufferAttribute(m.n > 65535 ? new Uint32Array(bytes(m.i)) : new Uint16Array(bytes(m.i)), 1));
    return g;
  };
  const hot = new T.Color(0xb82a00);
  const info = new Map(model.pieces.map((p) => [p.k, p]));
  const spins = (k: string) => model.spin?.groups.find((g) => g.keys === "*" || g.keys.includes(k));
  const pieces = mesh.parts.map((row) => {
    const meta = info.get(row.k)!, sp = spins(row.k), pivot = new T.Vector3(...((sp?.at ?? [0, 0, 0]) as [number, number, number]));
    const color = new T.Color(COLORS[meta.color] ?? COLORS.steel);
    const skin = new T.MeshStandardMaterial({ color, metalness: .15, roughness: .6, emissive: hot, emissiveIntensity: 0 });
    const face = new T.MeshStandardMaterial({ color: color.clone().lerp(new T.Color(0xffffff), .4), roughness: .95, emissive: hot, emissiveIntensity: 0 });
    const ink = new T.LineBasicMaterial({ color: 0x222220, transparent: true, opacity: .6 });
    const g = new T.Group(), whole = new T.Group(), half = new T.Group();
    const bounds = new T.Box3();
    const put = (into: Three.Group, m: Packed, mat: Three.Material) => {
      if (!m) return;
      const q = geometry(m);
      q.computeBoundingBox();
      if (into === whole) bounds.copy(q.boundingBox!);
      q.translate(-pivot.x, -pivot.y, -pivot.z);
      const o = new T.Mesh(q, mat); o.userData.n = meta.n; o.userData.k = row.k;
      into.add(o, new T.LineSegments(new T.EdgesGeometry(q, 32), ink));
    };
    put(whole, row.whole, skin); put(half, row.half, skin); put(half, row.cap, face);
    g.add(whole, half); root.add(g);
    return { k: row.k, n: meta.n, ctx: !!meta.ctx, dim: false, move: meta.move ?? [], first: meta.move ? Math.min(...meta.move.map((m) => m[0])) : last, g, whole, half, skin, face, ink, sp, pivot, bounds, mid: bounds.getCenter(new T.Vector3()) };
  });
  const offset = (p: (typeof pieces)[number], v: number) => {
    const o = new T.Vector3();
    for (const [s, x, y, z] of p.move) { const t = ease(Math.min(1, Math.max(0, v - s + 1))); o.x += x * t; o.y += y * t; o.z += z * t; }
    return o;
  };

  /** Camera target and distance that frame every part at slider value v, seen from direction d. */
  const fit = (v: number, d: Three.Vector3) => {
    const R = new T.Vector3(0, 1, 0).cross(d).normalize(), U = d.clone().cross(R), pts: Three.Vector3[] = [];
    for (const p of pieces) {
      if (p.ctx) continue;
      const o = offset(p, v), { min, max } = p.bounds;
      for (let i = 0; i < 8; i++) pts.push(new T.Vector3((i & 1 ? max : min).x + o.x, (i & 4 ? max : min).z + o.z, -((i & 2 ? max : min).y + o.y)));
    }
    const c = new T.Vector3(), tv = Math.tan(cam.fov * Math.PI / 360) * .9, th = tv * cam.aspect;
    let D = 4000;
    for (let n = 0; n < 14; n++) {
      let l = 9, r = -9, b = 9, t = -9;
      for (const q of pts) {
        const e = q.clone().sub(c), z = D - e.dot(d), X = e.dot(R) / z / th, Y = e.dot(U) / z / tv;
        l = Math.min(l, X); r = Math.max(r, X); b = Math.min(b, Y); t = Math.max(t, Y);
      }
      c.addScaledVector(R, (l + r) / 2 * D * th).addScaledVector(U, (b + t) / 2 * D * tv); D *= Math.max((r - l) / 2, (t - b) / 2);
    }
    return { c, D };
  };
  const [vx, vy, vz] = model.view, home = new T.Vector3(vx, vz, -vy).normalize();
  let frame: { c: Three.Vector3; D: number } | null = null;
  const refit = (reset: boolean) => {
    const fresh = reset || !frame, d = fresh ? home : cam.position.clone().sub(ctl.target).normalize(), n = fit(see.at, d);
    const zoom = fresh ? 1 : cam.position.distanceTo(ctl.target) / frame!.D, pan = fresh ? new T.Vector3() : ctl.target.clone().sub(frame!.c);
    ctl.target.copy(n.c).add(pan); cam.position.copy(ctl.target).addScaledVector(d, n.D * zoom); frame = n; dirty = true;
  };
  ctl.addEventListener("end", () => { if (frame) frame = { c: ctl.target.clone(), D: fit(see.at, cam.position.clone().sub(ctl.target).normalize()).D }; });

  let turn = 0;
  const place = () => {
    for (const p of pieces) {
      p.g.position.copy(p.pivot).add(offset(p, see.at));
      p.g.rotation.set(0, 0, 0);
      if (p.sp) p.g.rotation[p.sp.axis as "x" | "y" | "z"] = turn * p.sp.rate;
    }
    dirty = true;
  };
  const isGhost = (n: string) => see.ghost && model.ghost.includes(n);
  const paint = () => {
    for (const p of pieces) {
      const on = !p.ctx && see.pick === p.n, dim = p.ctx || (!on && ((see.solo && see.pick != null) || isGhost(p.n) || (see.layer != null && !see.layer.includes(p.n))));
      p.whole.visible = !see.cut; p.half.visible = see.cut;
      for (const m of [p.skin, p.face]) {
        m.emissiveIntensity = on ? .55 : 0;
        if (m.transparent !== dim) { m.transparent = dim; m.needsUpdate = true; }
        m.opacity = dim ? .13 : 1; m.depthWrite = !dim;
      }
      p.dim = dim;
      p.ink.opacity = dim ? .25 : .6;
    }
    dirty = true;
  };
  const pool = new Map<string, HTMLElement>(), sight = new T.Raycaster();
  /** On a map, a name shows only when its part can be seen: nothing solid stands between the camera and it. */
  const hidden = (p: (typeof pieces)[number], at: Three.Vector3) => {
    const way = at.clone().sub(cam.position), far = way.length();
    sight.set(cam.position, way.normalize()); sight.far = far - 12;
    const solid = pieces.filter((q) => !q.dim && q.n !== p.n).flatMap((q) => q.whole.children.filter((c) => (c as Three.Mesh).isMesh));
    return sight.intersectObjects(solid, false).length > 0;
  };
  const drawTags = () => {
    const w = el.clientWidth, h = el.clientHeight, used: number[][] = [], t = new T.Vector3(), done = new Set<string>();
    const order = pieces.slice().sort((a, b) => +(b.n === see.pick) - +(a.n === see.pick));
    for (const p of order) {
      if (p.ctx || done.has(p.n)) continue;
      let tag = pool.get(p.n);
      if (!tag) { tag = document.createElement("b"); tag.textContent = names?.get(p.n) ?? p.n; tagBox.append(tag); pool.set(p.n, tag); }
      const o = offset(p, see.at);
      t.set(p.mid.x + o.x, p.bounds.max.z + o.z, -(p.mid.y + o.y));
      const covered = !!names && p.n !== see.pick && hidden(p, t);
      t.project(cam);
      const x = (t.x + 1) * w / 2, y = (1 - t.y) * h / 2 - 9, text = names?.get(p.n) ?? p.n, wide = names ? text.length * 7.4 + 14 : p.n.length > 3 ? 46 : 26;
      const wanted = !names || p.n === see.pick || (!(see.solo && see.pick != null) && (see.layer ? see.layer.includes(p.n) : main.has(p.n)));
      const show = wanted && !covered && see.tags && !(see.cut && !p.half.children.length) && (see.at > p.first - .3 || p.n === see.pick) && x > wide / 2 && x < w - wide / 2 && y > 12 && y < h - 12
        && !used.some((u) => Math.abs(u[0] - x) < (wide + u[2]) / 2 && Math.abs(u[1] - y) < 22);
      if (show) { used.push([x, y, wide]); done.add(p.n); tag.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; }
      tag.hidden = !show; tag.className = p.n === see.pick ? "on" : "";
    }
  };
  let shape = 0;
  const size = () => {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    cam.aspect = w / h; cam.updateProjectionMatrix(); ren.setSize(w, h);
    if (Math.abs(shape - cam.aspect) > .01) { shape = cam.aspect; refit(true); }
    dirty = true;
  };
  const watch = new ResizeObserver(size);
  place(); paint(); size(); watch.observe(el);

  let down: number[] | null = null;
  const ray = new T.Raycaster();
  ren.domElement.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
  ren.domElement.addEventListener("pointerup", (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 7) return;
    const r = el.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam);
    const targets = pieces.filter((p) => !p.ctx && !isGhost(p.n)).flatMap((p) => (see.cut ? p.half : p.whole).children.filter((c) => (c as Three.Mesh).isMesh));
    const hit = ray.intersectObjects(targets, false)[0];
    onPick(hit ? (hit.object.userData.n as string) : null);
  });
  let was = 0, run = 0;
  const tick = (now: number) => {
    run = requestAnimationFrame(tick);
    const dt = Math.min(.05, (now - was) / 1000); was = now;
    if (see.spin) { turn += dt * .7; place(); }
    ctl.update();
    if (dirty) { dirty = false; ren.render(scene, cam); drawTags(); }
  };
  run = requestAnimationFrame(tick);
  return {
    set: (s) => {
      const moved = s.at !== undefined && s.at !== see.at;
      if (s.cut && !see.cut) turn = 0;
      Object.assign(see, s); place(); paint();
      if (moved) refit(false);
    },
    stop: () => {
      cancelAnimationFrame(run); watch.disconnect(); ctl.dispose();
      for (const p of pieces) { p.g.traverse((o) => (o as Three.Mesh).geometry?.dispose()); p.skin.dispose(); p.face.dispose(); p.ink.dispose(); }
      ren.dispose(); ren.domElement.remove(); tagBox.replaceChildren();
    },
  };
}
