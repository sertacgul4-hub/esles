/* Eşleş eklentisi: depolama, yapay zekâ, küçük yardımcılar. */
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr = a => Array.isArray(a) ? a : [];
const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('tr', {granularity:'grapheme'}) : null;
const chars = s => seg ? [...seg.segment(s)].length : [...s].length;
const words = s => (String(s).trim().match(/\S+/g) || []).length;

/* ---- depolama ---- */
const store = {
  async get(k, d = null){ try{ const r = await chrome.storage.local.get(k); return r[k] ?? d }catch(e){ return d } },
  async set(k, v){ try{ await chrome.storage.local.set({[k]: v}) }catch(e){} },
  async del(k){ try{ await chrome.storage.local.remove(k) }catch(e){} },
};

/* ---- ayarlar ---- */
const DEF = {provider:'gemini', geminiKey:'', claudeKey:'', geminiModel:'gemini-flash-latest', claudeModel:'claude-haiku-5-5', auto:false};
async function cfg(){
  const c = {...DEF, ...(await store.get('ai', {}))};
  // Claude henüz bağlanmamışsa eski varsayılanı (Sonnet) yeni varsayılana (Haiku) çevir
  if(!c.claudeKey && c.claudeModel === 'claude-sonnet-5-5') c.claudeModel = DEF.claudeModel;
  // 1.0.3'ten itibaren karşılaştırma düğmeyle başlar; otomatik yalnızca kullanıcı açıkça açtıysa
  if(!c.autoChosen) c.auto = false;
  return c;
}
async function saveCfg(c){ await store.set('ai', c) }
const hasKey = c => !!(c.provider === 'claude' ? c.claudeKey : c.geminiKey).trim();
const pname = p => p === 'claude' ? 'Claude' : 'Gemini';

/* ---- yapay zekâ ---- */
class AIError extends Error{ constructor(m, code){ super(m); this.code = code } }
function parseJSON(t){
  t = String(t || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  try{ return JSON.parse(t) }catch(e){}
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if(a >= 0 && b > a){ try{ return JSON.parse(t.slice(a, b + 1)) }catch(e){} }
  throw new AIError('Yanıt beklenen biçimde gelmedi, tekrar dene.', 'format');
}
function httpErr(status, body, p){
  const m = (body && (body.error?.message || body.error?.type)) || '';
  if((status === 400 && /api key|API_KEY/i.test(m)) || status === 401 || status === 403) return new AIError(`${pname(p)} anahtarı geçersiz ya da yetkisiz. Ayarlardan kontrol et.`, 'key');
  if(status === 404) return new AIError('Model bulunamadı. Ayarlar → Gelişmiş bölümünden model adını kontrol et.', 'model');
  if(status === 429) return new AIError(`${pname(p)} kotası doldu ya da çok sık istek gönderildi. Biraz bekleyip tekrar dene.`, 'rate');
  if(status === 529 || status >= 500) return new AIError(`${pname(p)} şu an çok yoğun; birkaç kez denedim, olmadı. 1–2 dakika sonra tekrar dene.`, 'busy');
  return new AIError(`İstek başarısız (${status}). ${m}`.trim(), 'http');
}
let geminiThinking = true;   // model düşünme ayarını desteklemezse kapatılır
async function call(prompt, {signal, maxTokens = 4000, c, onRetry} = {}){
  c = c || await cfg(); const p = c.provider;
  if(!hasKey(c)) throw new AIError('Önce ayarlardan bir API anahtarı ekle.', 'nokey');
  // 2 dakikalık zaman sınırı + kullanıcının Durdur düğmesi
  const ctl = new AbortController(); let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; ctl.abort() }, 120000);
  if(signal) signal.addEventListener('abort', () => ctl.abort(), {once:true});
  try{ return await retrying(prompt, maxTokens, c, ctl.signal, onRetry) }
  catch(e){ if(e.code === 'abort' && timedOut) throw new AIError('Yanıt 2 dakikada gelmedi. Biraz sonra tekrar dene ya da Ayarlar\'dan başka bir model seç.', 'timeout'); throw e }
  finally{ clearTimeout(timer) }
}
/* Sunucu yoğunsa (5xx/529) ya da anlık sınır (429) varsa sessizce tekrar dene;
   Gemini'de varsayılan model hâlâ yoğunsa daha hafif yedek modele geç. */
