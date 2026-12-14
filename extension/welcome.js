{
const {$, $$, esc, arr, store, cfg, saveCfg, hasKey, ai, DEF, pname} = Esles;
let prov = 'gemini';
const st = (sel, t, err) => { const e = $(sel); e.className = 'status' + (err ? ' err' : ''); e.textContent = t };

/* ---------- 1. anahtar ---------- */
function paintProv(){ $$('#prov button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === prov)); $$('[data-p]').forEach(f => f.hidden = f.dataset.p !== prov) }
async function loadKey(showForm){
  const c = await cfg(), ok = hasKey(c); prov = c.provider;
  $('#gk').value = c.geminiKey; $('#ck').value = c.claudeKey; setSel('#gm', c.geminiModel || DEF.geminiModel); setSel('#cm', c.claudeModel || DEF.claudeModel); $('#auto').checked = c.auto !== false;
  paintProv();
  $('#n1').classList.toggle('ok', ok); $('#n1').textContent = ok ? '✓' : '1';
  $('#kdonetx').textContent = `${pname(c.provider)} anahtarın kayıtlı`;
  $('#kdone').hidden = !ok || showForm; $('#kform').hidden = ok && !showForm; $('#kcancel').hidden = !ok;
}
$$('#prov button').forEach(b => b.addEventListener('click', () => { prov = b.dataset.v; paintProv() }));
$('#kchange').addEventListener('click', () => { loadKey(true); $('#kst').textContent = '' });
$('#kcancel').addEventListener('click', () => loadKey(false));
$('#ksave').addEventListener('click', async () => {
  const old = await cfg(), btn = $('#ksave');
  const c = {...old, provider:prov, geminiKey:$('#gk').value.trim(), claudeKey:$('#ck').value.trim(), geminiModel:$('#gm').value.trim() || DEF.geminiModel, claudeModel:$('#cm').value.trim() || DEF.claudeModel};
  if(!hasKey(c)){ st('#kst', 'Önce anahtarını yapıştır.', true); return }
  btn.disabled = true; st('#kst', 'Anahtar deneniyor…');
  const onRetry = (n, who) => st('#kst', `${who} şu an yoğun, tekrar deniyorum (${n}. deneme)…`);
  try{ await ai.call('Yalnızca şu JSON ile yanıt ver: {"ok":true}', {maxTokens:200, c, onRetry}); await saveCfg(c); st('#kst', ''); loadKey(false) }
  catch(e){ st('#kst', e.code === 'key' ? 'Bu anahtar çalışmadı. Doğru kopyaladığından emin ol.' : e.message, true); if(e.code !== 'key') await saveCfg(c) }
  finally{ btn.disabled = false }
});
$('#auto').addEventListener('change', async () => { const c = await cfg(); c.auto = $('#auto').checked; await saveCfg(c) });

/* ---------- 2. CV ---------- */
let fileName = '', ac = null, timer = null;
const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toLocaleUpperCase('tr');
async function showCV(){
  const cv = await store.get('cv'), has = !!(cv && cv.data);
  $('#n2').classList.toggle('ok', has); $('#n2').textContent = has ? '✓' : '2';
  $('#saved').hidden = !has; $('#up').hidden = has;
  if(!has) return;
  const d = cv.data;
  $('#av').textContent = initials(d.ad);
  $('#cvname').textContent = d.ad || 'CV';
  $('#cvtitle').textContent = [d.baslik, cv.file].filter(Boolean).join(' · ');
  const n = (a, t) => arr(a).length ? `<span class="chip">${arr(a).length} ${t}</span>` : '';
  $('#facts').innerHTML = n(d.deneyim, 'deneyim') + n(d.egitim, 'eğitim') + n(d.yetenekler, 'yetenek') + n(d.sertifikalar, 'sertifika') + n(d.diller, 'dil') + `<span class="chip">${esc(new Date(cv.at).toLocaleDateString('tr-TR'))} tarihli</span>`;
  $('#raw').value = cv.raw; $('#pv').innerHTML = CV.html(d);
}
function waitOn(step){
  $('#wait').hidden = false; $('#up').hidden = true; $('#saved').hidden = true;
  $$('#ws li').forEach(li => { const i = +li.dataset.s; li.className = i < step ? 'ok' : i === step ? 'on' : '' });
}
function waitOff(){ $('#wait').hidden = true; clearInterval(timer); timer = null }
function tickTime(){
  const t0 = Date.now(); clearInterval(timer);
  timer = setInterval(() => { const s = Math.round((Date.now() - t0) / 1000); $('#wt').textContent = s < 45 ? `Geçen süre: ${s} sn. Bu işlem genelde 15–40 saniye sürer.` : `Geçen süre: ${s} sn. Biraz uzun sürdü, yapay zekâ yoğun olabilir.` }, 1000);
}
async function restore(){ waitOff(); await showCV(); if(!(await store.get('cv'))) $('#up').hidden = false }
async function save(raw){
  if(raw.length < 150){ await restore(); st('#cst', 'CV metni çok kısa görünüyor. Başka bir dosya dene.', true); return }
  if(!hasKey(await cfg())){ await restore(); st('#cst', 'Önce 1. adımda anahtarını kaydet, sonra CV\'ni yükle.', true); $('#s1').scrollIntoView({behavior:'smooth'}); return }
  ac = new AbortController(); waitOn(1); if(!timer) tickTime(); st('#cst', '');
  try{
    const data = await ai.json(CV.parsePrompt(raw), {maxTokens:8000, signal:ac.signal, onRetry:(n, who) => st('#cst', `${who} şu an yoğun, tekrar deniyorum (${n}. deneme)…`)});
    if(!data || !data.ad && !arr(data.deneyim).length) throw new ai.AIError('CV okunamadı. Başka bir dosya dene ya da metni düzeltip tekrar kaydet.');
    waitOn(2);
    const old = await store.get('cv');
    await store.set('cv', {raw, data, file:fileName || old?.file || 'metin', at:Date.now()});
    await store.set('cache', {});   // eski karşılaştırmalar yeni CV'ye göre değil
    await restore();
    st('#cst', 'CV\'n kaydedildi. Artık bir ilan açıp Eşleş simgesine tıklayabilirsin.');
  }catch(e){
    await restore();
    st('#cst', e.code === 'abort' ? 'Vazgeçildi.' : (e.message || 'Bir sorun çıktı, tekrar dene.'), e.code !== 'abort');
  }finally{ ac = null }
}
async function takeFile(f){
  fileName = f.name; waitOn(0); tickTime(); st('#cst', '');
  try{ const t = await CV.readFile(f); $('#raw').value = t; await save(t) }
  catch(e){ await restore(); st('#cst', e.message || 'Dosya okunamadı.', true) }
}
['#file', '#file2'].forEach(id => $(id).addEventListener('change', e => { const f = e.target.files[0]; if(f) takeFile(f); e.target.value = '' }));
const drop = $('#drop');
drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('on') });
drop.addEventListener('dragleave', () => drop.classList.remove('on'));
drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('on'); const f = e.dataTransfer.files[0]; if(f) takeFile(f) });
$('#wcancel').addEventListener('click', () => ac?.abort());
$('#parse').addEventListener('click', () => { fileName = ''; tickTime(); save($('#raw').value.trim()) });
$('#bprev').addEventListener('click', () => { const pv = $('#pv'); pv.hidden = !pv.hidden; $('#bprev span').textContent = pv.hidden ? 'Önizle' : 'Önizlemeyi kapat' });
$('#dlorig').addEventListener('click', async () => { const cv = await store.get('cv'); if(cv?.data) CV.download(CV.pdf(cv.data), CV.fileName(cv.data)) });

