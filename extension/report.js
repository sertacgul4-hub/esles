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
  const t = e.tailored;
  $('#main').innerHTML = `
   <div class="top2">
    <div class="scorebox">${ring(p, 130)}<p>${esc(r.karar || '')}</p></div>
    <div>${r.kritik ? `<div class="crit"><b>Dikkat:</b> ${esc(r.kritik)}</div>` : ''}
     <div class="card" style="margin-top:${r.kritik ? 12 : 0}px"><h3>İlanda olup CV'nde olmayanlar</h3>${arr(r.eksik_kelimeler).length ? `<div class="chips">${arr(r.eksik_kelimeler).map(k => `<span class="chip">${esc(k)}</span>`).join('')}</div>` : '<p class="mut sm">Önemli bir eksik anahtar kelime yok.</p>'}</div>
    </div>
   </div>
   <div class="cols">
    <div class="card"><h3><i class="dot" style="background:var(--ok)"></i>Olumlu yönler</h3><ul class="list">${arr(r.olumlu).map(x => `<li><b>${esc(x.baslik)}</b><span>${esc(x.kanit)}</span></li>`).join('') || '<li class="mut">—</li>'}</ul></div>
    <div class="card"><h3><i class="dot" style="background:var(--bad)"></i>Olumsuz yönler ve öneriler</h3><ul class="list">${arr(r.olumsuz).map(x => `<li><b>${esc(x.baslik)}</b><span>${esc(x.oneri)}</span></li>`).join('') || '<li class="mut">—</li>'}</ul></div>
   </div>
   <div class="card" style="margin-top:18px"><h3>Başvuru notu</h3><p class="note" id="note"></p><div class="row" style="margin-top:10px"><button class="btn ghost s" id="cp">Kopyala</button><span class="sm mut">${r.not ? chars(r.not) + ' karakter' : ''}</span></div></div>
   ${t ? `<div class="card cvwrap" style="margin-top:18px"><h3>Bu ilan için uyarladığın CV</h3><ul class="chg">${arr(t.chg).map(x => `<li>${esc(x)}</li>`).join('')}</ul>${arr(t.warns).map(w => `<div class="warnl">⚠ ${esc(w)}</div>`).join('')}<div class="row" style="margin:12px 0"><button class="btn or" id="pdf">PDF indir</button></div>${CV.html(t.cv)}</div>`
       : `<p class="sm mut" style="margin-top:18px">Bu ilan için henüz CV uyarlamadın. Panelde "CV'mi bu ilana uyarla"ya basabilirsin.</p>`}
   <div class="card" style="margin-top:18px"><details><summary>Karşılaştırmada kullanılan ilan metni${j.text ? ` (${j.text.length} karakter)` : ''}</summary><p class="sm mut" style="margin:10px 0 6px">Eşleş bu metni sayfadan okudu ve CV'nle birlikte yapay zekâya gönderdi. Başka bir kaynağa bakmaz, internette araştırma yapmaz.</p><pre id="jt" style="white-space:pre-wrap;font:inherit;font-size:14px;background:var(--bg);border-radius:10px;padding:12px;margin:0;max-height:420px;overflow:auto"></pre></details></div>
   <div class="row" style="margin-top:18px"><button class="btn ghost s" id="del">Bu karşılaştırmayı sil</button></div>`;
  $('#jt').textContent = j.text || 'Bu karşılaştırma eski bir sürümle yapıldı; ilan metni saklanmamış.';
  $('#del').addEventListener('click', async ev => { const b = ev.currentTarget; if(b.dataset.sure !== '1'){ b.dataset.sure = '1'; b.textContent = 'Emin misin? Tekrar bas'; return } const c = await store.get('cache', {}); delete c[key]; await store.set('cache', c); location.href = 'report.html' });
  $('#note').textContent = r.not || '—';
  $('#cp').addEventListener('click', ev => copy(r.not || '', ev.currentTarget));
  if(t) $('#pdf').addEventListener('click', () => CV.download(CV.pdf(t.cv), CV.fileName(t.cv, j)));
}
key ? report() : list();
}