const FALLBACK_GEMINI = 'gemini-flash-lite-latest';
const wait = (ms, signal) => new Promise((ok, no) => {
  const t = setTimeout(ok, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); no(new AIError('Durduruldu.', 'abort')) }, {once:true});
});
async function retrying(prompt, maxTokens, c, signal, onRetry){
  const soft = e => e.code === 'busy' || e.code === 'rate';
  let last;
  let n = 0;
  for(const ms of [0, 2500, 6000]){
    if(ms){ onRetry?.(++n, pname(c.provider)); await wait(ms, signal) }
    try{ return await send(prompt, maxTokens, c, signal) }
    catch(e){ if(!soft(e)) throw e; last = e }
  }
  const custom = (c.geminiModel || '').trim();
  if(c.provider !== 'claude' && (!custom || custom === DEF.geminiModel)){
    onRetry?.(++n, pname(c.provider));
    try{ return await send(prompt, maxTokens, {...c, geminiModel:FALLBACK_GEMINI}, signal) }
    catch(e){ if(e.code === 'abort') throw e }
  }
  throw last;
}
async function send(prompt, maxTokens, c, signal){
  const p = c.provider;
  let res;
  try{
    if(p === 'claude'){
      res = await fetch('https://api.anthropic.com/v1/messages', {method:'POST', signal, headers:{'content-type':'application/json','x-api-key':c.claudeKey.trim(),'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'}, body:JSON.stringify({model:c.claudeModel.trim() || DEF.claudeModel, max_tokens:maxTokens, messages:[{role:'user', content:prompt}]})});
    }else{
      const m = encodeURIComponent(c.geminiModel.trim() || DEF.geminiModel);
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${encodeURIComponent(c.geminiKey.trim())}`, {method:'POST', signal, headers:{'content-type':'application/json'}, body:JSON.stringify({contents:[{role:'user', parts:[{text:prompt}]}], generationConfig:{responseMimeType:'application/json', maxOutputTokens:Math.max(16384, maxTokens * 3), ...(geminiThinking ? {thinkingConfig:{thinkingLevel:'low'}} : {})}})});
    }
  }catch(e){
    if(e.name === 'AbortError') throw new AIError('Durduruldu.', 'abort');
    throw new AIError('Bağlantı kurulamadı. İnternetini kontrol et.', 'net');
  }
  let body = null; try{ body = await res.json() }catch(e){}
  if(!res.ok && p !== 'claude' && geminiThinking && res.status === 400 && /thinking/i.test(body?.error?.message || '')){ geminiThinking = false; return send(prompt, maxTokens, c, signal) }
  if(!res.ok) throw httpErr(res.status, body, p);
  const text = p === 'claude'
    ? arr(body?.content).filter(x => x.type === 'text').map(x => x.text).join('')
    : arr(body?.candidates?.[0]?.content?.parts).map(x => x.text || '').join('');
  const why = body?.candidates?.[0]?.finishReason || body?.stop_reason || '';
  if(/MAX_TOKENS|max_tokens/.test(why)) throw new AIError('Yanıt uzunluk sınırına takıldı. Tekrar dene; sürerse Ayarlar → Gelişmiş\'ten daha güçlü bir model seç.', 'length');
  if(!text){
    throw new AIError(/SAFETY|refusal/i.test(why) ? 'Yapay zekâ bu metni işlemeyi reddetti.' : 'Boş yanıt geldi, tekrar dene.', 'empty');
  }
  return text;
}
const json = async (prompt, opts) => parseJSON(await call(prompt, opts));

/* ---- kopyala ---- */
async function copy(text, btn){
  let ok = false;
  try{ await navigator.clipboard.writeText(text); ok = true }catch(e){
    const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select();
    try{ ok = document.execCommand('copy') }catch(e2){} t.remove();
  }
  if(btn){ const o = btn.textContent; btn.textContent = ok ? 'Kopyalandı' : 'Kopyalanamadı'; setTimeout(() => btn.textContent = o, 1500) }
}

/* ---- puan halkası ---- */
function ring(p, size = 120){
  const c = 2 * Math.PI * 52, col = p >= 70 ? '#5fd08f' : p >= 50 ? '#ff7a1a' : '#ff8a6b';
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 120 120" role="img" aria-label="Uyum puanı ${p}"><circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" stroke-opacity=".15" stroke-width="12"/><circle cx="60" cy="60" r="52" fill="none" stroke="${col}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${c * p / 100} ${c}" transform="rotate(-90 60 60)"/><text x="60" y="72" text-anchor="middle">${p}</text></svg>`;
}

/* büyük harf: Türkçe metinde Türkçe kural (i→İ), diğerlerinde İngilizce (i→I) */
const isTr = t => /[ğüşıöçĞÜŞİÖÇ]/.test(t) || /\b(ve|ile|için|uzman[ıi]|müdür|yönetici|sorumlusu|şirketi|a\.ş)\b/i.test(t);
const upper = t => String(t || '').toLocaleUpperCase(isTr(t) ? 'tr' : 'en');

self.Esles = {upper, parseJSON, $, $$, esc, arr, chars, words, store, cfg, saveCfg, hasKey, pname, ai:{call, json, AIError}, copy, ring, DEF};
})();
