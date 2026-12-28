/** Microfono: qui si misura il volume; `onTrack` riceve la voce da mandare ai compagni. Le parole le riconosce il browser, se il giocatore lo attiva. */
export class Voice {
  constructor(onWord, onTrack) { this.onTrack = onTrack; this.onWord = onWord; this.vol = 0; this.on = false; this.words = false; this.last = {}; }
  async toggleMic() {
    if (this.on) { this.stream.getTracks().forEach(t => t.stop()); this.ctx.close(); this.on = false; this.vol = 0; this.onTrack(null); return ''; }
    if (!navigator.mediaDevices?.getUserMedia) return 'Il microfono qui non è disponibile: serve https o localhost. Usa i tasti 1 e 2.';
    try { this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false } }); }
    catch { return 'Microfono non autorizzato. Le magie funzionano con i tasti 1 e 2.'; }
    this.ctx = new AudioContext(); this.an = this.ctx.createAnalyser(); this.an.fftSize = 512; this.ctx.createMediaStreamSource(this.stream).connect(this.an); this.d = new Float32Array(512); this.on = true; this.onTrack(this.stream.getAudioTracks()[0]); return '';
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
    if (!this.on) return; this.an.getFloatTimeDomainData(this.d); let s = 0; for (const v of this.d) s += v * v;
    const v = Math.max(0, Math.min(1, (Math.sqrt(s / 512) - .012) * 7)); this.vol = v > this.vol ? v : this.vol * .88;
  }
}
