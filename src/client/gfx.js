import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { furQuality } from './parts.js';

const FINAL = {
  uniforms: { tDiffuse: { value: null }, t: { value: 0 }, drunk: { value: 0 }, hurt: { value: 0 }, ghost: { value: 0 }, sip: { value: 0 }, asp: { value: 1.7 }, tin: { value: 0 }, tint: { value: new THREE.Color('#000') } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 vUv;uniform sampler2D tDiffuse;uniform float t,drunk,hurt,ghost,sip,asp,tin;uniform vec3 tint;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  vec3 S(vec2 u,vec2 c){return vec3(texture2D(tDiffuse,u+c).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-c).b);}
  void main(){
    vec2 u=vUv,q=u-.5;float r2=dot(q,q);
    u+=drunk*.013*vec2(sin(u.y*8.+t*1.7),cos(u.x*6.+t*1.3));
    u=mix(u,.5+(u-.5)*(1.-drunk*.05),1.);
    vec2 c=q*r2*(.004+drunk*.03+hurt*.03);
    float dbl=smoothstep(.25,.75,drunk);vec2 d=dbl*.022*vec2(sin(t*.9),cos(t*.7)*.5);
    vec3 a=S(u,c);if(dbl>.01)a=mix(a,(S(u+d,c)+S(u-d,c))*.5,dbl);
    // birra che sale davanti agli occhi a ogni sorso
    if(sip>.001){float top=sip*1.15-.12+sin(u.x*9.+t*5.)*.012+sin(u.x*21.-t*7.)*.006,k=smoothstep(top,top-.01,vUv.y),f=smoothstep(top+.0,top-.012,vUv.y)*smoothstep(top-.1,top-.05,vUv.y);
      vec2 g=vec2(vUv.x*asp*16.,vUv.y*16.-t*4.),i=floor(g);float b=smoothstep(.3,.22,length(fract(g)-.5+(h(i)-.5)*.4))*step(.78,h(i+3.));
      a=mix(a,a*vec3(1.1,.72,.22)+vec3(.3,.15,.01)+b*.25,k*.72);a=mix(a,vec3(1.,.95,.82),f*.8);}
    float l=dot(a,vec3(.299,.587,.114));
    a+=(vec3(-.012,.012,.03)*(1.-smoothstep(0.,.45,l))+vec3(.03,.012,-.02)*smoothstep(.4,1.,l));
    a=mix(vec3(l),a,1.12+drunk*.35);a=mix(a,a*a*(3.-2.*a),.3);
    a=mix(a,vec3(l)*vec3(.72,.95,1.2)+.02,ghost*.75);
    a*=1.-smoothstep(.16,.62,r2)*.62;
    a=mix(a,a*.55+tint*(.35+.5*l),tin*smoothstep(.05,.45,r2+.02*sin(t*2.+u.x*7.+u.y*5.)));
    a=mix(a,vec3(.72,.05,.02),hurt*smoothstep(.08,.5,r2)*.8);
    a+=(h(vUv*917.+fract(t))-.5)*.026;
    gl_FragColor=vec4(a,1.);}`,
};
export const QUALITY = { bassa: { pr: 1, shells: 6, bloom: false, aa: 0, shadow: 512, lamp: false }, media: { pr: 1.25, shells: 10, bloom: true, aa: 2, shadow: 1024, lamp: false }, alta: { pr: 1.75, shells: 15, bloom: true, aa: 4, shadow: 2048, lamp: true } };

export function makeGfx(canvas, quality) {
  const q = QUALITY[quality], renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  furQuality.shells = q.shells;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(74, 1, .05, 220); scene.fog = new THREE.Fog('#14203a', 14, 66); scene.background = new THREE.Color('#0b1428'); scene.add(cam);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .22; pm.dispose();
  const comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q.aa })); comp.addPass(new RenderPass(scene, cam));
  let bloom = null; if (q.bloom) comp.addPass(bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .26, .5, 1.35)); comp.addPass(new OutputPass());
  const fin = new ShaderPass(FINAL); comp.addPass(fin);
  const resize = () => { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, q.pr)); renderer.setSize(w, h, false); comp.setPixelRatio(renderer.getPixelRatio()); comp.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); fin.uniforms.asp.value = w / h; };
  addEventListener('resize', resize); resize();
  return { renderer, scene, cam, q, post: fin.uniforms, render: () => comp.render(), resize };
}
/** Ritratti dei mostri per le schede: un piccolo render a parte, una volta sola. */
export function portraits(make, kinds) {
  const out = {}; let r;
  try {
    r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(300, 300, false); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.3;
    const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, .1, 20); s.add(new THREE.HemisphereLight('#cfe0ff', '#6b4326', 1.6)); const k = new THREE.DirectionalLight('#ffd9a0', 4); k.position.set(2, 3, -4); const b = new THREE.DirectionalLight('#5fa8ff', 5); b.position.set(-3, 2, 3); s.add(k, b);
    const V = { mastro: [1.75, 3.5, { mv: 0, h: 1, w: 0 }], gnomo: [1.05, 3.1, { mv: 1, h: 1 }], procione: [.95, 3, { mv: 0 }], mimo: [.72, 2.6, { mv: 1, h: 1 }], buttafuori: [1.7, 3.6, { mv: 0, h: 1 }], ...Object.fromEntries(['re', 'capitano', 'dj'].map(k => [k, [1.95, 4.3, { mv: 0, b: { a: '' } }]])) };
    for (const n of kinds) { const m = make(n), [y, d, st] = V[n]; s.add(m.root); for (let i = 0; i < 40; i++) m.update(.03, st, 1 + i * .03); m.root.rotation.y = .35; c.position.set(0, y + .1, -d); c.lookAt(0, y - .08, 0); r.render(s, c); out[n] = r.domElement.toDataURL('image/png'); s.remove(m.root); }
  } catch { /* senza ritratti le schede restano leggibili */ }
  r?.dispose(); r?.forceContextLoss(); return out;
}
