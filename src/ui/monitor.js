// The missile camera's monitor: a small old television let into the corner of the window, for watching one thing while you
// work at another. Early on it shows the ship while you fly. Later, when missiles fly themselves, it pops up for the last few
// seconds of a run, so you see whether it hit.
//
//   const tv = makeMonitor(frame);
//   tv.show('Hatch 3', tap)     switch it on. tap: what pressing it does
//   tv.draw(renderer, scene, ready)   once a frame, after the main picture. Place tv.cam first. ready() gets the world ready
//                               for tv.cam, and gives back what puts it right again
//   tv.stamp('Hit')             put a word across the top, watch what is left of it for a moment, then switch off
//   tv.hide()
import * as T from 'three';
import * as A from '../audio.js';

// Lines across and down, and how much hiss, for each act's set. The first has few enough lines to look old.
const SETS = [
    [216, 144, 0.17],
    [336, 224, 0.06],
    [480, 320, 0.015],
  ],
  // the darkest and the lightest it can show: amber in the East, white in the West
  TINT = { red: [[0.07, 0.035, 0.01], [1, 0.74, 0.4]], blue: [[0.03, 0.032, 0.03], [0.96, 0.95, 0.89]] },
  EVERY = 2; // it only takes a new picture every second frame

export function makeMonitor(frame) {
  const el = document.createElement('button');
  el.id = 'tv';
  el.hidden = true;
  el.innerHTML = '<span></span><b></b>';
  frame.el.querySelector('#window').append(el);
  const [name, word] = el.children,
    film = new T.WebGLRenderTarget(...SETS[0].slice(0, 2), { type: T.HalfFloatType }),
    glass = new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        film: { value: film.texture },
        t: { value: 0 },
        bad: { value: 0 },
        hiss: { value: 0 },
        lines: { value: 0 },
        dark: { value: new T.Vector3() },
        light: { value: new T.Vector3() },
      },
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform sampler2D film; uniform float t, bad, hiss, lines; uniform vec3 dark, light; varying vec2 v;
        float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
        void main(){
          vec2 c = v - .5, p = .5 + c * (1. + dot(c, c) * hiss * 1.6);
          p.x += (rnd(vec2(floor(v.y * lines * .5), floor(t * 24.))) - .5) * (hiss * .04 + bad * .09);
          float g = dot(texture2D(film, p).rgb, vec3(.3, .56, .14));
          g = pow(smoothstep(.0, .95, g / (.55 + g)) , .9);
          g += (rnd(v * 311. + fract(t) * 7.) - .5) * (hiss + bad * .7);
          g *= 1. - (.04 + hiss) * (1. - sin(v.y * lines * 3.1416));
          g += hiss * .5 * smoothstep(.12, .0, abs(fract(v.y + t * .17) - .5)); // a pale band rolls down a badly tuned set
          g *= 1. - dot(c, c) * 1.1;
          gl_FragColor = vec4(mix(dark, light, clamp(g, 0., 1.)), 1.);
          #include <colorspace_fragment>
        }`,
    }),
    room = new T.Scene(),
    flat = new T.Camera(),
    cam = new T.PerspectiveCamera(42, 1.5, 1, 6000);
  room.add(new T.Mesh(new T.PlaneGeometry(2, 2), glass));
  room.children[0].frustumCulled = false;
  let n = 0,
    held = 0,
    box = null;
  // Where it sits, measured only when something moves it.
  const measure = () => {
    if (el.hidden) return;
    const { offsetLeft: x, offsetTop: y, clientWidth: w, clientHeight: h } = el;
    box = { x: x + el.clientLeft, y: frame.size().h - y - el.clientTop - h, w, h };
  };
  frame.onsize(measure);
  function hide() {
    if (!el.hidden) A.tube(false);
    clearTimeout(held);
    held = 0;
    el.hidden = true;
    frame.el.classList.remove('watching');
  }
  return {
    cam,
    get on() {
      return !el.hidden;
    },
    show(title, tap) {
      if (held) (clearTimeout(held), (held = 0), (word.textContent = ''));
      if (name.textContent !== title) {
        name.textContent = title;
        el.setAttribute('aria-label', `Camera: ${title}`);
      }
      el.onclick = tap || null;
      if (!el.hidden) return;
      word.textContent = '';
      el.hidden = false;
      A.tube(true);
      n = 0;
      const [w, h, hiss] = SETS[frame.era - 1];
      film.setSize(w, h);
      glass.uniforms.hiss.value = hiss;
      glass.uniforms.lines.value = h;
      const [dark, light] = TINT[frame.side];
      glass.uniforms.dark.value.set(...dark);
      glass.uniforms.light.value.set(...light);
      frame.el.classList.add('watching');
      measure();
    },
    stamp(text, good = true) {
      if (el.hidden || held) return;
      A.clunk();
      name.textContent = name.textContent.split(',')[0]; // no more distance to count
      word.textContent = text;
      word.className = good ? '' : 'bad';
      held = setTimeout(hide, 2600);
    },
    hide,
    // bad: 0 to 1, how much of the picture is lost to noise.
    draw(renderer, scene, ready, bad = 0) {
      if (el.hidden || !box) return;
      const clear = renderer.autoClear,
        shade = renderer.shadowMap.autoUpdate;
      if (n++ % EVERY === 0) {
        const back = ready?.();
        renderer.shadowMap.autoUpdate = false;
        renderer.setRenderTarget(film);
        renderer.clear();
        renderer.render(scene, cam);
        renderer.setRenderTarget(null);
        renderer.shadowMap.autoUpdate = shade;
        back?.();
      }
      glass.uniforms.t.value = (performance.now() / 1000) % 60;
      glass.uniforms.bad.value = bad;
      renderer.autoClear = false;
      renderer.setScissorTest(true);
      renderer.setScissor(box.x, box.y, box.w, box.h);
      renderer.setViewport(box.x, box.y, box.w, box.h);
      renderer.render(room, flat);
      renderer.setScissorTest(false);
      const { w, h } = frame.size();
      renderer.setViewport(0, 0, w, h);
      renderer.autoClear = clear;
    },
  };
}
