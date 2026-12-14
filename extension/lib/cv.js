/* CV: dosya okuma, yapay zekâ komutları, kontrol, önizleme ve PDF. */
(() => {
const {esc, arr} = Esles;

/* ---- dosya okuma (yerel) ---- */
if(self.pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
async function readFile(f){
  const n = f.name.toLowerCase();
  if(n.endsWith('.pdf')){
    const pdf = await pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer()), isEvalSupported:false}).promise; const out = [];
    for(let i = 1; i <= pdf.numPages; i++){ const c = await (await pdf.getPage(i)).getTextContent(); out.push(c.items.map(x => x.str + (x.hasEOL ? '\n' : ' ')).join('')) }
    const t = out.join('\n\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    if(!t) throw new Error('Bu PDF taranmış bir görüntü gibi, içinden metin okunamadı. Word ya da metin olarak dene.');
    return t;
  }
  if(n.endsWith('.docx')) return (await mammoth.extractRawText({arrayBuffer:await f.arrayBuffer()})).value.trim();
  if(n.endsWith('.doc')) throw new Error('Eski .doc biçimi okunamıyor, .docx ya da PDF olarak kaydet.');
  return (await f.text()).trim();
}

/* ---- şema ---- */
const SCHEMA = `{"dil":"tr ya da en","ad":"","baslik":"","iletisim":{"eposta":"","telefon":"","konum":"","linkedin":"","web":""},"ozet":"","deneyim":[{"pozisyon":"","sirket":"","konum":"","baslangic":"","bitis":"","maddeler":[""]}],"egitim":[{"okul":"","bolum":"","derece":"","baslangic":"","bitis":""}],"yetenekler":[""],"sertifikalar":[{"ad":"","kurum":"","tarih":""}],"diller":[{"dil":"","seviye":""}],"diger":[{"baslik":"","maddeler":[""]}]}`;

const parsePrompt = raw => `Aşağıdaki CV metnini yapılandırılmış JSON'a çevir.

Kurallar:
- Yalnızca metinde yazanı kullan. Hiçbir bilgi ekleme, yorum yapma, tahmin etme. Boş olanı boş bırak.
- Madde ve cümleleri orijinal dilinde ve olduğu gibi koru; sadece satır bölünmelerini düzelt.
- Tarihleri metindeki gibi yaz (ör. "Eyl 2024", "2021"). Devam eden işler için "bitis" alanına metindeki ifadeyi yaz ya da boş bırak.
- Gönüllülük, projeler, ödüller gibi başka bölümleri "diger" altına koy.
- "dil": CV'nin dili ("tr" ya da "en").

Yalnızca şu JSON biçiminde yanıt ver:
${SCHEMA}

CV METNİ:
"""
${raw.slice(0, 20000)}
"""`;

const MATCH_RULES = `Sen deneyimli bir işe alım uzmanısın. Aşağıdaki İŞ İLANI ile ADAYIN CV'sini karşılaştır.

ADIMLAR:
1. ÖNCE KONTROL ET: "İŞ İLANI" bölümü gerçek bir iş ilanı metni değilse (yalnızca bir bağlantı, menü yazıları, birkaç kelime ya da alakasız bir sayfa) tahmin YAPMA; yalnızca {"ilan_yok":true} döndür.
2. İlanın adaydan beklediği her şartı ayrı ayrı çıkar (5-15 şart). İlanın tamamını oku: aranan nitelikler, sorumluluklar ("Key Responsibilities", "Görevler"), beklenen beceriler ve araçlar. Şirket tanıtımı şart değildir. Her şart için ilandaki ilgili ifadeyi "ilan_ifadesi" alanına kısa alıntı olarak yaz (en fazla 20 kelime, ilanın dilinde).
3. Her şartın türünü belirle:
   - "eleyici": rolün temelini oluşturan, olmadan işin yapılamayacağı şart. Ör. belirli bir sektör ya da ürün alanında uzmanlık (denim/tekstil ürün geliştirme, ilaç ruhsatlandırma), açıkça istenen minimum yıl + alan ("en az 8 yıl hazır giyimde"), yasal yeterlilik ya da lisans. En fazla 3 şart eleyici olabilir; genel beceriler (Excel, iletişim, ekip çalışması, raporlama) asla eleyici değildir.
   - "zorunlu": ilanın açıkça istediği diğer şartlar ("aranan nitelikler", "must", "required", "en az", "olmalı") ve temel sorumluluklar.
   - "tercih": "tercihen", "nice to have", "artı" gibi ifadeler.
4. ANLAMA GÖRE EŞLEŞTİR, kelimeye göre değil. CV'de aynı kelimenin geçmesi gerekmez:
   - Eş anlamlıları ve Türkçe-İngilizce karşılıkları aynı say (ör. "paydaş yönetimi" = "stakeholder management", "yol haritası" = "roadmap", "satış analizi" ≈ "gelir ve dönüşüm analizi").
   - Sonuçlardan çıkan becerileri say (ör. "aylık müşteri kazanımını 10 katına çıkardı" → büyüme ve veri odaklı karar verme deneyimi).
   - Başka sektörde ya da daha küçük ölçekte yapılmış aynı işi "kismen" say (aktarılabilir deneyim). Aynı alanda açıkça yapılmışsa "var".
   - Ama her eşleşme CV'deki somut bir ifadeye dayanmalı. Dayanağı olmayan varsayım yapma; sektöre ya da ürüne özgü bilgi (ör. kumaş, denim, ilaç mevzuatı) CV'de yoksa "yok" de.
   Her şart için: "durum" ("var", "kismen", "yok"); "kanit" (CV'deki ilgili ifade, kısa alıntı; "yok" ise boş); "yorum" (bu durumu neden verdiğini anlatan tek cümle, Türkçe).
5. Yalnızca ilan metninde ve CV'de gerçekten yazan bilgilere dayan. CV'de olmayan deneyim, araç, sayı ya da sertifika UYDURMA; ilanda yazmayan bir şartı ilana mal etme.
6. Özetle: "olumlu" (3-6 madde, kısa başlık + kanıt), "olumsuz" (2-5 madde, kısa başlık + dürüstçe yapılabilecek öneri), "eksik_kelimeler" (ilanda geçip CV'de geçmeyen anahtar kelimeler, en fazla 12), "kritik" (CV'de hiç karşılığı olmayan zorunlu şart varsa tek cümle, yoksa boş), "karar" (1-2 cümle), "not" (ilanın dilinde, en fazla 380 karakter, samimi başvuru notu), "ilan_dili" ("tr" ya da "en").
7. Puanı SEN hesaplama; eklenti şartlardan hesaplar (eleyici ×3, zorunlu ×2, tercih ×1; karşılanmayan eleyici şart puanı 39 ile sınırlar). Tüm açıklamalar Türkçe.

Yalnızca şu JSON biçiminde yanıt ver:
{"gereksinimler":[{"sart":"","ilan_ifadesi":"","tur":"zorunlu","durum":"var","kanit":"","yorum":""}],"karar":"","kritik":"","olumlu":[{"baslik":"","kanit":""}],"olumsuz":[{"baslik":"","oneri":""}],"eksik_kelimeler":[""],"not":"","ilan_dili":"tr"}`;

const matchPrompt = (job, cvText) => `${MATCH_RULES}

İŞ İLANI (${job.title || ''} · ${job.company || ''}):
"""
${String(job.text).slice(0, 15000)}
"""

CV:
"""
${String(cvText).slice(0, 15000)}
"""`;

/* ---- puan: şeffaf ve sabit formül ----
   ağırlık: eleyici 3, zorunlu 2, tercih 1 · karşılık: var 1, kısmen 0,5, yok 0
   puan = 100 × Σ(ağırlık × karşılık) / Σ(ağırlık)
   eleyici bir şart "yok" ise puan en fazla 39 olur (düşük uyum) */
const W = {eleyici:3, zorunlu:2, tercih:1}, V = {var:1, kismen:0.5, yok:0}, CAP = 39;
function score(reqs){
  const rows = arr(reqs).filter(x => x && x.sart).map(x => {
    const t = String(x.tur || '').toLowerCase(), tur = t.startsWith('e') ? 'eleyici' : t.startsWith('z') ? 'zorunlu' : 'tercih';
    const d = String(x.durum || '').toLowerCase(), durum = d.startsWith('v') ? 'var' : d.startsWith('k') ? 'kismen' : 'yok';
    return {...x, tur, durum, w:W[tur], v:V[durum]};
  });
  const tot = rows.reduce((a, x) => a + x.w, 0), got = rows.reduce((a, x) => a + x.w * x.v, 0);
  const raw = tot ? Math.round(100 * got / tot) : null;
  const ele = rows.filter(x => x.tur === 'eleyici'), eleMiss = ele.filter(x => x.durum === 'yok');
  const capped = raw != null && eleMiss.length > 0 && raw > CAP;
  const zor = rows.filter(x => x.tur !== 'tercih');
  return {rows, tot, got, raw, puan:capped ? CAP : raw, capped, CAP, ele, eleMiss,
    zor, zorOk:zor.filter(x => x.durum === 'var').length};
}
const tailorPrompt = (job, data, lang, extra) => `Adayın CV'sini aşağıdaki iş ilanına göre uyarla. Amaç: aynı gerçek bilgilerle, bu ilanı okuyan işe alımcıya en güçlü ve en ilgili hali göstermek. ATS (aday takip sistemleri) için ilanın anahtar kelimelerini, CV'de karşılığı olduğu yerde kullan.

KESİN KURALLAR (çiğnenemez):
- Yeni işveren, pozisyon, tarih, okul, derece, sertifika, araç, teknoloji, dil ya da SAYI EKLEME. CV'de olmayan hiçbir şeyi yazma.
- Rakamları, tarihleri, şirket ve okul adlarını değiştirme.
- Adayın yapmadığı bir şeyi yapmış gibi gösterme; ilandaki bir beceri CV'de yoksa onu ekleme.
- Ad ve iletişim bilgilerini aynen koru.

YAPABİLECEKLERİN:
- "baslik" ve "ozet"i bu role göre yeniden yaz (yalnızca CV'deki gerçeklerle; özet 2-4 cümle).
- Her deneyimdeki maddeleri ilana en ilgili olan önce gelecek şekilde sırala; ilanın diliyle, fiille başlayan, net cümlelerle yeniden yaz; ilgisiz maddeleri kısaltabilir ya da çıkarabilirsin (deneyimin kendisini çıkarma).
- "yetenekler"i ilana en ilgili olan önce gelecek şekilde sırala; CV'de geçen ama listede olmayan becerileri ekleyebilirsin.
- Hedef dil: ${lang === 'auto' ? 'ilanın dili' : lang === 'en' ? 'İngilizce' : 'Türkçe'}. Gerekirse her şeyi bu dile çevir (şirket ve okul adları hariç).
${extra ? `- Adayın ek isteği: ${extra}\n` : ''}
"degisiklikler": yaptığın en önemli 3-6 değişikliği Türkçe, kısa maddeler halinde yaz.

Yalnızca şu JSON biçiminde yanıt ver (cv alanı aşağıdaki şemayla aynı):
{"degisiklikler":[""],"cv":${SCHEMA}}

İŞ İLANI (${job.title || ''} · ${job.company || ''}):
"""
${String(job.text).slice(0, 12000)}
"""

ADAYIN CV'Sİ (JSON):
${JSON.stringify(data)}`;

/* ---- düzleştir ---- */
function cvToText(d){
  if(!d) return '';
  const L = [];
  L.push(d.ad, d.baslik, Object.values(d.iletisim || {}).filter(Boolean).join(' · '), '', d.ozet);
  arr(d.deneyim).forEach(x => { L.push('', `${x.pozisyon} — ${x.sirket}${x.konum ? ', ' + x.konum : ''} (${[x.baslangic, x.bitis].filter(Boolean).join(' – ')})`); arr(x.maddeler).forEach(m => L.push('• ' + m)) });
  if(arr(d.egitim).length){ L.push(''); arr(d.egitim).forEach(x => L.push(`${x.okul} — ${[x.derece, x.bolum].filter(Boolean).join(', ')} (${[x.baslangic, x.bitis].filter(Boolean).join(' – ')})`)) }
  if(arr(d.yetenekler).length) L.push('', 'Yetenekler: ' + arr(d.yetenekler).join(', '));
  if(arr(d.sertifikalar).length) L.push('', 'Sertifikalar: ' + arr(d.sertifikalar).map(s => [s.ad, s.kurum, s.tarih].filter(Boolean).join(', ')).join('; '));
  if(arr(d.diller).length) L.push('', 'Diller: ' + arr(d.diller).map(s => [s.dil, s.seviye].filter(Boolean).join(' ')).join(', '));
  arr(d.diger).forEach(g => { L.push('', g.baslik); arr(g.maddeler).forEach(m => L.push('• ' + m)) });
  return L.filter(x => x != null).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/* ---- dürüstlük kontrolü: yeni sayı / yeni şirket ---- */
const norm = s => String(s || '').toLocaleLowerCase('tr').replace(/\s+/g, ' ');
const nums = s => (String(s).match(/\d+(?:[.,]\d+)*/g) || []).map(n => n.replace(/[.,]/g, ''));
function check(orig, raw, out){
  const w = [], src = norm(raw + '\n' + cvToText(orig)), srcNums = new Set(nums(src));
  const newNums = [...new Set(nums(cvToText(out)).filter(n => !srcNums.has(n) && n.length > 0))];
  if(newNums.length) w.push(`CV'nde geçmeyen sayılar var: ${newNums.slice(0, 8).join(', ')}. PDF'i indirmeden önce kontrol et.`);
  const comps = new Set(arr(orig.deneyim).map(x => norm(x.sirket)));
  const extra = arr(out.deneyim).map(x => x.sirket).filter(s => s && !comps.has(norm(s)) && !src.includes(norm(s)));
  if(extra.length) w.push(`CV'nde olmayan işveren adı göründü: ${extra.join(', ')}.`);
  if(arr(out.deneyim).length < arr(orig.deneyim).length) w.push('Bir deneyim çıkarılmış görünüyor; gerekirse tekrar uyarla.');
  return w;
}

/* ---- etiketler ---- */
const LBL = {
  tr: {ozet:'Özet', deneyim:'Deneyim', egitim:'Eğitim', yetenekler:'Yetenekler', sertifikalar:'Sertifikalar', diller:'Diller', halen:'Halen'},
  en: {ozet:'Summary', deneyim:'Experience', egitim:'Education', yetenekler:'Skills', sertifikalar:'Certifications', diller:'Languages', halen:'Present'},
};
const lb = d => LBL[d?.dil === 'en' ? 'en' : 'tr'];
const dates = (a, b, l) => [a, b || (a ? l.halen : '')].filter(Boolean).join(' – ');
const contact = d => [d.iletisim?.eposta, d.iletisim?.telefon, d.iletisim?.konum, d.iletisim?.linkedin, d.iletisim?.web].filter(Boolean);


/* "Proje adı | bağlantı | tarih: madde" biçiminde, aynı başlığı tekrarlayan maddeleri
   tek alt başlık altında topla (yalnızca görünüm; yapay zekâya giden veriyi değiştirmez). */
const DATEISH = /(19|20)\d{2}|present|halen|günümüz|devam/i;
function groupItems(items){
  const split = m => { const s = String(m || ''), i = s.indexOf(': '); return i >= 8 && i <= 200 ? [s.slice(0, i).trim(), s.slice(i + 2).trim()] : [null, s] };
  const rows = arr(items).filter(Boolean).map(split);
  const count = {}; rows.forEach(([p]) => { if(p) count[p] = (count[p] || 0) + 1 });
  const out = [];
  rows.forEach(([p, rest], i) => {
    const key = p && count[p] > 1 ? p : null;
    const last = out[out.length - 1];
    if(key && last && last.key === key) last.items.push(rest);
    else out.push(key ? {key, items:[rest]} : {key:null, items:[rows[i][0] ? rows[i][0] + ': ' + rest : rest]});
  });
  return out.map(g => {
    if(!g.key) return g;
    const parts = g.key.split(/\s+\|\s+/); const date = parts.length > 1 && DATEISH.test(parts[parts.length - 1]) ? parts.pop() : '';
    return {...g, name:parts.shift(), meta:parts.join(' · '), date};
  });
}

/* ---- HTML önizleme (PDF ile aynı düzen) ---- */
function html(d){
  const l = lb(d);
  const sec = (t, body) => body ? `<section><h4>${esc(t)}</h4>${body}</section>` : '';
  return `<div class="cvdoc">
   <h2>${esc(d.ad)}</h2>${d.baslik ? `<p class="cv-t">${esc(d.baslik)}</p>` : ''}<p class="cv-c">${contact(d).map(esc).join(' · ')}</p>
   ${sec(l.ozet, d.ozet ? `<p>${esc(d.ozet)}</p>` : '')}
   ${sec(l.deneyim, arr(d.deneyim).map(x => `<div class="cv-e"><div class="cv-r"><b>${esc(x.pozisyon)}</b><span>${esc(dates(x.baslangic, x.bitis, l))}</span></div><p class="cv-s">${esc([x.sirket, x.konum].filter(Boolean).join(' · '))}</p><ul>${arr(x.maddeler).map(m => `<li>${esc(m)}</li>`).join('')}</ul></div>`).join(''))}
   ${sec(l.egitim, arr(d.egitim).map(x => `<div class="cv-e"><div class="cv-r"><b>${esc(x.okul)}</b><span>${esc(dates(x.baslangic, x.bitis, l))}</span></div><p class="cv-s">${esc([x.derece, x.bolum].filter(Boolean).join(', '))}</p></div>`).join(''))}
   ${sec(l.yetenekler, arr(d.yetenekler).length ? `<p>${arr(d.yetenekler).map(esc).join(' · ')}</p>` : '')}
   ${sec(l.sertifikalar, arr(d.sertifikalar).length ? `<ul>${arr(d.sertifikalar).map(s => `<li>${esc([s.ad, s.kurum, s.tarih].filter(Boolean).join(' · '))}</li>`).join('')}</ul>` : '')}
   ${sec(l.diller, arr(d.diller).length ? `<p>${arr(d.diller).map(s => esc([s.dil, s.seviye].filter(Boolean).join(': '))).join(' · ')}</p>` : '')}
   ${arr(d.diger).map(g => sec(g.baslik, groupItems(g.maddeler).map(x => x.key
      ? `<div class="cv-e"><div class="cv-r"><b>${esc(x.name)}</b><span>${esc(x.date)}</span></div>${x.meta ? `<p class="cv-s">${esc(x.meta)}</p>` : ''}<ul>${x.items.map(m => `<li>${esc(m)}</li>`).join('')}</ul></div>`
      : `<ul>${x.items.map(m => `<li>${esc(m)}</li>`).join('')}</ul>`).join(''))).join('')}
  </div>`;
}

/* ---- PDF (metin tabanlı, ATS uyumlu) ---- */
function pdf(d){
  const {jsPDF} = self.jspdf;
  const doc = new jsPDF({unit:'pt', format:'a4', compress:true});
  doc.addFileToVFS('Inter-Regular.ttf', EslesFonts.regular); doc.addFont('Inter-Regular.ttf', 'Inter', 'normal');
  doc.addFileToVFS('Inter-Bold.ttf', EslesFonts.bold); doc.addFont('Inter-Bold.ttf', 'Inter', 'bold');
  doc.setProperties({title:`${d.ad || 'CV'}${d.baslik ? ' — ' + d.baslik : ''}`, author:d.ad || '', creator:'Eşleş'});
  const W = 595.28, H = 841.89, M = 50, CW = W - 2 * M, l = lb(d);
  const INK = [16, 34, 58], MUT = [88, 104, 122], ACC = [31, 95, 139];
  let y = M;
  const font = (sz, st = 'normal', col = INK) => { doc.setFont('Inter', st); doc.setFontSize(sz); doc.setTextColor(...col) };
  const need = h => { if(y + h > H - M){ doc.addPage(); y = M } };
  const para = (t, sz = 9.8, st = 'normal', col = INK, x = M, w = CW, lh = 1.42) => {
    if(!t) return; font(sz, st, col);
    for(const line of doc.splitTextToSize(String(t), w)){ need(sz * lh); doc.text(line, x, y + sz); y += sz * lh }
  };
  const bullets = items => arr(items).filter(Boolean).forEach(m => {
    font(9.8); const lines = doc.splitTextToSize(String(m), CW - 12);
    lines.forEach((line, i) => { need(9.8 * 1.42); if(i === 0) doc.text('•', M + 1, y + 9.8); doc.text(line, M + 12, y + 9.8); y += 9.8 * 1.42 });
    y += 1.5;
  });
  const head = t => { need(34); y += 10; font(10.5, 'bold', ACC); doc.text(t.toLocaleUpperCase(d.dil === 'en' ? 'en' : 'tr'), M, y + 10.5); y += 15; doc.setDrawColor(...ACC); doc.setLineWidth(.6); doc.line(M, y, M + CW, y); y += 7 };
  const row = (left, right) => {
    font(10.4, 'bold'); const rw = right ? (font(9, 'normal', MUT), doc.getTextWidth(right)) : 0;
    font(10.4, 'bold'); const lines = doc.splitTextToSize(String(left || ''), CW - rw - 14);
    need(15); doc.text(lines[0] || '', M, y + 10.4); if(right){ font(9, 'normal', MUT); doc.text(right, M + CW, y + 10.4, {align:'right'}) }
    y += 14.5; lines.slice(1).forEach(s => { font(10.4, 'bold'); need(14.5); doc.text(s, M, y + 10.4); y += 14.5 });
  };

  font(21, 'bold'); doc.text(String(d.ad || ''), M, y + 21); y += 28;
  if(d.baslik) para(d.baslik, 11.5, 'normal', ACC);
  const c = contact(d).join('  ·  '); if(c) para(c, 9, 'normal', MUT);
  if(d.ozet){ head(l.ozet); para(d.ozet) }
  if(arr(d.deneyim).length){ head(l.deneyim); arr(d.deneyim).forEach((x, i) => { if(i) y += 6; need(40); row(x.pozisyon, dates(x.baslangic, x.bitis, l)); para([x.sirket, x.konum].filter(Boolean).join(' · '), 9.4, 'normal', MUT); y += 2; bullets(x.maddeler) }) }
  if(arr(d.egitim).length){ head(l.egitim); arr(d.egitim).forEach(x => { need(30); row(x.okul, dates(x.baslangic, x.bitis, l)); para([x.derece, x.bolum].filter(Boolean).join(', '), 9.4, 'normal', MUT); y += 3 }) }
  if(arr(d.yetenekler).length){ head(l.yetenekler); para(arr(d.yetenekler).join('  ·  ')) }
  if(arr(d.sertifikalar).length){ head(l.sertifikalar); bullets(arr(d.sertifikalar).map(s => [s.ad, s.kurum, s.tarih].filter(Boolean).join(' · '))) }
  if(arr(d.diller).length){ head(l.diller); para(arr(d.diller).map(s => [s.dil, s.seviye].filter(Boolean).join(': ')).join('  ·  ')) }
  arr(d.diger).forEach(g => { if(g.baslik && arr(g.maddeler).length){ head(g.baslik); groupItems(g.maddeler).forEach((x, i) => {
    if(!x.key){ bullets(x.items); return }
    if(i) y += 6; need(40); row(x.name, x.date); if(x.meta) para(x.meta, 9.4, 'normal', MUT); y += 2; bullets(x.items);
  }) } });
  return doc.output('blob');
}

function fileName(d, job){
  const clean = s => String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').replace(/İ/g, 'I').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40);
  return [clean(d.ad) || 'CV', 'CV', clean(job?.company)].filter(Boolean).join('_') + '.pdf';
}
function download(blob, name){
  const u = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
}

// PDF'i indirmeden önce Chrome'un PDF görüntüleyicisinde yeni sekmede aç
function preview(blob){
  const u = URL.createObjectURL(blob);
  if(self.chrome?.tabs?.create) chrome.tabs.create({url:u}); else window.open(u, '_blank');
  setTimeout(() => URL.revokeObjectURL(u), 10 * 60 * 1000);
}

self.CV = {readFile, parsePrompt, matchPrompt, MATCH_RULES, score, tailorPrompt, cvToText, check, html, pdf, fileName, download, preview};
})();
