{
const {$, $$, esc, arr, chars, store, cfg, hasKey, ai, copy, ring} = Esles;
const SITE = {linkedin:'LinkedIn', kariyer:'Kariyer.net', other:'Site', manual:'Elle'};
const testTab = +new URLSearchParams(location.search).get('tab') || null;   // test için: ?tab=ID
let C = null, cv = null, job = null, result = null, busy = false, lastSig = '', misses = 0, failed = null, ac = null, tac = null, out = null, lang = 'auto', manual = false;

const hash = s => { let h = 0; for(let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) };
const busyMsg = sel => (n, who) => st(sel, spin(`${who} şu an yoğun, tekrar deniyorum (${n}. deneme)…`));
const st = (sel, html, err) => { const e = $(sel); e.className = 'status' + (err ? ' err' : ''); e.innerHTML = html };
const spin = t => `<span class="spin"></span>${esc(t)}`;

async function loadState(){
  C = await cfg(); cv = await store.get('cv');
  $('#nokey').hidden = hasKey(C); $('#nocv').hidden = !!(cv && cv.raw);
}
function openWelcome(h){ chrome.tabs.create({url:chrome.runtime.getURL('welcome.html') + (h ? '#' + h : '')}) }
$('#settings').addEventListener('click', () => openWelcome(''));
$$('[data-open]').forEach(b => b.addEventListener('click', () => openWelcome(b.dataset.open)));
chrome.storage.onChanged.addListener(ch => { if(ch.ai || ch.cv){ failed = null; $('#ver').textContent = 'v' + chrome.runtime.getManifest().version;
loadState().then(() => { if(ch.cv && ch.cv.oldValue?.raw !== ch.cv.newValue?.raw){ job = null; result = null; renderResult(); tick() } buttons() }) } if(ch.cache) renderHist() });

/* ---- sekmedeki ilanı oku ---- */
async function activeTab(){
  if(testTab) return chrome.tabs.get(testTab).catch(() => null);
  const [t] = await chrome.tabs.query({active:true, currentWindow:true}); return t || null;
}
async function readJob(){
  const tab = await activeTab();
  if(!tab) return {state:'none'};
  if(!tab.url) return {state:'noperm', tab};
  if(!/^https:\/\//.test(tab.url)) return {state:'none', tab};
  let rs;
  try{ rs = await chrome.scripting.executeScript({target:{tabId:tab.id, allFrames:true}, func:eslesExtract}) }
  catch(e){ try{ rs = await chrome.scripting.executeScript({target:{tabId:tab.id}, func:eslesExtract}) }catch(e2){ return {state:'noperm', tab} } }
  // ilan bazen sayfanın içindeki bir çerçevede olur: en dolu sonucu al, kimliği ana sayfadan
  const top = (rs.find(x => x.frameId === 0) || rs[0] || {}).result;
  const best = rs.map(x => x.result).filter(x => x && x.ok).sort((a, b) => b.len - a.len)[0];
  if(!best) return {state:'nojob', tab, job:top};
  const job = top && top !== best && top.key !== top.url.split('#')[0] ? {...best, key:top.key, site:top.site, url:top.url, title:best.title || top.title} : best;
  return {state:'ok', tab, job};
}
function showJob(j, msg){
  $('#site').textContent = j ? SITE[j.site] || 'Site' : '—';
  $('#jtitle').textContent = j ? Esles.upper(j.title || 'İlan') : msg;
  $('#jcomp').textContent = j ? Esles.upper(j.company || '') : '';
  $('#jplace').textContent = j ? j.place || '' : '';
}
function buttons(){
  const ready = !!(job && cv && hasKey(C));
  $('#go').hidden = !ready || busy || !!result || (C.auto && failed !== job.key);
  $('#again').hidden = !ready || busy || !result;
  $('#stop').hidden = !busy;
}

async function tick(){
  if(busy === 'tailor') return;
  const r = await readJob();
  if(manual) return;
  if(r.state === 'ok'){
    misses = 0;
    const j = r.job, sig = j.key + '|' + j.len;
    if(!job || j.key !== job.key){
      job = j; result = null; out = null; showJob(job); st('#jst', '');
      const cache = await store.get('cache', {});
      if(cache[job.key]){ result = cache[job.key].result; st('#jst', 'Bu ilana daha önce baktın; kayıtlı sonuç gösteriliyor.') }
      else if(!C.auto && cv && hasKey(C)) st('#jst', 'CV\'nle karşılaştırmak için "Karşılaştır"a bas.');
      renderResult();
    }else if(j.len > job.len){ job = j; showJob(job) }
    if(sig === lastSig && !result && !busy && C.auto && failed !== job.key && cv && hasKey(C)) analyze();
    lastSig = sig;
  }else if(++misses >= 2){
    if(job && job.site !== 'manual'){ job = null; result = null; renderResult() }
    showJob(null, r.state === 'noperm' ? 'Bu site desteklenmiyor' : r.state === 'nojob' ? 'Bu sayfada ilan bulamadım' : 'Bir iş ilanı aç');
    st('#jst', r.state === 'noperm' ? 'Eşleş şimdilik LinkedIn ve Kariyer.net ilanlarını okuyor. Bu ilanı karşılaştırmak için metnini "İlanı elle yapıştır" ile ekleyebilirsin.'
      : r.state === 'nojob' ? 'İlan sayfasının tamamen yüklendiğinden emin ol, ilan metnini seçip bekle ya da elle yapıştır.'
      : 'LinkedIn ya da Kariyer.net\'te bir ilan açtığında burada görünecek.');
  }
  buttons();
}

/* ---- karşılaştır ---- */
async function analyze(){
  if(busy || !job) return;
  if(!cv?.raw){ $('#nocv').hidden = false; return }
  if(!hasKey(C)){ $('#nokey').hidden = false; return }
  const j = job; busy = 'match'; ac = new AbortController(); buttons();
  st('#jst', spin('CV\'nle karşılaştırılıyor…'));
  try{
    const t0 = Date.now(), prompt = CV.matchPrompt(j, cv.raw);
    const raw = await ai.call(prompt, {signal:ac.signal, maxTokens:6000, onRetry:busyMsg('#jst')});
    const r = Esles.parseJSON(raw);
    if(r && r.ilan_yok) throw new ai.AIError('Okunan metin bir iş ilanı gibi görünmüyor, puan verilmedi. İlan sayfasının tamamen yüklendiğinden emin ol ya da ilan metnini elle yapıştır.');
    const sc = CV.score(r && r.gereksinimler);
    if(!r || typeof r !== 'object' || (sc.puan == null && !('puan' in r))) throw new ai.AIError('Yanıt beklenen biçimde gelmedi, tekrar dene.');
    if(sc.puan != null) r.puan = sc.puan;
    const meta = {provider:C.provider, model:C.provider === 'claude' ? C.claudeModel : C.geminiModel, ms:Date.now() - t0, cvFile:cv.file || '', cvAt:cv.at, cvLen:cv.raw.length, jobLen:String(j.text).length, raw:String(raw).slice(0, 30000), v:chrome.runtime.getManifest().version};
    const cache = await store.get('cache', {});
    cache[j.key] = {job:{title:j.title, company:j.company, place:j.place || '', site:j.site, url:j.url, text:String(j.text).slice(0, 15000)}, result:r, meta, at:Date.now()};
    const keys = Object.keys(cache).sort((a, b) => cache[b].at - cache[a].at); keys.slice(60).forEach(k => delete cache[k]);
    await store.set('cache', cache);
    if(job && job.key === j.key){ result = r; renderResult(); st('#jst', '') }
    if(failed === j.key) failed = null;
  }catch(e){ failed = j.key; st('#jst', esc(e.message || 'Bir sorun çıktı.'), e.code !== 'abort') }
  finally{ busy = false; buttons() }
}
$('#go').addEventListener('click', analyze);
$('#again').addEventListener('click', () => { result = null; renderResult(); analyze() });
$('#stop').addEventListener('click', () => ac?.abort());

function renderResult(){
  $('#res').hidden = !result;
  if(!result){ buttons(); return }
  const r = result, p = Math.max(0, Math.min(100, Math.round(+r.puan || 0)));
  $('#ring').innerHTML = ring(p, 104);
  $('#verdict').textContent = r.karar || '';
  const sc = CV.score(r.gereksinimler);
  $('#how').hidden = !sc.rows.length;
  $('#howtx').textContent = !sc.rows.length ? '' : `${sc.rows.length} şart · zorunluların ${sc.zorOk}/${sc.zor.length}'i karşılanıyor` + (sc.capped ? ` · eleyici şart eksik, puan ${sc.CAP} ile sınırlandı (hesaplanan ${sc.raw})` : '');
  $('#crit').hidden = !r.kritik; $('#crit').textContent = r.kritik ? 'Dikkat: ' + r.kritik : '';
  $('#pos').innerHTML = arr(r.olumlu).map(x => `<li>${esc(x.baslik)}</li>`).join('') || '<li class="mut">—</li>';
  $('#neg').innerHTML = arr(r.olumsuz).map(x => `<li><b>${esc(x.baslik)}</b><span>${esc(x.oneri)}</span></li>`).join('') || '<li class="mut">—</li>';
  $('#kwc').hidden = !arr(r.eksik_kelimeler).length;
  $('#kw').innerHTML = arr(r.eksik_kelimeler).map(k => `<span class="chip">${esc(k)}</span>`).join('');
  $('#note').textContent = r.not || ''; $('#notelen').textContent = r.not ? chars(r.not) + ' karakter' : '';
  buttons();
}
function openReport(key, h){ if(key) chrome.tabs.create({url:chrome.runtime.getURL('report.html') + '?key=' + encodeURIComponent(key) + (h ? '#' + h : '')}) }
$('#howlink').addEventListener('click', e => { e.preventDefault(); openReport(job?.key, 'nasil') });
$$('[data-report]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); openReport(job?.key) }));
$('#hist').addEventListener('click', e => { const li = e.target.closest('li[data-k]'); if(li) openReport(li.dataset.k) });
$('#cpnote').addEventListener('click', e => copy(result?.not || '', e.currentTarget));

/* ---- elle yapıştır ve izin ---- */
$('#manualbtn').addEventListener('click', () => { $('#manual').hidden = !$('#manual').hidden; if(!$('#manual').hidden) $('#mtext').focus() });
$('#mgo').addEventListener('click', async () => {
  const t = $('#mtext').value.trim();
  const noUrl = t.replace(/https?:\/\/\S+/g, '').trim();
  if(/^https?:\/\/\S+$/.test(t) || noUrl.length < 200 || Esles.words(noUrl) < 40){
    st('#jst', /https?:\/\//.test(t) && noUrl.length < 200 ? 'Bu bir bağlantı, ilan metni değil. İlan sayfasını açman yeterli; panel ilanı kendisi okur. Okuyamazsa ilandaki "İş ilanı hakkında" metnini seçip buraya yapıştır.' : 'İlan metni çok kısa görünüyor. "İş ilanı hakkında" bölümünün tamamını yapıştır.', true); return }
  manual = true; job = {ok:true, site:'manual', key:'manual:' + hash(t), url:'', title:(t.split('\n').map(x => x.trim()).find(x => x && !/^https?:\/\//.test(x)) || 'Elle yapıştırılan ilan').slice(0, 120), company:'', text:t, len:t.length};
  showJob(job); const cache = await store.get('cache', {}); result = cache[job.key]?.result || null; renderResult();
  $('#manual').hidden = true; if(!result) analyze();
});

/* ---- geçmiş ---- */
async function renderHist(){
  const cache = await store.get('cache', {});
  const list = Object.entries(cache).sort((a, b) => b[1].at - a[1].at).slice(0, 8);
  $('#histc').hidden = !list.length;
  $('#hist').innerHTML = list.map(([k, v]) => { const p = Math.round(+v.result?.puan || 0); const t = /^https?:\/\//.test(v.job.title || '') ? 'Bağlantı (ilan metni yok)' : (v.job.title || 'İlan'); return `<li data-k="${esc(k)}" title="Tam raporu aç"><span><b style="display:block">${esc(Esles.upper(t))}</b><span class="mut" style="font-size:12px">${esc(Esles.upper(v.job.company || '')) || '&nbsp;'}</span></span><span class="p" style="color:${p >= 70 ? 'var(--ok)' : p >= 50 ? 'var(--or)' : 'var(--bad)'}">${p}</span></li>` }).join('');
}

/* ---- uyarlama ---- */
const pressLang = () => $$('#lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === lang));
$$('#lang button').forEach(b => b.addEventListener('click', () => { lang = b.dataset.v; pressLang() }));
$('#tailor').addEventListener('click', async () => {
  $('#main').hidden = true; $('#tv').hidden = false; scrollTo(0, 0);
  $('#tjob').textContent = [job?.title, job?.company].filter(Boolean).join(' · ');
  pressLang(); st('#tst', ''); st('#pst', '');
  const cache = await store.get('cache', {}), saved = job && cache[job.key]?.tailored;
  if(saved){ out = saved.cv; renderTailor(saved.chg, saved.warns); st('#tst', 'Bu ilan için daha önce uyarladığın CV gösteriliyor.') }
  else { out = null; $('#tout').hidden = true }
});
$('#back').addEventListener('click', () => { if(busy === 'tailor') tac?.abort(); $('#tv').hidden = true; $('#main').hidden = false });
$('#tstop').addEventListener('click', () => tac?.abort());

async function tailor(){
  if(busy || !job) return;
  const j = job; busy = 'tailor'; tac = new AbortController(); $('#tgo').disabled = true; $('#retry').disabled = true; $('#tstop').hidden = false;
  try{
    if(!cv.data){
      st('#tst', spin('Önce CV\'n çözümleniyor…'));
      const data = await ai.json(CV.parsePrompt(cv.raw), {maxTokens:8000, signal:tac.signal, onRetry:busyMsg('#tst')});
      cv = {...cv, data}; await store.set('cv', cv);
    }
    st('#tst', spin('CV\'n bu ilana göre uyarlanıyor… (20–40 sn)'));
    const r = await ai.json(CV.tailorPrompt(j, cv.data, lang, $('#extra').value.trim()), {maxTokens:9000, signal:tac.signal, onRetry:busyMsg('#tst')});
    const c = r && r.cv;
    if(!c || !(c.ad || arr(c.deneyim).length)) throw new ai.AIError('Uyarlanmış CV beklenen biçimde gelmedi, tekrar dene.');
    c.dil = lang !== 'auto' ? lang : (c.dil || result?.ilan_dili || cv.data.dil || 'tr');
    c.iletisim = {...(cv.data.iletisim || {}), ...(c.iletisim || {})}; c.ad = cv.data.ad || c.ad;   // ad ve iletişim aynen kalır
    const warns = CV.check(cv.data, cv.raw, c);
    out = c; renderTailor(arr(r.degisiklikler), warns); st('#tst', '');
    const cache = await store.get('cache', {});
    if(cache[j.key]){ cache[j.key].tailored = {cv:c, chg:arr(r.degisiklikler), warns, lang, at:Date.now()}; await store.set('cache', cache) }
  }catch(e){ st('#tst', esc(e.message || 'Bir sorun çıktı.'), e.code !== 'abort') }
  finally{ busy = false; tac = null; $('#tgo').disabled = false; $('#retry').disabled = false; $('#tstop').hidden = true }
}
function renderTailor(chg, warns){
  $('#tout').hidden = false;
  $('#chg').innerHTML = arr(chg).map(x => `<li>${esc(x)}</li>`).join('') || '<li class="mut">Değişiklik listesi gelmedi.</li>';
  $('#warns').innerHTML = arr(warns).map(w => `<div class="warnl">⚠ ${esc(w)}</div>`).join('');
  $('#tpv').innerHTML = CV.html(out);
}
$('#tgo').addEventListener('click', tailor);
$('#retry').addEventListener('click', tailor);
$('#pdf').addEventListener('click', () => {
  if(!out) return;
  try{ const name = CV.fileName(out, job); CV.download(CV.pdf(out), name); st('#pst', `İndirildi: ${esc(name)}. Başvurmadan önce bir kez göz at.`) }
  catch(e){ st('#pst', 'PDF oluşturulamadı: ' + esc(e.message), true) }
});

$('#pview').addEventListener('click', () => {
  if(!out) return;
  try{ CV.preview(CV.pdf(out)); st('#pst', 'PDF yeni sekmede açıldı. Beğenirsen buradan ya da o sekmeden indir.') }
  catch(e){ st('#pst', 'PDF oluşturulamadı: ' + esc(e.message), true) }
});

/* ---- başlat ---- */
chrome.tabs.onActivated.addListener(() => { misses = 2; manual = false; tick() });
chrome.tabs.onUpdated.addListener((id, info) => { if(info.url || info.status === 'complete'){ manual = false; tick() } });
$('#ver').textContent = 'v' + chrome.runtime.getManifest().version;
loadState().then(() => { tick(); renderHist(); setInterval(() => { if(document.visibilityState === 'visible') tick() }, 1500) });
}
