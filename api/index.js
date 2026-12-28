import { serve } from '../src/api/handler.js';
/** Unica funzione Vercel: vercel.json manda qui tutto /api/*, con il percorso in ?p= */
export default function handler(req, res) {
  const u = new URL(req.url, 'http://x');
  return serve(req, res, u.searchParams.get('p') ?? u.pathname.replace(/^\/api\/?/, ''));
}
