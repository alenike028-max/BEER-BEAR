import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { furQuality } from './parts.js';

const FINAL = {
  uniforms: { tDiffuse: { value: null }, t: { value: 0 }, drunk: { value: 0 }, hurt: { value: 0 }, ghost: { value: 0 }, sip: { value: 0 }, asp: { value: 1.7 }, px: { value: new THREE.Vector2() }, crisp: { value: .3 }, tin: { value: 0 }, dark: { value: 0 }, tint: { value: new THREE.Color('#000') } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 vUv;uniform sampler2D tDiffuse;uniform float t,drunk,hurt,ghost,sip,asp,tin,dark;uniform vec3 tint;uniform vec2 px;uniform float crisp;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  vec3 S(vec2 u,vec2 c){return vec3(texture2D(tDiffuse,u+c).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-c).b);}
  void main(){
    vec2 u=vUv,q=u-.5;float r2=dot(q,q);
    u+=drunk*.013*vec2(sin(u.y*8.+t*1.7),cos(u.x*6.+t*1.3));
    u=mix(u,.5+(u-.5)*(1.-drunk*.05),1.);
    vec2 c=q*r2*(.004+drunk*.03+hurt*.03);
    float dbl=smoothstep(.25,.75,drunk);vec2 d=dbl*.022*vec2(sin(t*.9),cos(t*.7)*.5);
    vec3 a=S(u,c);if(dbl>.01)a=mix(a,(S(u+d,c)+S(u-d,c))*.5,dbl);
    // contorni più nitidi: si toglie la media dei vicini
    if(crisp>.01&&dbl<.01){vec3 m=(texture2D(tDiffuse,u+vec2(px.x,0.)).rgb+texture2D(tDiffuse,u-vec2(px.x,0.)).rgb+texture2D(tDiffuse,u+vec2(0.,px.y)).rgb+texture2D(tDiffuse,u-vec2(0.,px.y)).rgb)*.25;a=max(a+clamp((a-m)*crisp,-.09,.09),0.);}
    // birra che sale davanti agli occhi a ogni sorso
    if(sip>.001){float top=sip*1.15-.12+sin(u.x*9.+t*5.)*.012+sin(u.x*21.-t*7.)*.006,k=smoothstep(top,top-.01,vUv.y),f=smoothstep(top+.0,top-.012,vUv.y)*smoothstep(top-.1,top-.05,vUv.y);
      vec2 g=vec2(vUv.x*asp*16.,vUv.y*16.-t*4.),i=floor(g);float b=smoothstep(.3,.22,length(fract(g)-.5+(h(i)-.5)*.4))*step(.78,h(i+3.));
      a=mix(a,a*vec3(1.1,.72,.22)+vec3(.3,.15,.01)+b*.25,k*.72);a=mix(a,vec3(1.,.95,.82),f*.8);}
    float l=dot(a,vec3(.299,.587,.114));
    a+=(vec3(-.006,.004,.006)*(1.-smoothstep(0.,.4,l))+vec3(.018,.006,-.014)*smoothstep(.35,1.,l));
    a=mix(vec3(l),a,1.+drunk*.2);a=mix(a,a*a*(3.-2.*a),.35);
    a=mix(a,vec3(l)*vec3(.72,.95,1.2)+.02,ghost*.75);
    a*=1.-smoothstep(.16,.62,r2)*.55;
    a=mix(a,a*.55+tint*(.35+.5*l),tin*smoothstep(.05,.45,r2+.02*sin(t*2.+u.x*7.+u.y*5.)));
    a=mix(a,vec3(.72,.05,.02),hurt*smoothstep(.08,.5,r2)*.8);
    a*=1.-dark*smoothstep(.0,.32-.2*dark,r2+.02*sin(t*3.+u.x*5.));
    a+=(h(vUv*917.+fract(t))-.5)*(.032-.02*smoothstep(.0,.6,l));
    gl_FragColor=vec4(a,1.);}`,
};
export const QUALITY = { bassa: { pr: 1, lights: 3, shells: 6, bloom: false, aa: 0, shadow: 512, lamp: 0, moon: 0, ao: 0 }, media: { pr: 1.25, lights: 4, shells: 10, bloom: true, aa: 2, shadow: 1024, lamp: 512, moon: 1024, ao: 8 }, alta: { pr: 1.75, lights: 6, shells: 15, bloom: true, aa: 4, shadow: 2048, lamp: 1024, moon: 2048, ao: 14 } };

const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const full = (fragmentShader, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false });
/** Disegna la scena e scurisce gli angoli dove la luce fatica ad arrivare (occlusione ambientale a mezza risoluzione). */
class ScenePass extends Pass {
  constructor(scene, cam, q) {
    super(); this.needsSwap = false; this.scene = scene; this.cam = cam; this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q.aa, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    const half = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }); this.a = half(); this.b = half(); this.u = { d: { value: this.rt.depthTexture }, k: { value: new THREE.Vector4() }, px: { value: new THREE.Vector2() } };
    this.ao = full(`varying vec2 vUv;uniform sampler2D d;uniform vec4 k;uniform vec2 px;
      float Z(vec2 u){return k.z*k.w/(k.w-texture2D(d,u).r*(k.w-k.z));}
      vec3 V(vec2 u){float z=Z(u);return vec3((u*2.-1.)*k.xy*z,-z);}
      void main(){vec3 p=V(vUv);float z=-p.z;if(z>34.){gl_FragColor=vec4(1.,z,0.,1.);return;}
        vec3 r=V(vUv+vec2(px.x,0.))-p,l=p-V(vUv-vec2(px.x,0.)),t=V(vUv+vec2(0.,px.y))-p,b=p-V(vUv-vec2(0.,px.y));
        vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
        float ph=fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))))*6.2832,R=.7,s=0.,rad=min(R/(k.y*z)*.5,.16);
        for(int i=0;i<N;i++){float f=(float(i)+.5)/float(N),a=ph+float(i)*2.39996;vec2 o=vec2(cos(a)*k.y/k.x,sin(a))*sqrt(f)*rad;vec3 v=V(vUv+o)-p;float L=length(v);s+=max(0.,dot(n,v)/(L+.0001)-.12)*smoothstep(R*1.5,R*.3,L);}
        gl_FragColor=vec4(max(0.,1.-s/float(N)*2.1),z,0.,1.);}`, this.u, { N: q.ao });
    this.blur = full(`varying vec2 vUv;uniform sampler2D s;uniform vec2 px;void main(){vec2 c=texture2D(s,vUv).rg;float a=0.,w=0.;for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){vec2 v=texture2D(s,vUv+(vec2(x,y)+.5)*px).rg;float q=max(.001,1.-abs(v.g-c.g)/(.04*c.g+.03));a+=v.r*q;w+=q;}gl_FragColor=vec4(a/w,c.g,0.,1.);}`, { s: { value: this.a.texture }, px: this.u.px });
    this.mix = full(`varying vec2 vUv;uniform sampler2D c,s;void main(){vec4 a=texture2D(c,vUv);vec2 o=texture2D(s,vUv).rg;float l=dot(a.rgb,vec3(.3,.59,.11));float k=(1.-smoothstep(.7,1.6,l))*(1.-smoothstep(16.,32.,o.g));gl_FragColor=vec4(a.rgb*mix(vec3(1.),pow(vec3(o.r),vec3(1.25,1.4,1.5)),k),1.);}`, { c: { value: this.rt.texture }, s: { value: this.b.texture } });
    this.fsq = new FullScreenQuad(this.ao);
  }
  setSize(w, h) { this.rt.setSize(w, h); const a = Math.max(1, w >> 1), b = Math.max(1, h >> 1); this.a.setSize(a, b); this.b.setSize(a, b); this.u.px.value.set(1 / a, 1 / b); }
  render(r, _, out) {
    const c = this.cam, y = Math.tan(c.fov * Math.PI / 360); this.u.k.value.set(y * c.aspect, y, c.near, c.far); r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, c);
    for (const [m, t] of [[this.ao, this.a], [this.blur, this.b], [this.mix, out]]) { this.fsq.material = m; r.setRenderTarget(t); this.fsq.render(r); }
  }
  dispose() { this.rt.depthTexture.dispose(); this.rt.dispose(); this.a.dispose(); this.b.dispose(); this.ao.dispose(); this.blur.dispose(); this.mix.dispose(); this.fsq.dispose(); }
}

export function makeGfx(canvas, quality) {
  let q = QUALITY[quality], scale = 1; const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.32; renderer.debug.checkShaderErrors = !!window.BB_DEBUG;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(74, 1, .05, 220); scene.fog = new THREE.Fog('#070808', 3, 34); scene.background = new THREE.Color('#040506'); scene.add(cam);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .15; pm.dispose();
  let comp = null; const fin = new ShaderPass(FINAL);
  const resize = () => { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, q.pr) * scale); renderer.setSize(w, h, false); comp.setPixelRatio(renderer.getPixelRatio()); comp.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); fin.uniforms.asp.value = w / h; const p = renderer.getPixelRatio(); fin.uniforms.px.value.set(1 / (w * p), 1 / (h * p)); };
  const build = () => {
    furQuality.shells = q.shells; if (comp) { for (const p of comp.passes) if (p !== fin) p.dispose?.(); comp.dispose(); }
    comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q.ao ? 0 : q.aa })); comp.addPass(q.ao ? new ScenePass(scene, cam, q) : new RenderPass(scene, cam));
    if (q.bloom) comp.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), .3, .55, 1.3)); comp.addPass(new OutputPass()); comp.addPass(fin); resize();
  };
  addEventListener('resize', resize); build();
  return { renderer, scene, cam, post: fin.uniforms, render: () => comp.render(), resize, set(name) { q = QUALITY[name]; scale = 1; build(); }, get scale() { return scale; }, setScale(k) { if (Math.abs(k - scale) < .01) return; scale = k; resize(); } };
}
const idle = () => new Promise(r => setTimeout(() => (window.requestIdleCallback || setTimeout)(r, window.requestIdleCallback ? { timeout: 1500 } : 60), 250));
/** Ritratti dei mostri per le schede: uno alla volta, nei momenti liberi, così il menu non si blocca. */
export async function portraits(make, kinds, out) {
  let r;
  try {
    r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(300, 300, false); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.debug.checkShaderErrors = false;
    const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, .1, 20); s.add(new THREE.HemisphereLight('#8a98a8', '#2a1c12', .35)); const k = new THREE.DirectionalLight('#ffcf98', 3.4); k.position.set(2, 3, -4); const b = new THREE.DirectionalLight('#8fb0c4', 2.2); b.position.set(-3, 2, 3); s.add(k, b);
    const V = { mastro: [1.75, 3.5, { mv: 0, h: 1, w: 0 }], gnomo: [1.05, 3.1, { mv: 1, h: 1 }], procione: [.95, 3, { mv: 0 }], mimo: [.72, 2.6, { mv: 1, h: 1 }], buttafuori: [1.7, 3.6, { mv: 0, h: 1 }], ...Object.fromEntries(['re', 'capitano', 'dj'].map(k => [k, [1.95, 4.3, { mv: 0, b: { a: '' } }]])) };
    for (const n of kinds) { await idle(); const m = make(n), [y, d, st] = V[n]; s.add(m.root); for (let i = 0; i < 40; i++) m.update(.03, st, 1 + i * .03); m.root.rotation.y = .35; c.position.set(0, y + .1, -d); c.lookAt(0, y - .08, 0); r.render(s, c); out[n] = r.domElement.toDataURL('image/png'); s.remove(m.root); }
  } catch { /* senza ritratti le schede restano leggibili */ }
  r?.dispose(); r?.forceContextLoss(); return out;
}
