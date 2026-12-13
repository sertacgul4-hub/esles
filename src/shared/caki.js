/* Ortak yardımcılar: ayarlar, yapay zekâ çağrısı, kopyalama, dış bağlantı. */
(() => {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const st = {
  get(k){try{return localStorage.getItem(k)}catch(e){return null}},
  set(k,v){try{localStorage.setItem(k,v)}catch(e){}}
};
const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('tr',{granularity:'grapheme'}) : null;
const chars = s => seg ? [...seg.segment(s)].length : [...s].length;
const lines = s => s.trim() ? s.replace(/\s+$/,'').split('\n').length : 0;
const words = s => (s.trim().match(/\S+/g) || []).length;

/* ---- ayarlar ---- */
const DEF = {provider:'gemini', geminiKey:'', claudeKey:'', geminiModel:'gemini-flash-latest', claudeModel:'claude-sonnet-5-5'};
function cfg(){let c={};try{c=JSON.parse(st.get('caki-ai')||'{}')}catch(e){}return {...DEF,...c}}
function save(c){st.set('caki-ai',JSON.stringify(c));paintGear();document.dispatchEvent(new Event('caki-ai'))}
const ready = () => {const c=cfg();return !!(c.provider==='claude'?c.claudeKey:c.geminiKey).trim()};
const pname = p => p==='claude'?'Claude':'Gemini';

/* ---- yapay zekâ ---- */
class AIError extends Error{constructor(msg,code){super(msg);this.code=code}}
function parseJSON(t){
  t=String(t||'').trim().replace(/^```(?:json)?\s*/i,'').replace(/```\s*$/,'');
  try{return JSON.parse(t)}catch(e){}
  const a=t.indexOf('{'),b=t.lastIndexOf('}');
  if(a>=0&&b>a){try{return JSON.parse(t.slice(a,b+1))}catch(e){}}
  throw new AIError('Yanıt beklenen biçimde gelmedi, tekrar dene.','format');
}
function httpErr(status,body,p){
  const m=(body&&(body.error?.message||body.error?.type))||'';
  if(status===400&&/api key|API_KEY/i.test(m)||status===401||status===403)return new AIError(`${pname(p)} anahtarı geçersiz ya da yetkisiz. Ayarlardan kontrol et.`,'key');
  if(status===404)return new AIError(`Model bulunamadı. Ayarlar → Gelişmiş bölümünden model adını kontrol et.`,'model');
  if(status===429)return new AIError(`${pname(p)} kotası doldu ya da çok sık istek gönderildi. Biraz bekleyip tekrar dene.`,'rate');
  if(status===529||status>=500)return new AIError(`${pname(p)} şu an yoğun, birazdan tekrar dene.`,'busy');
  return new AIError(`İstek başarısız (${status}). ${m}`.trim(),'http');
}
async function call(prompt,{signal,maxTokens=4000}={}){
  const c=cfg(),p=c.provider;
  if(!ready())throw new AIError('Önce Ayarlar\'dan bir API anahtarı ekle.','nokey');
  let res;
  try{
    if(p==='claude'){
      res=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal,headers:{'content-type':'application/json','x-api-key':c.claudeKey.trim(),'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({model:c.claudeModel.trim()||DEF.claudeModel,max_tokens:maxTokens,messages:[{role:'user',content:prompt}]})});
    }else{
      const m=encodeURIComponent(c.geminiModel.trim()||DEF.geminiModel);
      res=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${encodeURIComponent(c.geminiKey.trim())}`,{method:'POST',signal,headers:{'content-type':'application/json'},body:JSON.stringify({contents:[{role:'user',parts:[{text:prompt}]}],generationConfig:{responseMimeType:'application/json',maxOutputTokens:maxTokens*2}})});
    }
  }catch(e){
    if(e.name==='AbortError')throw new AIError('Durduruldu.','abort');
    throw new AIError('Bağlantı kurulamadı. İnternetini kontrol et.','net');
  }
  let body=null;try{body=await res.json()}catch(e){}
  if(!res.ok)throw httpErr(res.status,body,p);
  const text=p==='claude'
    ? (body?.content||[]).filter(x=>x.type==='text').map(x=>x.text).join('')
    : (body?.candidates?.[0]?.content?.parts||[]).map(x=>x.text||'').join('');
  if(!text){
    const why=body?.candidates?.[0]?.finishReason||body?.stop_reason||'';
    throw new AIError(/SAFETY|refusal/i.test(why)?'Yapay zekâ bu metni işlemeyi reddetti.':'Boş yanıt geldi, tekrar dene.','empty');
  }
  return text;
}
const json = async (prompt,opts) => parseJSON(await call(prompt,opts));

/* ---- kopyala ve dış bağlantı ---- */
async function copy(text,btn){
  let ok=false;
  try{await navigator.clipboard.writeText(text);ok=true}catch(e){
    const t=document.createElement('textarea');t.value=text;t.style.cssText='position:fixed;opacity:0';document.body.append(t);t.select();
    try{ok=document.execCommand('copy')}catch(e2){}t.remove();
  }
  if(btn){const o=btn.textContent;btn.textContent=ok?'Kopyalandı':'Kopyalanamadı';setTimeout(()=>btn.textContent=o,1500)}
}
function openExt(url){
  const op=window.__TAURI__?.opener;
  if(op?.openUrl)return op.openUrl(url).catch(()=>{});
  window.open(url,'_blank','noopener');
}
document.addEventListener('click',e=>{const a=e.target.closest('a[data-ext]');if(a){e.preventDefault();openExt(a.href)}});

/* ---- ayarlar penceresi ---- */
const dlg=document.createElement('dialog');dlg.id='settings';
dlg.innerHTML=`<form class="dlg" method="dialog">
 <h2>Yapay zekâ ayarları</h2>
 <p class="hint">Anahtarın yalnızca bu bilgisayarda saklanır ve sadece seçtiğin sağlayıcıya gönderilir.</p>
 <div class="fld"><span>Sağlayıcı</span><div class="seg" id="s-prov"><button type="button" data-v="gemini">Gemini · ücretsiz kota</button><button type="button" data-v="claude">Claude · kullandıkça öde</button></div></div>
 <div class="fld" data-p="gemini"><label for="s-gk">Gemini API anahtarı</label><input id="s-gk" type="password" autocomplete="off" spellcheck="false" placeholder="AIza…"><p class="meta">Google hesabınla ücretsiz al: <a data-ext href="https://aistudio.google.com/apikey">aistudio.google.com/apikey</a></p></div>
 <div class="fld" data-p="claude"><label for="s-ck">Claude API anahtarı</label><input id="s-ck" type="password" autocomplete="off" spellcheck="false" placeholder="sk-ant-…"><p class="meta">Anahtar ve kredi: <a data-ext href="https://console.anthropic.com/settings/keys">console.anthropic.com</a></p></div>
 <details><summary>Gelişmiş: model adları</summary>
  <div class="fld"><label for="s-gm">Gemini modeli</label><input id="s-gm" spellcheck="false"></div>
  <div class="fld"><label for="s-cm">Claude modeli</label><input id="s-cm" spellcheck="false"></div>
 </details>
 <div class="row" style="margin-top:20px"><button type="button" class="btn or" id="s-save">Kaydet</button><button type="button" class="btn ghost" id="s-test">Bağlantıyı dene</button><button type="button" class="btn ghost" id="s-close">Kapat</button></div>
 <p class="status" id="s-st"></p>
</form>`;
let prov='gemini';
function paintProv(){$$('#s-prov button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===prov));$$('#settings [data-p]').forEach(f=>f.hidden=f.dataset.p!==prov)}
function formCfg(){return {...cfg(),provider:prov,geminiKey:$('#s-gk').value.trim(),claudeKey:$('#s-ck').value.trim(),geminiModel:$('#s-gm').value.trim()||DEF.geminiModel,claudeModel:$('#s-cm').value.trim()||DEF.claudeModel}}
function openSettings(){
  const c=cfg();prov=c.provider;$('#s-gk').value=c.geminiKey;$('#s-ck').value=c.claudeKey;$('#s-gm').value=c.geminiModel;$('#s-cm').value=c.claudeModel;$('#s-st').textContent='';paintProv();
  dlg.showModal();
}
function paintGear(){const g=$('#gear .pv');if(g)g.textContent=ready()?pname(cfg().provider):'anahtar yok'}
document.addEventListener('DOMContentLoaded',()=>{
  document.body.append(dlg);
  $$('#s-prov button').forEach(b=>b.addEventListener('click',()=>{prov=b.dataset.v;paintProv()}));
  $('#s-save').addEventListener('click',()=>{save(formCfg());$('#s-st').className='status';$('#s-st').textContent='Kaydedildi.';setTimeout(()=>dlg.close(),500)});
  $('#s-close').addEventListener('click',()=>dlg.close());
  $('#s-test').addEventListener('click',async()=>{
    const s=$('#s-st'),old=cfg();save(formCfg());s.className='status';s.textContent='Deneniyor…';
    try{const r=await json('Yalnızca şu JSON ile yanıt ver: {"ok":true}',{maxTokens:50});s.textContent=r&&r.ok?'Bağlantı çalışıyor, kaydedildi.':'Yanıt geldi, kaydedildi.';setTimeout(()=>dlg.close(),900)}
    catch(e){s.className='status err';s.textContent=e.message;if(e.code==='key')save(old)}
  });
  $('#gear')?.addEventListener('click',openSettings);
  $$('[data-open-settings]').forEach(b=>b.addEventListener('click',openSettings));
  paintGear();
  const mod=/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl';
  $$('[data-kbd]').forEach(e=>e.textContent=e.dataset.kbd.replace('Mod',mod));
});
/* klavye kısayolları */
document.addEventListener('keydown',e=>{
  const m=e.metaKey||e.ctrlKey;
  if(m&&e.key==='Enter'){const b=$('[data-primary]');if(b&&!b.disabled){e.preventDefault();b.click()}}
  else if(m&&e.key===','){e.preventDefault();if(!dlg.open)openSettings()}
  else if(e.key==='Escape'&&!dlg.open){const s=$('[data-stop]');if(s&&!s.hidden){e.preventDefault();s.click()}}
});

window.Caki={$,$$,esc,st,chars,lines,words,ai:{json,call,ready,cfg,AIError},copy,openExt,openSettings};
})();
