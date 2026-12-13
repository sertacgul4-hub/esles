/* Sekmedeki iş ilanını okur. chrome.scripting.executeScript({func: eslesExtract}) ile sayfada çalışır;
   bu yüzden kendi içinde bağımsızdır (dışarıdaki hiçbir şeye başvurmaz). */
function eslesExtract(){
  const clean = s => String(s || '').replace(/ /g, ' ').replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  const txt = el => el ? clean(el.innerText || el.textContent) : '';
  const first = (sels, root = document) => { for(const s of sels){ const e = root.querySelector(s); if(e && txt(e)) return e } return null };
  const firstLine = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean)[0] || '';
  const visible = el => !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
  const low = s => String(s || '').replace(/İ/g, 'i').replace(/I/g, 'i').toLowerCase().replace(/ı/g, 'i').replace(/\u0307/g, '').trim();
  const htmlToText = h => { const d = document.createElement('div'); d.innerHTML = String(h || '').replace(/<\/(p|li|div|h\d)>|<br\s*\/?>/gi, '$&\n'); return clean(d.textContent) };

  // "İş ilanı hakkında" gibi bir başlığı bul, onu içeren yeterince büyük kutuyu döndür
  const headingBlock = re => {
    const cands = [...document.querySelectorAll('h1,h2,h3,h4,h5,strong,span,div,p')].filter(e => e.children.length <= 2 && re.test(low(e.textContent)) && visible(e));
    for(const h of cands){ let p = h.parentElement; for(let i = 0; p && i < 6; i++, p = p.parentElement){ const t = txt(p); if(t.length > 300) return p } }
    return null;
  };
  // Bilinmeyen sitelerde: bağlantı oranı düşük en dolu metin kutusu
  const densest = () => {
    let best = null, score = 0;
    for(const el of document.querySelectorAll('main,article,section,div')){
      if(!visible(el)) continue;
      const t = txt(el); if(t.length < 500 || t.length > 16000) continue;
      const linkLen = [...el.querySelectorAll('a')].reduce((a, x) => a + (x.textContent || '').length, 0);
      const s = t.length - 3 * linkLen - 0.2 * el.querySelectorAll('*').length;
      if(s > score){ score = s; best = el }
    }
    return best;
  };

  const url = location.href, host = location.hostname;
  let site = 'other', key = url.split('#')[0], title = '', company = '', place = '', text = '';

  // schema.org JobPosting (birçok iş sitesi ve LinkedIn'in herkese açık sayfaları)
  let ld = null;
  for(const s of document.querySelectorAll('script[type="application/ld+json"]')){
    try{ const j = JSON.parse(s.textContent); const list = [].concat(j['@graph'] || j); const f = list.find(x => x && [].concat(x['@type']).includes('JobPosting')); if(f){ ld = f; break } }catch(e){}
  }

  if(/(^|\.)linkedin\.com$/.test(host)){
    site = 'linkedin';
    const u = new URL(url), id = u.searchParams.get('currentJobId') || (u.pathname.match(/\/jobs\/view\/(?:[^/]*?-)?(\d{6,})/) || [])[1];
    if(id) key = 'linkedin:' + id;
    // 2026 arayüzü: "İş ilanı hakkında" başlığının bulunduğu ilan paneli
    const about = [...document.querySelectorAll('h1,h2,h3')].find(e => /^(iş ilani hakkinda|about the job)$/.test(low(e.textContent)) && visible(e));
    if(about){
      let sec = about; for(let i = 0; sec && i < 8 && !sec.querySelector('[data-testid="expandable-text-box"]'); i++) sec = sec.parentElement;
      const box = sec && sec.querySelector('[data-testid="expandable-text-box"]');
      text = txt(box) || txt(sec).replace(/^(about the job|i̇?ş ilanı hakkında)\s*/i, '');
      let pane = about; for(let i = 0; pane && i < 14; i++){ pane = pane.parentElement; if(pane && pane.querySelector('a[href*="/jobs/view/"]')) break }
      if(pane){
        const ta = (id && pane.querySelector(`a[href*="/jobs/view/${id}"]`)) || pane.querySelector('a[href*="/jobs/view/"]');
        title = firstLine(txt(ta));
        const ca = [...pane.querySelectorAll('a[href*="/company/"]')];
        const lab = ca.map(a => a.getAttribute('aria-label') || '').find(l => /^(şirket|company)\s*,/i.test(l));
        company = lab ? lab.replace(/^(şirket|company)\s*,\s*/i, '').replace(/\.$/, '') : firstLine(txt(ca[0]));
        place = firstLine(([...pane.querySelectorAll('span,p,div')].find(e => !e.children.length && /,\s*(türkiye|turkey)|uzaktan|remote/i.test(e.textContent) && e.textContent.length < 90) || {}).textContent);
      }
    }
    // eski arayüz ve herkese açık ilan sayfaları
    if(!text){
      const desc = first(['#job-details', '.jobs-description__content', '.jobs-description-content__text', '.jobs-box__html-content', '.show-more-less-html__markup', '.description__text']);
      text = txt(desc).replace(/^(about the job|i̇?ş ilanı hakkında)\s*/i, '');
    }
    if(!title) title = firstLine(txt(first(['.job-details-jobs-unified-top-card__job-title', '.jobs-unified-top-card__job-title', '.jobs-details-top-card__job-title', '.top-card-layout__title', '.t-24.t-bold', 'h1'])));
    if(!company) company = firstLine(txt(first(['.job-details-jobs-unified-top-card__company-name', '.jobs-unified-top-card__company-name', '.jobs-details-top-card__company-url', '.topcard__org-name-link', '.top-card-layout__second-subline a'])));
    if(!text) text = txt(document.querySelector('[data-testid="expandable-text-box"]'));
    if(!title){ const m = document.title.match(/^(?:\(\d+\)\s*)?(.+?)\s*\|\s*(.+?)\s*\|\s*LinkedIn/); if(m){ title = m[1]; company = company || m[2] } }
  }else if(/(^|\.)kariyer\.net$/.test(host)){
    site = 'kariyer';
    const id = (url.match(/-(\d{5,})(?:[/?#]|$)/) || [])[1]; if(id) key = 'kariyer:' + id;
    title = firstLine(txt(document.querySelector('[data-test="job-title"]')));
    company = firstLine(txt(document.querySelector('[data-test="company-name"]')));
    place = firstLine(txt(document.querySelector('[data-test="company-location"]')));
    const parts = [];
    const feats = [...document.querySelectorAll('[data-test="job-feature-item"]')].map(txt).filter(Boolean);
    if(feats.length) parts.push(feats.join(' · '));
    const q = document.querySelector('[data-test="qualifications-and-job-description"]'); if(q) parts.push(txt(q));
    const crit = [...document.querySelectorAll('[data-test="alignment-list-title"]')].map(t => { const v = t.parentElement && t.parentElement.querySelector('[data-test="alignment-list-value"]'); return `${txt(t)}: ${txt(v)}` }).filter(x => x.length > 3);
    if(crit.length) parts.push('Aday kriterleri\n' + crit.join('\n'));
    text = parts.join('\n\n');
  }

  if(!text && ld){
    text = htmlToText(ld.description);
    title = title || clean(ld.title);
    company = company || clean(ld.hiringOrganization && (ld.hiringOrganization.name || ld.hiringOrganization));
  }
  if(!text){
    const sel = clean(String(getSelection && getSelection()));
    if(sel.length > 200) text = sel;
  }
  if(!text) text = txt(headingBlock(/^(iş ilani hakkinda|ilan detayi|iş tanimi|genel nitelikler( ve iş tanimi)?|aranan nitelikler|about the job|job description|description)$/));
  if(!text && site === 'other') text = txt(densest());
  if(!title) title = firstLine(txt(document.querySelector('h1'))) || document.title;

  text = clean(text);
  const ok = text.length >= 200;
  return {ok, site, key, url, title:clean(title).slice(0, 160), company:clean(company).slice(0, 120), place:clean(place).slice(0, 80), text:text.slice(0, 20000), len:text.length};
}
