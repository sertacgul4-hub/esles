{
const {$, $$, esc, arr, chars, store, copy, ring, upper} = Esles;
const SITE = {linkedin:'LinkedIn', kariyer:'Kariyer.net', other:'Site', manual:'Elle yapıştırılan'};
const key = new URLSearchParams(location.search).get('key');
const col = p => p >= 70 ? 'var(--ok)' : p >= 50 ? 'var(--or)' : 'var(--bad)';
const date = t => new Date(t).toLocaleString('tr-TR', {day:'numeric', month:'long', hour:'2-digit', minute:'2-digit'});

async function list(){
  const cache = await store.get('cache', {});
  const items = Object.entries(cache).sort((a, b) => b[1].at - a[1].at);
  $('#title').textContent = 'Tüm karşılaştırmaların';
  $('#co').textContent = items.length ? `${items.length} ilan` : '';
  $('#meta').textContent = 'Bir ilana tıklayıp tam raporunu aç.';
  $('#main').innerHTML = items.length ? `<ul class="hist">${items.map(([k, v]) => { const p = Math.round(+v.result?.puan || 0); return `<li><a href="report.html?key=${encodeURIComponent(k)}"><span><b>${esc(upper(/^https?:\/\//.test(v.job.title || '') ? 'Bağlantı (ilan metni yok)' : (v.job.title || 'İlan')))}</b><span class="sm mut">${esc(upper(v.job.company || ''))}${v.job.company ? ' · ' : ''}${esc(SITE[v.job.site] || '')} · ${esc(date(v.at))}${v.tailored ? ' · CV uyarlandı' : ''}</span></span><span class="p" style="color:${col(p)}">${p}</span></a></li>` }).join('')}</ul>`
    : '<p class="mut">Henüz karşılaştırma yok. LinkedIn ya da Kariyer.net\'te bir ilan açıp Eşleş panelini kullan.</p>';
}

async function report(){
  const cache = await store.get('cache', {}), e = cache[key];
  if(!e){ $('#title').textContent = 'Rapor bulunamadı'; $('#main').innerHTML = '<p class="mut">Bu karşılaştırma silinmiş olabilir. <a href="report.html">Tüm karşılaştırmalara dön</a>.</p>'; return }
  const j = e.job, r = e.result, p = Math.max(0, Math.min(100, Math.round(+r.puan || 0)));
  document.title = `Eşleş · ${j.title || 'Rapor'}`;
  $('#title').textContent = upper(/^https?:\/\//.test(j.title || '') ? 'Bağlantı (ilan metni yok)' : (j.title || 'İlan'));
  $('#co').textContent = upper(j.company || '');
  $('#meta').innerHTML = [esc(SITE[j.site] || ''), esc(date(e.at)), /^https:\/\//.test(j.url || '') ? `<a href="${esc(j.url)}" target="_blank" rel="noopener">İlanı aç ↗</a>` : ''].filter(Boolean).join(' · ');
  const t = e.tailored, m = e.meta, sc = CV.score(r.gereksinimler);
  const DUR = {var:['Var', 'var(--ok)'], kismen:['Kısmen', 'var(--or)'], yok:['Yok', 'var(--bad)']};
  const reqTable = sc.rows.length ? `<div class="card" style="margin-top:18px" id="sartlar"><h3>İlanın şartları ve CV'ndeki karşılığı</h3><p class="sm mut" style="margin:-2px 0 10px">Eşleştirme kelimeye göre değil anlama göre yapılır: farklı kelimelerle yazılmış aynı deneyim ve başka sektördeki benzer iş de sayılır (benzer iş "kısmen"). Her eşleşme CV'ndeki bir ifadeye dayanır.</p>
    <div class="scroll"><table class="rt"><thead><tr><th>Şart ve ilandaki ifadesi</th><th>Tür</th><th>CV'nde</th><th>CV'ndeki karşılığı ve yorum</th><th>Katkı</th></tr></thead><tbody>
    ${sc.rows.map(x => `<tr><td><b>${esc(x.sart)}</b>${x.ilan_ifadesi ? `<span class="q">“${esc(x.ilan_ifadesi)}”</span>` : ''}</td><td>${x.tur === 'eleyici' ? '<b style="color:var(--bad)">Eleyici</b> ×3' : x.tur === 'zorunlu' ? '<b>Zorunlu</b> ×2' : 'Tercih ×1'}</td><td><b style="color:${DUR[x.durum][1]}">${DUR[x.durum][0]}</b></td><td>${x.kanit ? `<span class="q cv">“${esc(x.kanit)}”</span>` : ''}<span class="mut">${esc(x.yorum || (x.kanit ? '' : 'CV\'nde karşılığı bulunamadı.'))}</span></td><td>${(x.w * x.v).toLocaleString('tr-TR')} / ${x.w}</td></tr>`).join('')}
    </tbody></table></div>
    <p class="sm" style="margin:12px 0 0"><b>Hesaplanan = 100 × ${sc.got.toLocaleString('tr-TR')} / ${sc.tot} = ${sc.raw}</b> · Eleyici ve zorunlu şartların ${sc.zorOk}/${sc.zor.length}'i tam karşılanıyor.</p>
    ${sc.capped ? `<p class="sm" style="margin:6px 0 0;color:var(--bad)"><b>Eleyici şart karşılanmadığı için puan ${sc.CAP} ile sınırlandı:</b> ${sc.eleMiss.map(x => esc(x.sart)).join(', ')}. Bu şart olmadan rol yapılamayacağı için diğer şartlardaki uyum puanı yukarı çekemez.</p>` : ''}
    <p class="sm" style="margin:6px 0 0"><b>Sonuç puanı: ${sc.puan}</b></p></div>` : '';
  const how = `<section class="card" style="margin-top:18px" id="nasil"><h3>Nasıl karşılaştırıldı</h3>
    <ol class="how">
     <li><b>İlan sayfadan okundu.</b> ${esc(SITE[j.site] || 'Sayfa')} · başlık: "${esc(j.title || '—')}" · şirket: "${esc(j.company || '—')}"${j.place ? ` · konum: "${esc(j.place)}"` : ''} · ilan metni: ${(m?.jobLen || (j.text || '').length).toLocaleString('tr-TR')} karakter. Eşleş internette araştırma yapmaz; yalnızca açık sayfadaki ilanı okur.</li>
     <li><b>CV'nin metni eklendi.</b> ${m ? `${esc(m.cvFile || 'Kayıtlı CV')} · ${m.cvLen.toLocaleString('tr-TR')} karakter · ${esc(new Date(m.cvAt).toLocaleDateString('tr-TR'))} tarihli kayıt.` : 'Kayıtlı CV.'}</li>
     <li><b>Kurallarla birlikte yapay zekâya gönderildi.</b> ${m ? `${m.provider === 'claude' ? 'Claude' : 'Gemini'} · model: ${esc(m.model)} · yanıt süresi: ${(m.ms / 1000).toLocaleString('tr-TR', {maximumFractionDigits:1})} sn.` : ''} Yapay zekâ ilan metninin tamamından (aranan nitelikler ve sorumluluklar dahil) şartları tek tek çıkardı; her birini CV'nle kelimeye göre değil anlama göre eşleştirdi ve dayanağını yazdı.</li>
     <li><b>Puanı eklenti hesapladı.</b> Ağırlıklar: eleyici 3, zorunlu 2, tercih 1. Karşılık: CV'nde var 1, kısmen 0,5, yok 0. Puan = 100 × (ağırlık × karşılık toplamı) / (ağırlık toplamı). Rolün temelini oluşturan eleyici bir şart CV'nde hiç yoksa puan en fazla ${sc.CAP} olur.${sc.rows.length ? '' : ' Bu karşılaştırma eski bir sürümle yapıldığı için puanı yapay zekâ vermişti.'}</li>
    </ol>
    <details style="margin-top:12px"><summary>Okunan ilan metni</summary><pre class="pre" id="jt"></pre></details>
    <details style="margin-top:10px"><summary>Yapay zekâya verilen kurallar</summary><pre class="pre" id="rules"></pre></details>
    <details style="margin-top:10px"><summary>Yapay zekânın ham yanıtı</summary><pre class="pre" id="raw"></pre></details>
   </section>`;
  $('#main').innerHTML = `
   <div class="top2">
    <div class="scorebox">${ring(p, 130)}<p>${esc(r.karar || '')}</p></div>
    <div>${r.kritik ? `<div class="crit"><b>Dikkat:</b> ${esc(r.kritik)}</div>` : ''}
     <div class="card" style="margin-top:${r.kritik ? 12 : 0}px"><h3>İlanda olup CV'nde olmayanlar</h3>${arr(r.eksik_kelimeler).length ? `<div class="chips">${arr(r.eksik_kelimeler).map(k => `<span class="chip">${esc(k)}</span>`).join('')}</div>` : '<p class="mut sm">Önemli bir eksik anahtar kelime yok.</p>'}</div>
    </div>
   </div>
   ${''}<div class="cols">
    <div class="card"><h3><i class="dot" style="background:var(--ok)"></i>Olumlu yönler</h3><ul class="list">${arr(r.olumlu).map(x => `<li><b>${esc(x.baslik)}</b><span>${esc(x.kanit)}</span></li>`).join('') || '<li class="mut">—</li>'}</ul></div>
    <div class="card"><h3><i class="dot" style="background:var(--bad)"></i>Olumsuz yönler ve öneriler</h3><ul class="list">${arr(r.olumsuz).map(x => `<li><b>${esc(x.baslik)}</b><span>${esc(x.oneri)}</span></li>`).join('') || '<li class="mut">—</li>'}</ul></div>
   </div>
   <div class="card" style="margin-top:18px"><h3>Başvuru notu</h3><p class="note" id="note"></p><div class="row" style="margin-top:10px"><button class="btn ghost s" id="cp">Kopyala</button><span class="sm mut">${r.not ? chars(r.not) + ' karakter' : ''}</span></div></div>
   ${t ? `<div class="card cvwrap" style="margin-top:18px"><h3>Bu ilan için uyarladığın CV</h3><ul class="chg">${arr(t.chg).map(x => `<li>${esc(x)}</li>`).join('')}</ul>${arr(t.warns).map(w => `<div class="warnl">⚠ ${esc(w)}</div>`).join('')}<div class="row" style="margin:12px 0"><button class="btn ghost" id="pview">PDF'i önizle</button><button class="btn or" id="pdf">PDF indir</button></div>${CV.html(t.cv)}</div>`
       : `<p class="sm mut" style="margin-top:18px">Bu ilan için henüz CV uyarlamadın. Panelde "CV'mi bu ilana uyarla"ya basabilirsin.</p>`}
   ${reqTable}
   ${how}
   <div class="row" style="margin-top:18px"><button class="btn ghost s" id="del">Bu karşılaştırmayı sil</button></div>`;
  $('#jt').textContent = j.text || 'Bu karşılaştırma eski bir sürümle yapıldı; ilan metni saklanmamış.';
  $('#rules').textContent = CV.MATCH_RULES;
  let rawTxt = m?.raw || ''; try{ rawTxt = JSON.stringify(Esles.parseJSON(rawTxt), null, 2) }catch(x){}
  $('#raw').textContent = rawTxt || 'Bu karşılaştırma eski bir sürümle yapıldı; ham yanıt saklanmamış.';
  if(location.hash === '#nasil') setTimeout(() => $('#nasil').scrollIntoView({behavior:'smooth'}), 50);
  $('#del').addEventListener('click', async ev => { const b = ev.currentTarget; if(b.dataset.sure !== '1'){ b.dataset.sure = '1'; b.textContent = 'Emin misin? Tekrar bas'; return } const c = await store.get('cache', {}); delete c[key]; await store.set('cache', c); location.href = 'report.html' });
  $('#note').textContent = r.not || '—';
  $('#cp').addEventListener('click', ev => copy(r.not || '', ev.currentTarget));
  if(t) $('#pdf').addEventListener('click', () => CV.download(CV.pdf(t.cv), CV.fileName(t.cv, j)));
  if(t) $('#pview').addEventListener('click', () => CV.preview(CV.pdf(t.cv)));
}
key ? report() : list();
}
