// GLSL shared by everything that stands in the city: one fog, one set of sign lights.
import * as THREE from 'three';

export const LIGHTS = 12;
export const U = {
  uTime: { value: 0 },
  uLP: { value: Array.from({ length: LIGHTS }, () => new THREE.Vector4(0, -999, 0, 1)) },
  uLC: { value: Array.from({ length: LIGHTS }, () => new THREE.Vector3()) },
};

export const COMMON = /* glsl */`
uniform float uTime;
uniform vec4 uLP[${LIGHTS}];
uniform vec3 uLC[${LIGHTS}];
float h11(float p){ p = fract(p*.1031); p *= p+33.33; p *= p+p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
vec3 signLight(vec3 p, vec3 n){
  vec3 c = vec3(0.);
  for(int i=0;i<${LIGHTS};i++){
    vec3 d = uLP[i].xyz-p; float d2 = dot(d,d);
    float nl = max(dot(n,d)*inversesqrt(d2+.01), 0.)*.85+.15;
    c += uLC[i]*nl/(1.+d2*uLP[i].w);
  }
  return c;
}
vec3 fogTint(vec3 p){
  float low = exp(-max(p.y,0.)*.028);
  float haze = .75+.25*vnoise(p.xz*.012+uTime*.01);
  return mix(vec3(.018,.066,.086), vec3(.165,.100,.074), low*.55)*haze;
}
vec3 applyFog(vec3 col, vec3 p){
  float d = distance(cameraPosition,p);
  float dens = .0032 + .0034*exp(-max(p.y,0.)*.03);
  float f = 1.-exp(-pow(d*dens,1.35));
  return mix(col, fogTint(p), clamp(f,0.,1.));
}
`;

