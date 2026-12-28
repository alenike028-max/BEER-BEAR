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
    this.ctx = new AudioContext(); this.ctx.resume(); this.an = this.ctx.createAnalyser(); this.an.fftSize = 512; this.ctx.createMediaStreamSource(this.stream).connect(this.an); this.d = new Float32Array(512); this.on = true; const tr = this.stream.getAudioTracks()[0]; tr.onended = () => { if (this.on) { this.toggleMic(); this.lost?.(); } }; this.gate(); this.onTrack(tr); this.devs = (await navigator.mediaDevices.enumerateDevices().catch(() => [])).filter(d => d.kind === 'audioinput' && d.deviceId && !['default', 'communications'].includes(d.deviceId)); return '';
  }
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
    const v = Math.max(0, Math.min(1, (Math.sqrt(s / 512) - .012) * 7)); this.vol = v > this.vol ? v : this.vol * .88;
  }
}
