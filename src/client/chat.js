/**
 * Voce di prossimità: ogni coppia di giocatori ha un collegamento audio diretto (WebRTC).
 * I messaggi per mettersi in contatto passano dalla partita ({t:'rtc', to, d}); l'audio no.
 * Il collegamento nasce solo quando uno dei due accende il microfono.
 */
import { Space } from './space.js';
export const HEAR = 22; // metri
export class Chat {
  constructor(snd, send) { this.snd = snd; this.send = send; this.peers = new Map(); this.me = null; this.ids = []; this.track = null; this.on = true; this.muted = new Set(); this.ice = []; this.mics = new Set(); this.gain = new Map(); this.vol = 1; }
  reset() { for (const id of [...this.peers.keys()]) this.drop(id); this.ids = []; this.muted.clear(); this.mics.clear(); this.gain.clear(); }
  /** Elenco dei compagni: apre i collegamenti che mancano, chiude quelli di chi è uscito. */
  sync(me, ids) { this.me = me; const fresh = ids.filter(i => i !== me && !this.ids.includes(i)); this.ids = ids.filter(i => i !== me); for (const id of this.peers.keys()) if (!this.ids.includes(id)) this.drop(id); for (const id of this.mics) if (!this.ids.includes(id)) this.mics.delete(id); if (this.track) for (const id of fresh) { this.tell(id); if (this.on) this.peer(id); } }
  /** Dice a un compagno se il mio microfono è acceso, così lo vede prima ancora di sentirmi. */
  tell(id) { this.send({ t: 'rtc', to: id, d: { mic: this.track ? 1 : 0 } }); }
  setTrack(track) { this.track = track; for (const id of this.ids) this.tell(id); if (!this.on) return; if (track) for (const id of this.ids) this.peer(id); for (const p of this.peers.values()) this.attach(p); }
  toggle() { this.on = !this.on; if (!this.on) for (const id of [...this.peers.keys()]) this.drop(id); else for (const id of this.ids) { this.send({ t: 'rtc', to: id, d: { hi: 1 } }); if (this.track) this.peer(id); } }
  mute(id) { this.muted.has(id) ? this.muted.delete(id) : this.muted.add(id); }
  /** Quanto sta parlando un compagno, da 0 a 1: si vede anche se la sua voce è lontana. */
  talk(id) { return this.peers.get(id)?.lev || 0; }
  attach(p) { if (p.tx) p.tx.replaceTrack(this.track).catch(() => {}); else if (this.track) { p.tx = p.pc.addTrack(this.track); try { const o = p.tx.getParameters(); if (o.encodings?.length) { o.encodings[0].maxBitrate = 64000; o.encodings[0].priority = o.encodings[0].networkPriority = 'high'; p.tx.setParameters(o).catch(() => {}); } } catch { /* il browser sceglie da solo */ } } }
  peer(id) {
    let p = this.peers.get(id); if (p) return p; if (!window.RTCPeerConnection) return null;
    const pc = new RTCPeerConnection({ iceServers: this.ice }), say = (d) => this.send({ t: 'rtc', to: id, d }); p = { id, pc, polite: this.me > id, making: false, wait: [], job: Promise.resolve() }; this.peers.set(id, p);
    pc.onicecandidate = (e) => { if (e.candidate) say({ ice: e.candidate.toJSON() }); };
    pc.onnegotiationneeded = async () => { try { p.making = true; await pc.setLocalDescription(); say({ sdp: pc.localDescription.type, s: pc.localDescription.sdp }); } catch { /* collegamento chiuso nel frattempo */ } finally { p.making = false; } };
    pc.ontrack = (e) => this.play(p, e.track);
    pc.onconnectionstatechange = () => { this.changed?.(); if (pc.connectionState === 'failed' && (p.tries = (p.tries || 0) + 1) < 4) pc.restartIce(); };
    this.attach(p); return p;
  }
  /** Messaggio di contatto da un compagno. In coda: vanno trattati nell'ordine d'arrivo. */
  signal(id, d) {
    if (!this.ids.includes(id) || !d || typeof d !== 'object') return;
    if ('mic' in d) { d.mic ? this.mics.add(id) : this.mics.delete(id); return void this.changed?.(); } if (!this.on) return;
    if (d.hi) { if (this.track) { this.drop(id); this.peer(id); } return; }
    const p = this.peer(id); if (p) p.job = p.job.then(() => this.handle(p, d)).catch(() => {});
  }
  async handle(p, d) {
    const { pc } = p;
    if (d.sdp === 'offer' || d.sdp === 'answer') {
      const clash = d.sdp === 'offer' && (p.making || pc.signalingState !== 'stable'); p.skip = clash && !p.polite; if (p.skip) return;
      await pc.setRemoteDescription({ type: d.sdp, sdp: String(d.s) }); for (const c of p.wait.splice(0)) await pc.addIceCandidate(c).catch(() => {});
      if (d.sdp === 'offer') { await pc.setLocalDescription(); this.send({ t: 'rtc', to: p.id, d: { sdp: 'answer', s: pc.localDescription.sdp } }); }
    } else if (d.ice && !p.skip) { if (pc.remoteDescription) await pc.addIceCandidate(d.ice); else p.wait.push(d.ice); }
  }
  /** voce → vibrato da sbornia → muri → eco da fantasma → volume → direzione */
  play(p, track) {
    const c = this.snd.ctx; if (!c) return; p.nodes?.forEach(n => n.disconnect()); const s = new MediaStream([track]);
    p.el = new Audio(); p.el.srcObject = s; p.el.muted = true; p.el.play().catch(() => {}); // Chrome fa scorrere l'audio solo se c'è anche un elemento
    const src = c.createMediaStreamSource(s), dl = c.createDelay(.2), lfo = c.createOscillator(), dep = c.createGain(), lp = c.createBiquadFilter(), hp = c.createBiquadFilter(), echo = c.createDelay(.5), fb = c.createGain(), vol = c.createGain(), pan = this.snd.space.pan(), send = c.createGain();
    dl.delayTime.value = .025; lfo.frequency.value = 3.1; dep.gain.value = 0; lfo.connect(dep).connect(dl.delayTime); lfo.start(); lp.type = 'lowpass'; lp.frequency.value = 9000; hp.type = 'highpass'; hp.frequency.value = 60; echo.delayTime.value = .19; fb.gain.value = 0; vol.gain.value = 0;
    src.connect(dl).connect(lp).connect(hp); hp.connect(vol); hp.connect(echo); echo.connect(fb).connect(echo); fb.connect(vol); vol.connect(pan).connect(this.snd.voce); vol.connect(send).connect(this.snd.space.send); send.gain.value = 0; p.an = c.createAnalyser(); p.an.fftSize = 512; p.buf = new Float32Array(512); src.connect(p.an); p.nodes = [src, dl, dep, lp, hp, echo, fb, vol, pan, send]; p.lfo = lfo; Object.assign(p, { dep, lp, hp, fb, vol, pan, send, lfoF: lfo.frequency });
  }
  /** at(id) → { x, z, wall, drunk, ghost } del compagno, o null per sentirlo pieno (lobby). */
  update(at) {
    const c = this.snd.ctx; if (!c) return; const t = c.currentTime, set = (a, v) => a.setTargetAtTime(v, t, .08);
    for (const p of this.peers.values()) {
      if (!p.vol) continue; p.an.getFloatTimeDomainData(p.buf); let e2 = 0; for (const x of p.buf) e2 += x * x; const lv = Math.min(1, Math.max(0, (Math.sqrt(e2 / 512) - .008) * 8)); p.lev = Math.max(lv, (p.lev || 0) * .9); if (p.lev < .02) p.lev = 0;
      const o = at(p.id), e = this.snd.ear; let v = 1.5, q = { r: 0, f: 1, d: 0 }, wet = .04, cut = 9000, dr = 0, gh = 0;
      if (o) { q = Space.rel(e, o); const d = q.d; dr = o.drunk; gh = o.ghost ? 1 : 0; v = 1.7 * Math.max(0, 1 - d / HEAR) ** 1.5 * (o.wall ? .6 : 1); cut = o.wall ? 1100 : 12000 - d * 380; wet = .12 + Math.min(.6, d / 24) + gh * .3; }
      p.level = this.muted.has(p.id) ? 0 : v * this.vol * (this.gain.get(p.id) ?? 1); set(p.vol.gain, p.level); this.snd.space.put(p.pan, q, true); set(p.send.gain, wet); set(p.lp.frequency, cut); set(p.hp.frequency, gh ? 480 : 60); set(p.fb.gain, gh * .5); set(p.dep.gain, dr > .15 ? .0075 * dr : 0); set(p.lfoF, 2.2 + dr * 2.6);
    }
  }
  drop(id) { const p = this.peers.get(id); if (!p) return; this.peers.delete(id); p.nodes?.forEach(n => n.disconnect()); try { p.lfo?.stop(); } catch { /* mai partito */ } if (p.el) p.el.srcObject = null; p.pc.onconnectionstatechange = p.pc.onnegotiationneeded = null; p.pc.close(); }
  state(id) { const s = this.peers.get(id)?.pc.connectionState; return s === 'failed' ? 'voce bloccata dalla rete' : ''; }
}