export const buildingMat = () => new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: /* glsl */`
    attribute vec4 aSeed; flat varying vec4 vSeed; varying vec3 vW; flat varying vec3 vN; varying vec3 vL; flat varying vec3 vS;
    void main(){
      vSeed = aSeed; vec4 w = instanceMatrix*vec4(position,1.); vW = w.xyz; vN = normal;
      vS = vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vL = (position+.5)*vS; gl_Position = projectionMatrix*viewMatrix*w;
    }`,
  fragmentShader: COMMON + /* glsl */`
    flat varying vec4 vSeed; varying vec3 vW; flat varying vec3 vN; varying vec3 vL; flat varying vec3 vS;
    vec3 lampCol(float r){
      return r<.62 ? vec3(1.,.66,.30) : r<.84 ? vec3(.74,1.,.86) : r<.94 ? vec3(1.,.36,.20) : vec3(.45,.86,1.);
    }
    void main(){
      vec3 V = normalize(vW-cameraPosition); float dist = distance(vW,cameraPosition);
      vec3 col;
      if(vN.y>.5){
        float pud = smoothstep(.45,.7,vnoise(vW.xz*.35));
        vec2 e = min(vL.xz, vS.xz-vL.xz); float rim = 1.-smoothstep(.25,.6,min(e.x,e.y));
        col = mix(vec3(.030,.040,.046), vec3(.045,.085,.10), pud) + rim*vec3(.035,.045,.05);
        col += signLight(vW,vN)*.30;
      } else {
        bool sx = abs(vN.x)>.5;
        vec2 uv = sx ? vL.zy : vL.xy; vec2 sz = sx ? vS.zy : vS.xy;
        vec3 T = sx ? vec3(0,0,1) : vec3(1,0,0);
        float side = dot(vN,vec3(1.,0.,2.)); float s = vSeed.x+side*.37;
        float st = vSeed.z;
        // facade types: punched windows / ribbon floors / vertical fins / near-blind service wall
        vec2 cell = st<.35 ? vec2(2.5,3.1) : st<.6 ? vec2(4.4,3.3) : st<.84 ? vec2(1.7,4.) : vec2(3.6,4.6);
        cell.x = sz.x/max(1.,floor(sz.x/cell.x));
        vec2 ins = st<.35 ? vec2(.20,.22) : st<.6 ? vec2(.03,.27) : st<.84 ? vec2(.24,.05) : vec2(.34,.34);
        vec2 g = uv/cell, id = floor(g), f = fract(g);
        vec2 fw = fwidth(g)+1e-4; float lod = smoothstep(.35,1.1,max(fw.x,fw.y));
        vec2 a = smoothstep(ins-fw,ins+fw,f)*smoothstep(ins-fw,ins+fw,1.-f);
        float win = mix(a.x*a.y, (1.-2.*ins.x)*(1.-2.*ins.y), lod);
        float r1 = h21(id+s*91.7), r2 = h21(id*1.7+s*31.1+7.), fl = h21(vec2(id.y,s*57.));
        float dens = vSeed.y*(fl>.86?2.4:fl<.25?.25:1.);
        float lit = step(r1,dens);
        lit *= (r2>.985) ? step(.4,h11(floor(uTime*7.)+r1*99.)) : 1.;
        vec3 lamp = lampCol(fract(r2*7.3+vSeed.w*.35));
        // one-bounce interior mapping: each lit window is a small room you can look into
        vec3 rd = vec3(dot(V,T), V.y, max(-dot(V,vN),.05));
        vec3 room = vec3(cell,3.4); vec3 ro = vec3(f*cell,0.);
        vec3 tt = (step(0.,rd)*room-ro)/(rd+sign(rd)*1e-4); tt = max(tt,0.);
        float t = min(tt.x,min(tt.y,tt.z)); vec3 h = (ro+rd*t)/room;
        float shade = t==tt.y ? (rd.y>0.? 1.25 : .38) : t==tt.z ? .55+.45*h.y : .42+.3*h.y;
        float furn = t==tt.z ? step(h.y, .18+.38*h21(vec2(floor(h.x*4.+r2*9.),r1*40.))) : 0.;
        shade *= 1.-.72*furn;
        float curtain = step(.62,r2)*step(h21(id+3.3),.8);
        shade = mix(shade, .62+.12*sin(f.x*cell.x*14.), curtain);
        shade = mix(shade,.68,smoothstep(70.,150.,dist));
        vec3 glass = mix(vec3(.012,.022,.028), vec3(.05,.10,.12), pow(max(1.-abs(dot(V,vN)),0.),3.))
                   + .05*vec3(.9,.5,.3)*smoothstep(.6,1.,vnoise(uv*.5+s*9.));
        vec3 w = mix(glass, lamp*shade*(.55+.75*r2), mix(lit, dens*.8, lod));
        // wall: wet concrete, streaks, floor joints
        float grime = vnoise(vec2(uv.x*1.3,uv.y*.07)+s*17.)*.6+vnoise(uv*.9+s)*.4;
        vec3 wall = mix(vec3(.022,.030,.036),vec3(.062,.070,.074),grime)*(.7+.6*vSeed.w);
        float joint = smoothstep(.06,.0,abs(f.y-.5)-.46)*(1.-lod); wall *= 1.-.45*joint;
        wall *= st>.84 ? .82+.18*step(.08,fract(uv.x*.42)) : 1.;
        vec3 L = signLight(vW,vN);
        wall += L*(.20+.30*grime);
        col = mix(wall, w+L*.05, win);
        // street level: shutters, lit shopfronts
        if(vW.y<5.2 && uv.y<5.2){
          float bay = 4.6; float b = floor(uv.x/bay); float bx = fract(uv.x/bay);
          float rb = h21(vec2(b,s*77.)); vec3 sc = lampCol(fract(rb*5.1));
          float open = step(.38,rb); float m = smoothstep(.05,.07,bx)*smoothstep(.95,.93,bx)*step(uv.y,3.7);
          float shelf = .55+.45*step(.22,fract(uv.y*1.25))*step(.12,fract(bx*7.+rb));
          vec3 shop = sc*(.45+.55*smoothstep(0.,3.7,uv.y))*shelf*1.05;
          vec3 shut = vec3(.05,.055,.058)*(.7+.5*step(.5,fract(uv.y*4.)))+L*.25;
          col = mix(wall, mix(shut,shop,open), m);
          float fascia = step(3.95,uv.y)*step(uv.y,4.8)*smoothstep(.03,.05,bx)*smoothstep(.97,.95,bx);
          col = mix(col, lampCol(fract(rb*9.7))*(rb>.3?.75:.06), fascia*.8);
        }
        float top = smoothstep(.7,.0,sz.y-uv.y); col += top*vec3(.03,.04,.045);
      }
      gl_FragColor = vec4(applyFog(col,vW),1.);
    }`,
});

