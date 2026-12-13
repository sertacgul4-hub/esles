{
const {$, $$, esc, store, cfg, saveCfg, hasKey, ai, DEF} = Esles;
let prov = 'gemini';

/* ---- 1. anahtar ---- */
function paintProv(){ $$('#prov button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === prov)); $$('[data-p]').forEach(f => f.hidden = f.dataset.p !== prov) }
async function loadKey(){
  const c = await cfg(); prov = c.provider;
  $('#gk').value = c.geminiKey; $('#ck').value = c.claudeKey; $('#gm').value = c.geminiModel; $('#cm').value = c.claudeModel; $('#auto').checked = c.auto !== false;
  paintProv(); $('#n1').classList.toggle('ok', hasKey(c)); $('#n1').textContent = hasKey(c) ? '✓' : '1';
}
$$('#prov button').forEach(b => b.addEventListener('click', () => { prov = b.dataset.v; paintProv() }));
$('#ksave').addEventListener('click', async () => {
  const s = $('#kst'), old = await cfg();
  const c = {...old, provider:prov, geminiKey:$('#gk').value.trim(), claudeKey:$('#ck').value.trim(), geminiModel:$('#gm').value.trim() || DEF.geminiModel, claudeModel:$('#cm').value.trim() || DEF.claudeModel};
  if(!hasKey(c)){ s.className = 'status err'; s.textContent = 'Anahtar alanı boş.'; return }
  s.className = 'status'; s.innerHTML = '<span class="spin"></span>Deneniyor…';
  try{ await ai.call('Yalnızca şu JSON ile yanıt ver: {"ok":true}', {maxTokens:200, c}); await saveCfg(c); s.textContent = 'Bağlantı çalışıyor, kaydedildi.'; loadKey() }
  catch(e){ s.className = 'status err'; s.textContent = e.message; if(e.code !== 'key') await saveCfg(c) }
});
$('#auto').addEventListener('change', async () => { const c = await cfg(); c.auto = $('#auto').checked; await saveCfg(c) });

/* ---- 2. CV ---- */
let fileName = '';
async function showSaved(){
  const cv = await store.get('cv');
  const has = !!(cv && cv.data);
  $('#saved').hidden = !has; $('#up').hidden = has; $('#edit').hidden = !has && !$('#raw').value; $('#parserow').hidden = $('#edit').hidden;
  $('#n2').classList.toggle('ok', has); $('#n2').textContent = has ? '✓' : '2';
  if(has){
    $('#savedtx').innerHTML = `<b>${esc(cv.data.ad || 'CV')}</b> · ${esc(cv.file || 'metin')} · ${new Date(cv.at).toLocaleDateString('tr-TR')}`;
    $('#raw').value = cv.raw; $('#pv').innerHTML = CV.html(cv.data); $('#edit').hidden = false; $('#parserow').hidden = false; $('#parse').textContent = 'Yeniden çözümle ve kaydet';
  }
}
async function takeFile(f){
  const s = $('#fst'); s.textContent = f.name + ' okunuyor…';
  try{ const t = await CV.readFile(f); fileName = f.name; $('#raw').value = t; s.textContent = `${f.name} okundu · ${Esles.words(t)} kelime`; $('#edit').hidden = false; $('#parserow').hidden = false; $('#parse').focus() }
  catch(e){ s.textContent = e.message || 'Dosya okunamadı.' }
}
$('#file').addEventListener('change', e => { const f = e.target.files[0]; if(f) takeFile(f); e.target.value = '' });
const drop = $('#drop');
drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('on') });
drop.addEventListener('dragleave', () => drop.classList.remove('on'));
drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('on'); const f = e.dataTransfer.files[0]; if(f) takeFile(f) });
$('#redo').addEventListener('click', () => { $('#up').hidden = false; $('#saved').hidden = true; $('#file').click() });
$('#parse').addEventListener('click', async () => {
  const raw = $('#raw').value.trim(), s = $('#cst');
  if(raw.length < 150){ s.className = 'status err'; s.textContent = 'CV metni çok kısa görünüyor.'; return }
  if(!hasKey(await cfg())){ s.className = 'status err'; s.textContent = 'Önce 1. adımda anahtarını kaydet.'; $('#s1').scrollIntoView({behavior:'smooth'}); return }
  s.className = 'status'; s.innerHTML = '<span class="spin"></span>CV çözümleniyor…'; $('#parse').disabled = true;
  try{
    const data = await ai.json(CV.parsePrompt(raw), {maxTokens:8000});
    if(!data || !data.ad && !(data.deneyim || []).length) throw new ai.AIError('CV çözümlenemedi, metni kontrol edip tekrar dene.');
    const old = await store.get('cv');
    await store.set('cv', {raw, data, file:fileName || old?.file || 'metin', at:Date.now()});
    await store.set('cache', {});  // eski karşılaştırmalar yeni CV'ye göre değil
    s.textContent = 'CV kaydedildi. Artık bir ilan açıp Eşleş simgesine tıklayabilirsin.'; showSaved();
  }catch(e){ s.className = 'status err'; s.textContent = e.message || 'Bir sorun çıktı.' }
  finally{ $('#parse').disabled = false }
});
$('#dlorig').addEventListener('click', async () => { const cv = await store.get('cv'); if(cv?.data) CV.download(CV.pdf(cv.data), CV.fileName(cv.data)) });

/* ---- 3. izinler ve veriler ---- */
const ALL = {origins:['https://*/*']};
async function paintPerm(){ const has = await chrome.permissions.contains(ALL); $('#perm').textContent = has ? 'Diğer sitelerde çalışma iznini kaldır' : 'Diğer iş sitelerinde de çalışsın'; $('#permst').textContent = has ? 'Açık: Eşleş açtığın her sitedeki ilanı okuyabilir.' : 'Şu an yalnızca LinkedIn ve Kariyer.net.' }
$('#perm').addEventListener('click', async () => { const has = await chrome.permissions.contains(ALL); try{ has ? await chrome.permissions.remove(ALL) : await chrome.permissions.request(ALL) }catch(e){} paintPerm() });
$('#wipe').addEventListener('click', async () => {
  if($('#wipe').dataset.sure !== '1'){ $('#wipe').dataset.sure = '1'; $('#wipe').textContent = 'Emin misin? Tekrar bas'; return }
  await chrome.storage.local.clear(); $('#wipest').textContent = 'Anahtar, CV ve geçmiş silindi.'; $('#wipe').dataset.sure = ''; $('#wipe').textContent = 'Tüm verilerimi sil';
  $('#raw').value = ''; loadKey(); showSaved();
});

chrome.storage.onChanged.addListener(async ch => { if(ch.ai){ const c = await cfg(); $('#n1').classList.toggle('ok', hasKey(c)); $('#n1').textContent = hasKey(c) ? '✓' : '1' } });
loadKey(); showSaved(); paintPerm();
if(location.hash === '#cv') $('#s2').scrollIntoView();
}
