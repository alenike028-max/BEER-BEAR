import * as THREE from 'three';
import { puddle, blob } from './textures.js';
const R = Math.random;
/** Particelle: schegge e gocce solide, sbuffi morbidi, onde d'urto, polvere nell'aria. */
export class Fx {
  constructor(scene) {
    this.n = 320; this.m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: .18, metalness: 0, emissive: '#ffffff', emissiveIntensity: .06 }), this.n); this.m.frustumCulled = false; this.p = Array.from({ length: this.n }, () => ({ life: 0 })); this.k = 0; this.o = new THREE.Object3D(); this.c = new THREE.Color();
    for (let i = 0; i < this.n; i++) this.m.setColorAt(i, this.c); scene.add(this.m);
    const N = this.sn = 420, g = new THREE.BufferGeometry(); this.sp = new Float32Array(N * 3); this.sc = new Float32Array(N * 4); this.ss = new Float32Array(N); g.setAttribute('position', new THREE.BufferAttribute(this.sp, 3)); g.setAttribute('aC', new THREE.BufferAttribute(this.sc, 4)); g.setAttribute('aS', new THREE.BufferAttribute(this.ss, 1));
    this.s = Array.from({ length: N }, () => ({ life: 0 })); this.sk = 0; this.g = g; this.u = { h: { value: 900 } };
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 aC;attribute float aS;uniform float h;varying vec4 c;varying vec2 o;void main(){c=aC;vec4 m=modelViewMatrix*vec4(position,1.);c.a*=smoothstep(.35,1.5,-m.z);o=vec2(fract(float(gl_VertexID)*.618)*9.,aS*1.6+fract(float(gl_VertexID)*.37)*7.);gl_Position=projectionMatrix*m;gl_PointSize=min(420.,1.25*aS*h/max(.2,-m.z));}', fragmentShader: `varying vec4 c;varying vec2 o;float H(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.,n=N(q*4.+o)*.65+N(q*9.+o*1.7)*.35;float a=smoothstep(1.,.15,d+(n-.5)*.9);gl_FragColor=vec4(c.rgb*(.72+n*.5),c.a*a*(.55+n*.7));}` })); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
    this.rings = Array.from({ length: 8 }, () => { const r = new THREE.Mesh(RINGS, ringMat()); r.visible = false; r.userData.l = 0; scene.add(r); return r; });
    const D = 260, dp = new Float32Array(D * 3).map(() => R() * 14), dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); this.du = { eye: { value: new THREE.Vector3() }, t: { value: 0 }, h: this.u.h };
    const dust = new THREE.Points(dg, new THREE.ShaderMaterial({ uniforms: this.du, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'uniform vec3 eye;uniform float t,h;varying float a;void main(){vec3 p=position+vec3(sin(t*.2+position.y)*.6,t*.05,cos(t*.17+position.x)*.6);p=mod(p-eye,14.)-7.+eye;vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;float d=-m.z;a=smoothstep(.4,1.6,d)*smoothstep(7.,3.,d)*step(p.y,3.5)*step(0.,p.y);gl_PointSize=.016*h/max(.3,d);}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.85,.6,a*.3*smoothstep(1.,0.,d));}' })); dust.frustumCulled = false; scene.add(dust);
  }
  burst(x, y, z, n, colors, power = 3, size = .05, stretch = 1) {
    for (let i = 0; i < n; i++) { const q = this.p[this.k], a = R() * 6.28, v = R() * power; Object.assign(q, { x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 1 + R() * power, life: .5 + R() * .7, s: size * (.35 + R()), st: stretch, r: R() * 6, w: R() * 14 - 7 }); this.m.setColorAt(this.k, this.c.set(colors[i % colors.length])); this.k = (this.k + 1) % this.n; } this.m.instanceColor.needsUpdate = true;
  }
  puff(x, y, z, n, color, { size = .5, alpha = .3, up = .5, spread = .4, life = 1.2, grow = 1.2 } = {}) {
    this.c.set(color); for (let i = 0; i < n; i++) { const q = this.s[this.sk], j = this.sk; Object.assign(q, { life, max: life * (.7 + R() * .5), a: alpha, s: size * (.6 + R() * .6), gr: grow, vx: (R() - .5) * spread * 2, vy: up * (.5 + R()), vz: (R() - .5) * spread * 2 }); q.life = q.max; this.sp.set([x + (R() - .5) * spread, y + (R() - .5) * spread * .5, z + (R() - .5) * spread], j * 3); this.sc.set([this.c.r, this.c.g, this.c.b, 0], j * 4); this.sk = (this.sk + 1) % this.sn; }
  }
  ring(x, z, r, color, y = .06) { const g = this.rings.find(q => !q.visible) || this.rings[0]; g.position.set(x, y, z); g.userData = { l: 1, r }; g.material.uniforms.c.value.set(color).lerp(DUST, .45); g.visible = true; }
  splash(x, z, big) { this.burst(x, .35, z, big ? 46 : 18, ['#f4a21a', '#ffc24d', '#fff4da'], big ? 4.2 : 2.6, .045); this.puff(x, .25, z, big ? 9 : 4, '#fff1d0', { size: .5, alpha: .5, up: .7, life: .8 }); }
  shards(x, y, z, n, c = ['#cfe8df', '#8a5a2a', '#f3e6c8']) { this.burst(x, y, z, n, c, 4, .035, 2.6); }
  update(dt, t, eye) {
    this.u.h.value = innerHeight * Math.min(devicePixelRatio, 1.5) * .8; this.du.t.value = t; this.du.eye.value.copy(eye);
    this.p.forEach((q, i) => { if (q.life > 0) { q.life -= dt; q.vy -= 10 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.r += q.w * dt; if (q.y < .03) { q.y = .03; q.vy *= -.35; q.vx *= .7; q.vz *= .7; q.w *= .5; } }
      this.o.position.set(q.x || 0, q.y || 0, q.z || 0); this.o.rotation.set(q.r || 0, (q.r || 0) * 1.3, 0); const s = q.life > 0 ? q.s * Math.min(1, q.life * 3) : 0; this.o.scale.set(s, s * (q.st || 1), s * (q.st > 1 ? .4 : 1)); this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix); }); this.m.instanceMatrix.needsUpdate = true;
    this.s.forEach((q, i) => { if (q.life > 0) { q.life -= dt; const k = 1 - q.life / q.max; this.sp[i * 3] += q.vx * dt; this.sp[i * 3 + 1] += q.vy * dt; this.sp[i * 3 + 2] += q.vz * dt; q.vx *= 1 - dt * 1.5; q.vz *= 1 - dt * 1.5; this.ss[i] = q.s * (1 + k * q.gr); this.sc[i * 4 + 3] = Math.max(0, q.a * Math.min(1, k * 8) * (1 - k)); } else { this.ss[i] = 0; this.sc[i * 4 + 3] = 0; } }); for (const k in this.g.attributes) this.g.attributes[k].needsUpdate = true;
    for (const r of this.rings) if (r.visible) { r.userData.l -= dt * 2; const l = r.userData.l; if (l <= 0) r.visible = false; else { r.scale.setScalar(.2 + (1 - l * l) * r.userData.r); r.material.uniforms.o.value = l; } }
  }
}
const RINGS = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), DUST = new THREE.Color('#b9a58a');
/** Onda d'urto: un bordo sottile di polvere e luce, non un anello pieno. */
const ringMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color() }, o: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 c;uniform float o;void main(){float r=length(u),a=atan(u.y,u.x),n=.6+.4*sin(a*13.+sin(a*5.)*2.);float k=smoothstep(.72,.97,r)*smoothstep(1.,.97,r)+smoothstep(.2,.95,r)*smoothstep(1.,.95,r)*.12*n;gl_FragColor=vec4(c*k*n*1.5,k*o);}' });
/** Pozze di birra che si allargano. */
export class Puddles {
  constructor(scene) { this.root = new THREE.Group(); scene.add(this.root); this.g = new THREE.PlaneGeometry(2.3, 2.3).rotateX(-Math.PI / 2); this.l = new Map(); this.mats = []; }
  set(list) {
    const seen = new Set(); list.forEach((q) => { const k = q.x + ',' + q.z; seen.add(k); if (this.l.has(k)) return; const i = Math.abs(q.x * 100 | 0) % 5, mat = this.mats[i + (q.f ? 5 : 0)] ||= q.f ? new THREE.MeshStandardMaterial({ map: puddle(i, 1), transparent: true, depthWrite: false, roughness: .75, emissive: '#8fb4bd', emissiveIntensity: .25, polygonOffset: true, polygonOffsetFactor: -2 }) : new THREE.MeshStandardMaterial({ map: puddle(i), transparent: true, depthWrite: false, roughness: .06, metalness: .1, envMapIntensity: 3, emissive: '#7a4304', emissiveIntensity: .35, polygonOffset: true, polygonOffsetFactor: -2 }); const m = new THREE.Mesh(this.g, mat); m.position.set(q.x, .02 + (this.l.size % 6) * .001, q.z); m.rotation.y = q.x * 7; m.scale.setScalar(.05); m.userData.r = q.r; m.receiveShadow = true; this.root.add(m); this.l.set(k, m); });
    for (const [k, m] of this.l) if (!seen.has(k)) { m.removeFromParent(); this.l.delete(k); }
  }
  update(dt) { for (const m of this.l.values()) m.scale.setScalar(m.scale.x + (m.userData.r - m.scale.x) * Math.min(1, dt * 3)); }
}
const shG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); let shM;
export function groundShadow(size, o = .55) { shM ||= {}; const m = new THREE.Mesh(shG, shM[o] ||= new THREE.MeshBasicMaterial({ map: blob(), color: '#000', transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); m.scale.setScalar(size); m.position.y = .03; return m; }