// Generic solid prop: per-instance colour + emissive strength.
export const propMat = () => new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: /* glsl */`
    attribute vec4 aCol; varying vec4 vC; varying vec3 vW; varying vec3 vN;
    void main(){ vC = aCol; vec4 w = modelMatrix*instanceMatrix*vec4(position,1.); vW = w.xyz;
      vN = normalize(mat3(modelMatrix)*mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));
      gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: COMMON + /* glsl */`
    varying vec4 vC; varying vec3 vW; varying vec3 vN;
    void main(){ vec3 n = normalize(vN); vec3 V = normalize(cameraPosition-vW);
      float rim = pow(max(1.-max(dot(n,V),0.),0.),4.);
      vec3 c = vC.rgb*(.10+.10*max(n.y,0.)) + vC.rgb*signLight(vW,n)*.8 + rim*vec3(.06,.10,.115);
      c = mix(c, vC.rgb, clamp(vC.a,0.,1.)) + vC.rgb*max(vC.a-1.,0.);
      gl_FragColor = vec4(applyFog(c,vW),1.); }`,
});

export const groundShader = {
  name: 'WetStreet',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uMirror: { value: 1 }, ...U },
  vertexShader: /* glsl */`
    uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
    void main(){ vUv = textureMatrix*vec4(position,1.); vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz;
      gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: COMMON + /* glsl */`
    uniform vec3 color; uniform sampler2D tDiffuse; uniform float uMirror; varying vec4 vUv; varying vec3 vW;
    vec2 ring(vec2 p, float k){
      vec2 i=floor(p), f=fract(p)-.5; float r=h21(i+k); float t=fract(uTime*1.3+r); vec2 o=(vec2(h21(i+k+3.),h21(i+k+9.))-.5)*.5;
      vec2 d=f-o; float l=length(d); float w=sin((l-t*.42)*46.)*smoothstep(.09,0.,abs(l-t*.42))*(1.-t);
      return d/(l+.001)*w;
    }
    void main(){
      vec2 p = vW.xz; float d = distance(vW,cameraPosition);
      float walk = smoothstep(9.3,9.4,abs(p.x));
      float n = vnoise(p*.22)*.6+vnoise(p*.9)*.3+vnoise(p*4.)*.1;
      float pud = smoothstep(.42,.60,n)*(1.-.55*walk);
      float grain = h21(floor(p*22.));
      vec3 c = mix(vec3(.020,.026,.030)*(.7+.6*grain), vec3(.008,.012,.015), pud);
      c = mix(c, vec3(.045,.050,.052)*(.75+.25*step(.05,fract(p.x))*step(.05,fract(p.y*.5))), walk*(1.-pud));
      float lane = smoothstep(.10,.06,abs(abs(p.x)-3.1))*step(.45,fract(p.y*.09)) + smoothstep(.09,.05,abs(abs(p.x)-8.9));
      c += lane*vec3(.16,.13,.075)*(.3+.7*n)*(1.-pud*.6);
      vec3 L = signLight(vW+vec3(0,.2,0),vec3(0,1,0)); c += L*(.10+.16*grain*(1.-pud));
      float fade = smoothstep(90.,20.,d);
      vec2 rip = (ring(p*.9,1.)+ring(p*1.4+5.,2.))*fade*(.3+.7*pud);
      vec2 wob = (vec2(vnoise(p*1.7+uTime*.35),vnoise(p*1.7+9.-uTime*.3))-.5);
      vec2 uv = vUv.xy/vUv.w + rip*.012 + wob*vec2(.007,.03)*mix(1.5,.6,pud);
      vec3 R = vec3(0.); float bl = mix(.05,.012,pud)*(1.+.7*grain);
      R += texture2D(tDiffuse,uv).rgb*.30;
      R += texture2D(tDiffuse,uv+vec2(.001,bl)).rgb*.22; R += texture2D(tDiffuse,uv-vec2(.001,bl)).rgb*.22;
      R += texture2D(tDiffuse,uv+vec2(-.002,bl*2.1)).rgb*.13; R += texture2D(tDiffuse,uv-vec2(-.002,bl*2.1)).rgb*.13;
      vec3 V = normalize(cameraPosition-vW); float fr = .10+.90*pow(max(1.-max(V.y,0.),0.),4.);
      vec3 noMirror = L*.5 + vec3(.050,.046,.044)*(.3+n);
      c += mix(noMirror, R, uMirror)*fr*mix(.42,.95,pud);
      gl_FragColor = vec4(applyFog(c,vW),1.);
    }`,
};