/* ---------- 3. izinler ve veriler ---------- */
const ALL = {origins:['https://*/*']};
async function paintPerm(){ const has = await chrome.permissions.contains(ALL); $('#perm span').textContent = has ? 'Yalnızca LinkedIn ve Kariyer.net' : 'Tüm iş sitelerinde çalış'; $('#permst').textContent = has ? 'Şu an açtığın her sitedeki ilanı okuyabilir.' : 'Şu an yalnızca LinkedIn ve Kariyer.net.' }
$('#perm').addEventListener('click', async () => { const has = await chrome.permissions.contains(ALL); try{ has ? await chrome.permissions.remove(ALL) : await chrome.permissions.request(ALL) }catch(e){} paintPerm() });
$('#wipe').addEventListener('click', async () => {
  const b = $('#wipe');
  if(b.dataset.sure !== '1'){ b.dataset.sure = '1'; $('#wipe span').textContent = 'Emin misin? Tekrar bas'; return }
  await chrome.storage.local.clear(); b.dataset.sure = ''; $('#wipe span').textContent = 'Verilerimi sil';
  $('#wipest').textContent = 'Anahtar, CV ve geçmiş silindi.'; $('#raw').value = ''; loadKey(false); showCV();
});

chrome.storage.onChanged.addListener(ch => { if(ch.ai && $('#kform').hidden) loadKey(false) });
loadKey(false); showCV(); paintPerm();
if(location.hash === '#cv') $('#s2').scrollIntoView();

// listede olmayan eski/özel bir model adı kayıtlıysa onu da seçenek olarak göster
function setSel(sel, v){ const s = $(sel); if(![...s.options].some(o => o.value === v)){ const o = document.createElement('option'); o.value = o.textContent = v; s.append(o) } s.value = v }
}
