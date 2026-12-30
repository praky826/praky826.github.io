// Every lit word in the city is painted here on a canvas. Skill signs carry the real skill list.
import * as THREE from 'three';
import { U, COMMON } from './shaders.js';

export const HUES = { ai: '#ff4a2e', backend: '#ffb041', frontend: '#9df2e6', mobile: '#ff6f9f', data: '#dcff8f', local: '#ffd9a0' };

const F = { block: 'Bungee', tube: '"Tilt Neon"', plain: '"Saira"', ta: '"Noto Sans Tamil"' };

// kinds: blade (stacked letters), box (lit panel, dark letters), tube (bent glass on a dark tray)
function paint(text, kind, hue) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const tamil = /[\u0B80-\u0BFF]/.test(text);
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  if (kind === 'blade') {
    const ch = [...text], s = 128, gap = 112;
    c.width = 180; c.height = ch.length * gap + 84;
    g.fillStyle = '#07090b'; g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = hue; g.lineWidth = 6; g.shadowColor = hue; g.shadowBlur = 16;
    rr(12, 12, c.width - 24, c.height - 24, 14); g.stroke();
    g.font = `${s * .86}px ${F.block}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    ch.forEach((l, i) => { g.fillStyle = hue; g.fillText(l, 90, 102 + i * gap); });
  } else {
    const font = tamil ? `700 118px ${F.ta}` : kind === 'tube' ? `132px ${F.tube}` : `112px ${F.block}`;
    g.font = font; const w = Math.ceil(g.measureText(text).width);
    c.width = w + 120; c.height = 210;
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (kind === 'box') {
      const l = g.createLinearGradient(0, 0, 0, 210); l.addColorStop(0, hue); l.addColorStop(1, hue);
      g.fillStyle = '#0a0c0e'; g.fillRect(0, 0, c.width, 210);
      g.fillStyle = l; g.globalAlpha = .74; rr(12, 12, c.width - 24, 186, 8); g.fill(); g.globalAlpha = 1;
      g.fillStyle = '#080404'; g.fillText(text, c.width / 2, 112);
    } else {
      g.fillStyle = '#07090b'; g.fillRect(0, 0, c.width, 210);
      g.shadowColor = hue; g.shadowBlur = 26; g.strokeStyle = hue; g.fillStyle = hue;
      g.lineWidth = 5; rr(16, 16, c.width - 32, 178, 40); g.stroke();
      g.fillText(text, c.width / 2, 110); g.shadowBlur = 8; g.fillText(text, c.width / 2, 110);
    }
  }
  return c;
}

const signMat = (tex, hue) => new THREE.ShaderMaterial({
  uniforms: { ...U, tMap: { value: tex }, uGain: { value: 1 }, uHue: { value: new THREE.Color(hue) }, uR: { value: Math.random() * 99 }, uBad: { value: 0 } },
  vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vW; void main(){ vUv=uv; vN=normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: COMMON + /* glsl */`uniform sampler2D tMap; uniform float uGain,uR,uBad; uniform vec3 uHue; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
    void main(){ vec3 c; if(abs(vN.z)>.5){ c=texture2D(tMap,vUv).rgb; float l=max(c.r,max(c.g,c.b));
        float fl=1.-uBad*step(.55,h11(floor(uTime*11.)+uR))*step(.6,h11(floor(uTime*.7)+uR)); c*=(.66+.22*l*l)*uGain*fl; }
      else c=vec3(.02)+uHue*.06; gl_FragColor=vec4(applyFog(c,vW),1.); }`,
});

export function makeSign({ text, kind = 'box', hue = HUES.local, h = 2.4, p, bad = 0, ry = 0 }) {
  const cv = paint(text, kind, hue), tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 4; tex.colorSpace = THREE.NoColorSpace;
  const w = h * cv.width / cv.height;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .35), signMat(tex, hue));
  m.material.uniforms.uBad.value = bad;
  m.position.set(...p); m.rotation.y = ry; m.userData = { text, w, h, hue };
  return m;
}

// The rooftop name: channel letters on a scaffold, built once and flown under.
export function makeName(lines, width) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = 2048; c.height = 860;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const rows = [{ t: lines[0], y: 232, hue: '#ffdcae' }, { t: lines[1], y: 632, hue: '#ff4a2e' }];
  for (const r of rows) {
    let s = 420; const set = () => { g.font = `800 ${s}px "Saira"`; g.fontStretch = 'condensed'; };
    set(); while (g.measureText(r.t).width > 1900) { s -= 4; set(); }
    g.shadowColor = r.hue; g.shadowBlur = 34; g.fillStyle = r.hue; g.globalAlpha = .28; g.fillText(r.t, 1024, r.y);
    g.globalAlpha = 1; g.shadowBlur = 14; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = r.hue; g.strokeText(r.t, 1024, r.y);
    // inner tube rows
    g.save(); g.shadowBlur = 0; g.globalCompositeOperation = 'source-atop'; g.fillStyle = r.hue; g.globalAlpha = .5;
    for (let y = r.y - 230; y < r.y + 230; y += 17) g.fillRect(0, y, 2048, 6);
    g.restore();
  }
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8;
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U, tMap: { value: tex }, uOn: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: COMMON + `uniform sampler2D tMap; uniform float uOn; varying vec2 vUv; varying vec3 vW;
      void main(){ vec4 t=texture2D(tMap,vUv); float cell=floor(vUv.x*(vUv.y>.5?8.:10.))+(vUv.y>.5?0.:20.); float st=h11(cell+3.)*.8;
        float on=smoothstep(st,st+.04,uOn); on*= (uOn<st+.25)? step(.4,h11(floor(uTime*18.)+cell)) : 1.;
        vec3 c=t.rgb*mix(.07,.95,on); gl_FragColor=vec4(mix(c,applyFog(c,vW),.45),t.a); }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, width * c.height / c.width), mat);
  m.renderOrder = 3;
  return m;
}