export const skyMat = () => new THREE.ShaderMaterial({
  uniforms: U, side: THREE.BackSide, depthWrite: false,
  vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position = p.xyww; }`,
  fragmentShader: COMMON + /* glsl */`
    varying vec3 vD;
    void main(){ vec3 d = normalize(vD); float y = max(d.y,0.);
      vec2 q = d.xz/(y+.16); float c = vnoise(q*1.1+uTime*.012)*.55+vnoise(q*2.6-uTime*.02)*.3+vnoise(q*6.)*.15;
      vec3 col = mix(vec3(.120,.098,.090), vec3(.012,.042,.060), smoothstep(-.02,.30,y));
      col += vec3(.15,.062,.030)*smoothstep(.42,.85,c)*exp(-y*3.2)*.9;
      col += vec3(.02,.06,.07)*smoothstep(.5,.9,c)*(1.-y);
      gl_FragColor = vec4(col,1.); }`,
});

export const rainMat = () => new THREE.ShaderMaterial({
  uniforms: { ...U, uCam: { value: new THREE.Vector3() } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`
    attribute vec3 aP; attribute float aE; uniform float uTime; uniform vec3 uCam; varying float vA;
    void main(){ vec3 box = vec3(60.,44.,60.); vec3 p = aP*box; float sp = 34.+aP.x*14.;
      p.y -= uTime*sp; p.x += uTime*2.4; p = mod(p-uCam,box)-box*.5+uCam;
      float len = .55+.7*aP.z; p += vec3(-.05,1.,0.)*len*aE; vec4 mv = viewMatrix*vec4(p,1.);
      vA = (.05+.13*fract(aP.y*9.))*smoothstep(1.5,5.,-mv.z)*smoothstep(32.,16.,-mv.z)*step(0.,p.y)*(1.-.6*aE); gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying float vA; void main(){ gl_FragColor = vec4(vec3(.78,.88,.86)*vA,1.); }`,
});

// Hologram surface: scanlines, fresnel edge, slow roll bar.
export const holoMat = (color, o = {}) => new THREE.ShaderMaterial({
  uniforms: { ...U, uC: { value: new THREE.Color(color) }, uK: { value: o.k ?? 1 }, uFill: { value: o.fill ?? .12 } },
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: o.side ?? THREE.DoubleSide,
  vertexShader: /* glsl */`varying vec3 vW; varying vec3 vN; uniform float uTime;
    void main(){ vec4 p = vec4(position,1.); vec3 n = normal;
      #ifdef USE_INSTANCING
        p = instanceMatrix*p;
      #endif
      vec4 w = modelMatrix*p; float g = step(.992,fract(sin(floor(uTime*9.)*12.9+floor(w.y*1.5))*437.5)); w.x += g*.7;
      vW = w.xyz; vN = normalize(mat3(modelMatrix)*n); gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: /* glsl */`uniform vec3 uC; uniform float uTime,uK,uFill; varying vec3 vW; varying vec3 vN;
    void main(){ vec3 V = normalize(cameraPosition-vW); float fr = pow(max(1.-abs(dot(normalize(vN),V)),0.),1.8);
      float sc = .62+.38*sin(vW.y*17.-uTime*3.); float bar = smoothstep(.96,1.,fract(vW.y*.045-uTime*.12))*.6;
      gl_FragColor = vec4(uC*(uFill+fr*.85+bar)*sc*uK,1.); }`,
});

export const pointMat = (color, size = 1) => new THREE.ShaderMaterial({
  uniforms: { ...U, uC: { value: new THREE.Color(color) }, uS: { value: size }, uH: { value: 900 }, uK: { value: 1 } },
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`uniform float uTime,uS,uH; attribute float aR; varying float vA;
    void main(){ vec4 w = modelMatrix*vec4(position,1.); float g = step(.985,fract(sin(floor(uTime*8.)*7.1+floor(w.y*2.))*437.5)); w.x += g*.8;
      vec4 mv = viewMatrix*w; vA = .55+.45*sin(uTime*2.+aR*40.); vA *= .7+.3*sin(w.y*9.-uTime*4.);
      gl_PointSize = clamp(uS*uH/-mv.z*.12,1.,9.); gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `uniform vec3 uC; uniform float uK; varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor = vec4(uC*vA*uK*smoothstep(.5,.15,d),1.); }`,
});

export const beamMat = (color, k = .3) => new THREE.ShaderMaterial({
  uniforms: { ...U, uC: { value: new THREE.Color(color) }, uK: { value: k } }, transparent: true, depthWrite: false,
  blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform vec3 uC; uniform float uK,uTime; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
    void main(){ float e=abs(dot(normalize(vN),normalize(cameraPosition-vW))); float a=pow(max(1.-vUv.y,0.),1.6)*smoothstep(0.,.7,e)*(.85+.15*sin(vUv.x*80.+uTime)); gl_FragColor=vec4(uC*a*uK,1.); }`,
});

export const gradeShader = {
  uniforms: { tDiffuse: { value: null }, uTime: U.uTime, uSpeed: { value: 0 }, uBlack: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: /* glsl */`uniform sampler2D tDiffuse; uniform float uTime,uSpeed,uBlack; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
    void main(){ vec2 c=vUv-.5; float r=dot(c,c); vec2 o=c*r*(.006+.03*uSpeed);
      vec3 col=vec3(texture2D(tDiffuse,vUv+o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-o).b);
      col*=1.42; float m=max(col.r,max(col.g,col.b)); float k=m<.6?1.:(.6+.4*(1.-exp(-(m-.6)/.4)))/m; col*=k; // shoulder on the peak channel: neon keeps its hue
      col=mix(col,vec3(1.),smoothstep(1.4,4.,m)*.55); float l=dot(col,vec3(.3,.59,.11)); col=max(mix(vec3(l),col,1.16),0.); col=pow(col,vec3(.88));
      col+=vec3(-.004,.004,.008)*(1.-l);
      col*=1.-r*.75; col+=(h(vUv*1000.+fract(uTime))-.5)*.028; gl_FragColor=vec4(col*(1.-uBlack),1.); }`,
};
