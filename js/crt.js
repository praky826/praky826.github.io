// Phosphor display: takes a greyscale 2D canvas and shows it on a simulated tube.
// Passes: persistence (half res) -> bloom blur (eighth res, H+V) -> tube composite.
const VS = `attribute vec2 p; varying vec2 uv; void main(){ uv=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const H = `precision highp float; varying vec2 uv;`;
const FS_PERSIST = H + `uniform sampler2D src,prev; uniform float decay;
void main(){ float c=texture2D(src,vec2(uv.x,1.-uv.y)).r; float o=texture2D(prev,uv).r*decay-.004;
gl_FragColor=vec4(vec3(max(c,o)),1.); }`;
const FS_BLUR = H + `uniform sampler2D src; uniform vec2 d;
void main(){ float s=texture2D(src,uv).r*.2;
s+=(texture2D(src,uv+d).r+texture2D(src,uv-d).r)*.165;
s+=(texture2D(src,uv+d*2.).r+texture2D(src,uv-d*2.).r)*.12;
s+=(texture2D(src,uv+d*3.).r+texture2D(src,uv-d*3.).r)*.075;
s+=(texture2D(src,uv+d*4.).r+texture2D(src,uv-d*4.).r)*.04;
gl_FragColor=vec4(vec3(s),1.); }`;
const FS_TUBE = H + `uniform sampler2D src,ghost,bloom; uniform vec2 res,k; uniform vec3 ink,hot,glass;
uniform float t,power,gauss,bright,line,motion;
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5); }
void main(){
  vec2 c=uv*2.-1.;
  vec2 s=c*(1.+k*c.yx*c.yx);
  float sy=smoothstep(.3,1.,power)+.003, sx=smoothstep(0.,.34,power)+.0005;
  s/=vec2(sx,sy);
  s+=gauss*vec2(sin(c.y*9.+t*34.),cos(c.x*7.+t*41.))*.045;
  vec2 q=s*.5+.5; vec2 f=vec2(q.x,1.-q.y);
  vec2 e=abs(s); float edge=(1.-smoothstep(.985,1.004,e.x))*(1.-smoothstep(.98,1.006,e.y));
  float px=1./res.x;
  float v=texture2D(src,f).r;
  float side=(texture2D(src,f+vec2(px,0.)).r+texture2D(src,f-vec2(px,0.)).r)*.5;
  v=max(v,side*.45);
  float g=texture2D(ghost,q).r;
  float b=texture2D(bloom,q).r;
  float beam=.5+.5*cos(q.y*res.y/line*6.28318);
  float a=max(v,g*.5)*mix(1.,.62+.5*beam,.75-.35*v);
  float roll=motion*.05*smoothstep(.82,1.,1.-abs(fract(q.y+t*.07)-.5)*2.);
  float vig=1.-.32*dot(c,c)*.5;
  float flick=1.-motion*.012*sin(t*71.);
  vec3 col=ink*a+hot*pow(v,3.)*.34;
  col+=ink*b*.62;
  col+=ink*(.028+roll*.5)*vig;
  col*=vig*flick*bright;
  col*=edge*smoothstep(0.,.06,power)*(1.+(1.-smoothstep(.0,1.,power))*2.5);
  col+=gauss*edge*vec3(sin(c.x*5.+t*20.),sin(c.y*6.+t*23.+2.),sin((c.x+c.y)*5.+t*27.+4.))*.16;
  vec2 r=c-vec2(-.55,.72); float refl=smoothstep(.75,0.,length(r*vec2(.8,1.7)));
  col+=glass*(.55+.45*vig)+vec3(.9,.95,1.)*refl*.022;
  col+=(hash(uv*res+floor(t*24.)*motion)-.5)*.022;
  gl_FragColor=vec4(col,1.);
}`;

export class CRT {
  constructor(canvas) {
    this.canvas = canvas; this.k = [0.035, 0.05];
    this.power = 1; this.gauss = 0; this.bright = 1; this.motion = 1; this.persist = .8;
    this.ink = [1, .62, .08]; this.target = this.ink.slice();
    this.line = 3;
    const gl = this.gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) throw new Error('no webgl');
    this.init();
  }
  init() {
    const gl = this.gl;
    const prog = fs => {
      const p = gl.createProgram();
      for (const [type, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
        const sh = gl.createShader(type); gl.shaderSource(sh, s); gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
        gl.attachShader(p, sh);
      }
      gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
      return { p, u };
    };
    this.pPersist = prog(FS_PERSIST); this.pBlur = prog(FS_BLUR); this.pTube = prog(FS_TUBE);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.src = this.tex(1, 1); this.fbos = null;
  }
  tex(w, h) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    return t;
  }
  fbo(w, h) {
    const gl = this.gl, t = this.tex(w, h), f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h };
  }
  resize(w, h) {
    const gl = this.gl;
    this.canvas.width = w; this.canvas.height = h;
    if (this.fbos) Object.values(this.fbos).forEach(o => { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); });
    const d = (n) => [Math.max(1, Math.round(w / n)), Math.max(1, Math.round(h / n))];
    this.fbos = { a: this.fbo(...d(2)), b: this.fbo(...d(2)), c: this.fbo(...d(6)), d: this.fbo(...d(6)) };
  }
  upload(canvas) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.src);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  }
  /** Screen position (0..1) to source position, the same bend the shader applies. */
  unwarp(x, y) {
    const cx = x * 2 - 1, cy = y * 2 - 1;
    return [(cx * (1 + this.k[0] * cy * cy)) * .5 + .5, (cy * (1 + this.k[1] * cx * cx)) * .5 + .5];
  }
  pass(pr, target, texs, set) {
    const gl = this.gl;
    gl.useProgram(pr.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null);
    gl.viewport(0, 0, target ? target.w : this.canvas.width, target ? target.h : this.canvas.height);
    Object.entries(texs).forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(pr.u[n], i); });
    set(gl, pr.u);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0);
  }
  /** Returns true while a colour change is still settling. */
  render(t, dt) {
    if (!this.fbos || this.gl.isContextLost()) return false;
    let moving = false;
    this.ink = this.ink.map((v, i) => { const n = v + (this.target[i] - v) * Math.min(1, dt * 7); if (Math.abs(n - this.target[i]) > .004) moving = true; return n; });
    const F = this.fbos, ink = this.ink;
    this.pass(this.pPersist, F.b, { src: this.src, prev: F.a.t }, (gl, u) => gl.uniform1f(u.decay, this.motion ? Math.pow(this.persist, dt * 60) : 0));
    [F.a, F.b] = [F.b, F.a];
    this.pass(this.pBlur, F.c, { src: F.a.t }, (gl, u) => gl.uniform2f(u.d, 1.1 / F.c.w, 0));
    this.pass(this.pBlur, F.d, { src: F.c.t }, (gl, u) => gl.uniform2f(u.d, 0, 1.1 / F.d.h));
    this.pass(this.pTube, null, { src: this.src, ghost: F.a.t, bloom: F.d.t }, (gl, u) => {
      gl.uniform2f(u.res, this.canvas.width, this.canvas.height); gl.uniform2f(u.k, ...this.k);
      gl.uniform3f(u.ink, ...ink); gl.uniform3f(u.hot, ...ink.map(c => .25 + (1 - c) * .55));
      gl.uniform3f(u.glass, ...ink.map(c => .012 + c * .016));
      gl.uniform1f(u.t, t % 1000); gl.uniform1f(u.power, this.power); gl.uniform1f(u.gauss, this.gauss);
      gl.uniform1f(u.bright, this.bright); gl.uniform1f(u.line, this.line); gl.uniform1f(u.motion, this.motion);
    });
    return moving;
  }
}
