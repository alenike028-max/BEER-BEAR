/** Microfono: qui si misura il volume; `onTrack` riceve la voce da mandare ai compagni. Le parole le riconosce il browser, se il giocatore lo attiva. */
export class Voice {
  constructor(onWord, onTrack) { this.onTrack = onTrack; this.onWord = onWord; this.vol = 0; this.on = false; this.words = false; this.last = {}; this.ptt = false; this.held = false; this.dev = ''; this.devs = []; }
  /** Con «tieni premuto per parlare» la voce parte solo mentre si tiene il tasto. */
  get open() { return this.on && (!this.ptt || this.held); }
  gate() { const t = this.stream?.getAudioTracks()[0]; if (t) t.enabled = !this.ptt || this.held; }
  hold(v) { this.held = v; this.gate(); }
  setPtt(v) { this.ptt = v; this.held = false; this.gate(); }
  /** Cambia microfono senza dover spegnere e riaccendere. */
  async use(id) { this.dev = id; if (this.on) { await this.toggleMic(); return this.toggleMic(); } return ''; }
  async toggleMic() {
    if (this.on) { this.stream.getTracks().forEach(t => { t.onended = null; t.stop(); }); this.ctx.close(); this.on = false; this.vol = 0; this.onTrack(null); return ''; }
    if (!navigator.mediaDevices?.getUserMedia) return 'Il microfono qui non è disponibile: serve https o localhost. Usa i tasti 1 e 2.';
    try { this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false, ...(this.dev ? { deviceId: { ideal: this.dev } } : {}) } }); }
    catch (e) { return e.name === 'NotFoundError' ? 'Non trovo nessun microfono: collegane uno e riprova.' : e.name === 'NotReadableError' ? 'Il microfono è occupato da un altro programma. Chiudilo e riprova.' : 'Il browser blocca il microfono: premi il lucchetto accanto all\'indirizzo e consentilo.'; }
    this.ctx = new AudioContext(); this.ctx.resume(); this.an = this.ctx.createAnalyser(); this.an.fftSize = 512; const src = this.ctx.createMediaStreamSource(this.stream); src.connect(this.an); const out = this.clean(src); this.d = new Float32Array(512); this.on = true; const tr = this.stream.getAudioTracks()[0]; tr.onended = () => { if (this.on) { this.toggleMic(); this.lost?.(); } }; this.gate(); this.onTrack(out || tr); this.devs = (await navigator.mediaDevices.enumerateDevices().catch(() => [])).filter(d => d.kind === 'audioinput' && d.deviceId && !['default', 'communications'].includes(d.deviceId)); return '';
  }
  /** Pulizia della voce prima di mandarla: via i rimbombi, volume uniforme, il fruscio tace quando non parli. */
  clean(src) {
    try {
      const c = this.ctx, hp = c.createBiquadFilter(), k = c.createDynamicsCompressor(), d = c.createMediaStreamDestination(); d.channelCount = 1; hp.type = 'highpass'; hp.frequency.value = 95; k.threshold.value = -30; k.ratio.value = 3.5; k.attack.value = .004; k.release.value = .2; this.lift = c.createGain(); this.shut = c.createGain(); this.up = 1.4; this.lift.gain.value = this.up; this.loud = 0;
      src.connect(hp).connect(this.lift).connect(k).connect(this.shut).connect(d); return d.stream.getAudioTracks()[0];
    } catch { this.lift = null; return null; }
  }
  /** Riascoltarsi per qualche secondo: serve a capire se il microfono funziona. */
  echo(secs = 5) { if (!this.on || !this.shut || this.mon) return false; const g = this.ctx.createGain(), d = this.ctx.createDelay(1); d.delayTime.value = .35; g.gain.value = .9; this.shut.connect(d).connect(g).connect(this.ctx.destination); this.mon = true; setTimeout(() => { g.disconnect(); try { this.shut?.disconnect(d); } catch { /* microfono già spento */ } this.mon = false; }, secs * 1000); return true; }
  toggleWords() {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (this.words) { this.words = false; this.rec?.stop(); return ''; }
    if (!R) return 'Questo browser non riconosce le parole: prova Chrome, oppure usa i tasti 1 e 2.';
    const r = this.rec = new R(); r.lang = 'it-IT'; r.continuous = r.interimResults = true; this.words = true;
    r.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) { const s = e.results[i][0].transcript.toLowerCase(); if (/\bluc[ei]\b/.test(s)) this.hit('luce'); if (/\bsping/.test(s)) this.hit('spingi'); } };
    r.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') this.words = false; };
    r.onend = () => { if (this.words) setTimeout(() => { try { if (this.words) r.start(); } catch { /* già avviato */ } }, 400); };
    try { r.start(); } catch { this.words = false; return 'Riconoscimento non disponibile. Usa i tasti 1 e 2.'; } return '';
  }
  hit(w) { const n = performance.now(); if (n - (this.last[w] || -9e9) < 2500) return; this.last[w] = n; this.onWord(w); }
  update() {
    if (!this.open) { this.vol *= .8; return; } this.an.getFloatTimeDomainData(this.d); let s = 0; for (const v of this.d) s += v * v;
    const rms = Math.sqrt(s / 512); if (this.lift) { // chi ha il microfono basso si sente come gli altri
      const now = this.ctx.currentTime; if (rms > .014) { this.loud = .9; this.up += (Math.max(.7, Math.min(6, .11 / rms)) - this.up) * .012; this.lift.gain.setTargetAtTime(this.up, now, .1); } else this.loud -= .016; this.shut.gain.setTargetAtTime(this.loud > 0 ? 1 : .06, now, this.loud > 0 ? .012 : .12);
    }
    const v = Math.max(0, Math.min(1, (rms - .012) * 7)); this.vol = v > this.vol ? v : this.vol * .88;
  }
}
