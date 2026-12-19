// ===================== CATEGORY DETAIL (AI-powered) =====================
function openCategoryDetail(cat){
  const detail=document.getElementById('catDetail');
  detail.classList.remove('hidden');
  let activeTab='news';
  detail.innerHTML=`
    <div class="cat-detail-header">
      ${typeof backButtonHtml==='function'?backButtonHtml({ className: 'cat-detail-back', id: 'catDetailBack' }):'<button class="cat-detail-back cp-back-btn" id="catDetailBack" aria-label="' + tHtml('common.back') + '">←</button>'}
      <span>${cat.emoji}</span>
      <div class="cat-detail-title">${optionLabelHtml('akhbaar.cat', cat.name)}</div>
    </div>
    <div class="cat-detail-tabs">
      <button class="cat-detail-tab active" data-tab="news">${tHtml('peepal.khabar')}</button>
      <button class="cat-detail-tab" data-tab="mcq">${tHtml('peepal.sawaal')}</button>
      <button class="cat-detail-tab" data-tab="personality">${tHtml('peepal.aapka_profile')}</button>
    </div>
    <div class="cat-detail-body" id="catDetailBody"></div>
  `;
  document.getElementById('catDetailBack').addEventListener('click',()=>{
    if(typeof closeAiKeyboard==='function') closeAiKeyboard();
    detail.classList.add('hidden');
  });
  detail.querySelectorAll('.cat-detail-tab').forEach(tab=>{
    tab.addEventListener('click',()=>{
      detail.querySelectorAll('.cat-detail-tab').forEach(t=>t.classList.remove('active'));
      tab.classList.add('active');activeTab=tab.dataset.tab;loadCatDetailTab(cat,activeTab);
    });
  });
  loadCatDetailTab(cat,'news');
}

// ===================== COST OPTIMISATION: CACHE SYSTEM =====================
// Align with Vercel Cron (Hobby = daily at 02:00 UTC).
// For a 6h cadence: use Pro (`0 */6 * * *`) or an external cron hitting this endpoint,
// then set CAT_CACHE_TTL_MS / REFRESH_MS back to 6 * 60 * 60 * 1000.
const CAT_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CAT_CACHE_VERSION = 'v2';
// Pause all live Claude calls for Khabar/Sawaal (cron is also paused). Flip to false to resume.
const CAT_LIVE_AI_PAUSED = true;

/** IST day YYYY-MM-DD — aligns with server-lib/cat-cache-keys. */
function catIstDayKey() {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch (e) {
    return new Date().toISOString().slice(0, 10);
  }
}

function catCacheSlug(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_\-]/g, '')
    .slice(0, 48);
}

/**
 * Shareable cache doc ids (generate-once / serve-many).
 * Primary: `{cat}__{istDay}` [+ `__r_{sourceRegion}`] [+ `__c_{city}`] [+ `__i_{industry}`]
 * Fallback: bare `{cat}` for legacy docs.
 */
function catCacheDocIds(catName, scope = {}) {
  const cat = catCacheSlug(catName);
  if (!cat) return [];
  const parts = [cat, catIstDayKey()];
  const region = catCacheSlug(scope.region);
  if (region && region !== 'intl') parts.push(`r_${region}`);
  const city = catCacheSlug(scope.city);
  if (city) parts.push(`c_${city}`);
  const industry = catCacheSlug(scope.industry);
  if (industry) parts.push(`i_${industry}`);
  const dayId = parts.join('__');
  return dayId === cat ? [cat] : [dayId, cat];
}

function getCacheKey(type, id){
  // v2: grounded-link era; include version so stale pre-grounded local caches never apply
  return `chaupaal_cache_${CAT_CACHE_VERSION}_${type}_${id.toLowerCase().replace(/\s+/g,'_')}`;
}

function readCache(type, id, {ignoreTtl=false}={}){
  try{
    const raw=localStorage.getItem(getCacheKey(type,id));
    if(!raw)return null;
    const {data,ts,cacheVersion}=JSON.parse(raw);
    if(cacheVersion && cacheVersion!==CAT_CACHE_VERSION){ localStorage.removeItem(getCacheKey(type,id)); return null; }
    if(!ignoreTtl && Date.now()-ts > CAT_CACHE_TTL_MS){ localStorage.removeItem(getCacheKey(type,id)); return null; }
    return data;
  }catch(e){return null;}
}

function writeCache(type, id, data){
  try{ localStorage.setItem(getCacheKey(type,id), JSON.stringify({data,ts:Date.now(),cacheVersion:CAT_CACHE_VERSION})); }catch(e){}
}

function isScheduledCatCacheFresh(doc, field){
  if(!doc || !doc.webGrounded || doc.cacheVersion!==CAT_CACHE_VERSION) return false;
  if(!doc[field] || !Array.isArray(doc[field]) || !doc[field].length) return false;
  const fieldTs = typeof doc[field+'Ts']==='number' ? doc[field+'Ts'] : doc.ts;
  if(typeof fieldTs!=='number') return false;
  return Date.now()-fieldTs < CAT_CACHE_TTL_MS;
}

function hasUsableCatCache(doc, field){
  // Paused path: only serve cron/grounded v2 docs — never unlabeled legacy fiction
  if(!doc || !doc.webGrounded || doc.cacheVersion!==CAT_CACHE_VERSION) return false;
  return !!(Array.isArray(doc[field]) && doc[field].length);
}

function renderCatPausedEmpty(body, catName, kind){
  const kindLabel = kind==='mcq'?t('peepal.kind_sawaal'):t('peepal.kind_khabar');
  const message =
    t('peepal.offline_no_scheduled_cache_for_this');
  if(typeof renderEmptyState==='function'){
    renderEmptyState(body, {
      icon:'📰',
      title:t('peepal.kindlabel_for_catname', { kindLabel, catName }),
      message,
    });
    return;
  }
  body.innerHTML=`
    <div style="padding:28px 20px;text-align:center;color:var(--muted);line-height:1.5;" data-cat-offline="1">
      <div style="font-size:28px;margin-bottom:10px;">📰</div>
      <div style="font-family:Space Grotesk,sans-serif;font-weight:700;font-size:15px;color:var(--ink);margin-bottom:6px;">
        ${tHtml('peepal.kind_for_category', { kind: kindLabel, name: optionLabel('akhbaar.cat', catName) })}
      </div>
      <div style="font-size:13px;">${message}</div>
      <div style="font-size:11px;margin-top:8px;opacity:.85;">${tHtml('peepal.offline')}</div>
    </div>`;
}

async function fetchCategoryCacheDoc(catName, scope = {}){
  if(!db) return null;
  const ids = catCacheDocIds(catName, scope);
  for (const id of ids) {
    try{
      const snap = await db.collection('category_cache').doc(id).get();
      if (snap.exists) {
        const data = snap.data();
        if (data) {
          const out = { ...data, _cacheId: id };
          // Teen mode (Global L8): stricter discovery filter on shared news.
          if (Array.isArray(out.news) && typeof ChaupaalPrivacy !== 'undefined') out.news = out.news.filter((n) => ChaupaalPrivacy.discoveryOk(n));
          return out;
        }
      }
    }catch(e){}
  }
  return null;
}

function persistCategoryCacheDoc(catName, patch, scope = {}){
  if(!db) return;
  const now = Date.now();
  const stamped = { ...patch };
  if(patch.news) stamped.newsTs = now;
  if(patch.mcq) stamped.mcqTs = now;
  const ids = catCacheDocIds(catName, scope);
  const primary = ids[0] || catName.toLowerCase();
  const payload = {
    name: catName,
    ...stamped,
    ts: now,
    webGrounded: true,
    cacheVersion: CAT_CACHE_VERSION,
    generatedBy: 'client',
    istDay: catIstDayKey(),
    region: scope.region || 'intl',
    city: scope.city || null,
    industry: scope.industry || null,
    cacheKey: primary,
  };
  // Write day-keyed shareable doc — all users with same slice reuse it
  db.collection('category_cache').doc(primary).set(payload, {merge:true}).catch(()=>{});
  // Mirror legacy bare id when no geo/industry scope
  if (!scope.city && !scope.industry && !scope.region && ids[1]) {
    db.collection('category_cache').doc(ids[1]).set({ ...payload, cacheKey: ids[1] }, {merge:true}).catch(()=>{});
  }
}

// AI Keyboard daily limit
const AI_KB_LIMIT = (typeof PolicyLimits!=='undefined'&&PolicyLimits.AI_KB?.perDay)||5;
/** @deprecated local hint only — enforcement is PolicyUsage 'aiKb' */
const AI_KB_KEY = `chaupaal_ai_kb_${new Date().toISOString().split('T')[0]}`;
function getAiKbUsage(){ return parseInt(localStorage.getItem(AI_KB_KEY)||'0'); }
function incrementAiKbUsage(){ localStorage.setItem(AI_KB_KEY, getAiKbUsage()+1); }
async function aiKbLimitReached(){
  if(typeof PolicyUsage?.getRemaining==='function'){
    try{
      const rem=await PolicyUsage.getRemaining('aiKb');
      return !!rem.exhausted;
    }catch(e){ return true; }
  }
  return getAiKbUsage() >= AI_KB_LIMIT;
}
async function consumeAiKbSlot(){
  if(typeof PolicyUsage?.consume==='function'){
    await PolicyUsage.consume('aiKb');
    return;
  }
  incrementAiKbUsage();
}

async function loadCatDetailTab(cat, tab){
  const body=document.getElementById('catDetailBody');
  if(typeof renderSkeleton==='function') renderSkeleton(body, {variant:'detail', count:1});
  else body.innerHTML=`<div class="ai-generating"><div class="ai-gen-text">${tHtml('peepal.loading_category', { name: optionLabel('akhbaar.cat', cat.name) })}</div></div>`;

  try{
    if(tab==='news') await loadCatNews(cat,body);
    else if(tab==='mcq') await loadCatMCQ(cat,body);
    else if(tab==='personality') renderPersonalityProfile(body);
  }catch(e){
    if(typeof renderErrorState==='function'){
      renderErrorState(body, {
        title: t('peepal.couldn_t_load_content'),
        message: (typeof friendlyError==='function'?friendlyError(e):t('common.please_try_again')),
        onRetry: ()=>loadCatDetailTab(cat, tab),
      });
    } else {
      body.innerHTML=`<div style="padding:24px;text-align:center;color:var(--muted);">${tHtml('peepal.content_load_nahi_ho_saka_dobara')}</div>`;
    }
  }
}

/** Akhbaar source region (core/akhbaar-sources.js) for this reader's Region; unknown → International. */
function viewerSourceRegion(){
  try{
    const country = typeof getRegionPrefs === 'function' ? getRegionPrefs().country : '';
    return typeof AkhbaarSources !== 'undefined' ? AkhbaarSources.regionFor(country) : 'intl';
  }catch(e){ return 'intl'; }
}

function viewerCatScope(){
  try{
    const p = typeof userProfile !== 'undefined' ? userProfile : null;
    return {
      region: viewerSourceRegion(),
      city: p?.profile?.currentCity || p?.city || '',
      industry: p?.industry || p?.profile?.industry || '',
    };
  }catch(e){ return { region: viewerSourceRegion() }; }
}

/** Narrowest shareable doc first: region + city/industry → region → International base. */
async function fetchCategoryCacheDocScoped(catName, scope, usable){
  const tries = [scope];
  if (scope.city || scope.industry) tries.push({ region: scope.region });
  if (scope.region && scope.region !== 'intl') tries.push({});
  let doc = null;
  for (const sc of tries) {
    doc = await fetchCategoryCacheDoc(catName, sc);
    if (usable(doc)) return doc;
  }
  return doc;
}

async function loadCatNews(cat, body){
  const scope = viewerCatScope();
  // While live AI is paused: serve any cached content indefinitely; never call Claude.
  if(CAT_LIVE_AI_PAUSED){
    const local = readCache('news', cat.name, {ignoreTtl:true});
    if(local){ body.innerHTML=''; renderCatNewsItems(local, body); return; }
    // Prefer city/industry-scoped shareable cache, then base category
    const doc = await fetchCategoryCacheDocScoped(cat.name, scope, (d)=>hasUsableCatCache(d, 'news'));
    if(hasUsableCatCache(doc, 'news')){
      writeCache('news', cat.name, doc.news);
      body.innerHTML=''; renderCatNewsItems(doc.news, body); return;
    }
    renderCatPausedEmpty(body, cat.name, 'news');
    return;
  }

  const cached = readCache('news', cat.name);
  if(cached){ body.innerHTML=''; renderCatNewsItems(cached, body); return; }

  const doc = await fetchCategoryCacheDocScoped(cat.name, scope, (d)=>isScheduledCatCacheFresh(d, 'news'));
  if(isScheduledCatCacheFresh(doc, 'news')){
    writeCache('news', cat.name, doc.news);
    body.innerHTML=''; renderCatNewsItems(doc.news, body); return;
  }

  let items = await generateCatNewsGrounded(cat);
  if(!items?.length) items = getSampleCatNews(cat);
  items = sanitizeCatNewsItems(items, cat.name);

  writeCache('news', cat.name, items);
  // Persist to shareable day-keyed doc — other users with same slice reuse (no N× AI)
  persistCategoryCacheDoc(cat.name, {news: items}, scope);
  body.innerHTML='';
  renderCatNewsItems(items, body);
}

function catNewsUgc(surface, text, v){
  const safe=escPeepalText(text||'');
  if(!safe) return '';
  return typeof ugcHtml==='function'?ugcHtml(surface, safe, { scope:'public', v:v||'' }):safe;
}

function peepalStamp(v){
  if(v==null||v==='') return '';
  if(typeof v==='object'&&typeof v.toMillis==='function') return String(v.toMillis());
  if(typeof v==='object'&&typeof v.seconds==='number') return String(v.seconds*1000);
  return String(v);
}
/** Shared cache only when the post is visible to everyone. Narrower audiences stay on-device. */
function peepalPostScope(q){
  if(q&&(q.archived||q.saveOnly)) return 'private';
  const a=q&&q.audience;
  return !a||a==='everyone'||a==='public'||a==='ai'?'public':'private';
}
function peepalUgc(surface, text, q){
  const safe=escPeepalText(text||'');
  if(!safe) return '';
  const v=peepalStamp(q&&(q.editedAt||q.updatedAt));
  return typeof ugcHtml==='function'?ugcHtml(surface, safe, { scope:peepalPostScope(q), v }):safe;
}

function renderCatNewsItems(items, body){
  items.forEach(item=>{
    const card=document.createElement('div');card.className='cat-news-card';
    const linkHtml=item.link
      ? `<a class="cat-news-link" href="${item.link}" target="_blank" rel="noopener">${tHtml('peepal.read_full_article')}</a>`
      : '';
    const ver=item.link||item.date||'';
    card.innerHTML=`
      <div class="cat-news-headline">${catNewsUgc('cat_news_headline', item.headline, ver)}</div>
      <div class="cat-news-body">${catNewsUgc('cat_news_body', item.body, ver)}</div>
      <div class="cat-news-footer">
        ${linkHtml}
        <span class="cat-news-badge">${item.source||''}</span>
      </div>
    `;
    body.appendChild(card);
  });
}

async function loadCatMCQ(cat, body){
  const scope = viewerCatScope();
  if(CAT_LIVE_AI_PAUSED){
    const local = readCache('mcq', cat.name, {ignoreTtl:true});
    if(local){ body.innerHTML=''; renderCatMCQItems(local, body); return; }
    const doc = await fetchCategoryCacheDocScoped(cat.name, scope, (d)=>hasUsableCatCache(d, 'mcq'));
    if(hasUsableCatCache(doc, 'mcq')){
      writeCache('mcq', cat.name, doc.mcq);
      body.innerHTML=''; renderCatMCQItems(doc.mcq, body); return;
    }
    renderCatPausedEmpty(body, cat.name, 'mcq');
    return;
  }

  const cached = readCache('mcq', cat.name);
  if(cached){ body.innerHTML=''; renderCatMCQItems(cached, body); return; }

  const doc = await fetchCategoryCacheDocScoped(cat.name, scope, (d)=>isScheduledCatCacheFresh(d, 'mcq'));
  if(isScheduledCatCacheFresh(doc, 'mcq')){
    writeCache('mcq', cat.name, doc.mcq);
    body.innerHTML=''; renderCatMCQItems(doc.mcq, body); return;
  }

  let items = await generateCatMCQGrounded(cat);
  if(!items?.length) items = getSampleCatMCQ(cat);
  items = sanitizeCatMCQItems(items, cat.name);

  writeCache('mcq', cat.name, items);
  persistCategoryCacheDoc(cat.name, {mcq: items}, scope);
  body.innerHTML='';
  renderCatMCQItems(items, body);
}

function renderCatMCQItems(items, body){
  items.forEach((item,idx)=>{
    const card=document.createElement('div');card.className='cat-mcq-card';
    const ver=item.link||item.source||'';
    card.innerHTML=`
      <div class="cat-mcq-q">${tHtml('peepal.q_number', { n: idx+1 })} ${catNewsUgc('cat_mcq_question', item.q, ver)}</div>
      <div class="cat-mcq-opts">
        ${item.options.map((o,i)=>`<button class="cat-mcq-opt" data-i="${i}" data-correct="${item.correct}"><span>${catNewsUgc('cat_mcq_option', o, ver)}</span><span></span></button>`).join('')}
      </div>
      <div class="cat-mcq-result hidden" id="catRes${idx}">
        ${item.explain?`<div style="margin-bottom:10px;">💡 ${catNewsUgc('cat_mcq_explain', item.explain, ver)}</div>`:''}
        ${item.synopsis?`
          <div style="background:var(--cream);border-radius:10px;padding:12px;margin-bottom:8px;">
            <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.06em;margin-bottom:6px;">${tHtml('peepal.source_news', { source: item.source||'' })}</div>
            <div style="font-size:13px;line-height:1.6;color:var(--ink);">${catNewsUgc('cat_mcq_synopsis', item.synopsis, ver)}</div>
            ${item.link?`<a href="${item.link}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:4px;margin-top:8px;font-size:12px;font-weight:700;color:var(--red);text-decoration:none;">${tHtml('peepal.read_full_article')}</a>`:''}
          </div>
        `:''}
      </div>
    `;
    card.querySelectorAll('.cat-mcq-opt').forEach(btn=>{
      btn.addEventListener('click',()=>{
        if(card.dataset.answered)return;card.dataset.answered='true';
        const chosen=parseInt(btn.dataset.i),correct=parseInt(btn.dataset.correct);
        card.querySelectorAll('.cat-mcq-opt').forEach((b,i)=>{
          b.disabled=true;
          if(i===correct){b.classList.add('correct');b.querySelector('span:last-child').textContent='✓';}
          else if(i===chosen){b.classList.add('wrong');b.querySelector('span:last-child').textContent='✕';}
          else b.classList.add('dim');
        });
        SoundLib.playFeedback(chosen===correct,'default');
        const res=document.getElementById(`catRes${idx}`);
        if(res){res.classList.remove('hidden');res.style.borderTop='1px solid var(--line)';res.style.marginTop='12px';res.style.paddingTop='12px';setTimeout(()=>res.scrollIntoView({behavior:'smooth',block:'nearest'}),200);}
      });
    });
    body.appendChild(card);
  });
}

function getSampleCatNews(cat){
  // Offline fallback — no article URLs (unverified). Optional topic search only.
  const q = t('peepal.name_india_news', { name: cat.name });
  return[
    {headline:t('peepal.major_update_in_name', { name: cat.name }),body:t('peepal.several_developments_were_observed_in_the', { name: cat.name }),source:'Chaupaal',link:newsSearchUrl(q)},
    {headline:t('peepal.name_aage_ki_raah', { name: cat.name }),body:t('peepal.name_ke_baare_mein_naye_developments', { name: cat.name }),source:'Chaupaal',link:null},
    {headline:t('peepal.developments_in_the_name_space', { name: cat.name }),body:t('peepal.according_to_recent_reporting_activity_in', { name: cat.name }),source:'Chaupaal',link:null},
  ];
}
function getSampleCatMCQ(cat){
  const q = t('peepal.name_india_news', { name: cat.name });
  return[
    {q:t('peepal.which_is_a_major_recent_development', { name: cat.name }),options:[t('peepal.sample_opt_growth'),t('peepal.sample_opt_decline'),t('peepal.sample_opt_no_change'),t('peepal.sample_opt_no_data')],correct:0,explain:t('peepal.name_has_seen_significant_activity_recentl', { name: cat.name }),synopsis:t('peepal.recent_reports_highlight_developments_in_n', { name: cat.name }),source:'Chaupaal',link:newsSearchUrl(q)},
    {q:t('peepal.india_s_role_in_global_name', { name: cat.name }),options:[t('peepal.sample_opt_leader'),t('peepal.sample_opt_minor'),t('peepal.sample_opt_inactive'),t('peepal.sample_opt_declining')],correct:0,explain:t('peepal.india_has_been_expanding_its_footprint', { name: cat.name }),synopsis:t('peepal.india_continues_to_strengthen_its_position', { name: cat.name }),source:'Chaupaal',link:null},
  ];
}

// ---- Web-search grounded category content (Haiku first, Sonnet escalate) ----
const CAT_HAIKU = 'claude-haiku-4-5-20251001';
const CAT_SONNET = 'claude-sonnet-4-6';

function extractAnthropicText(data){
  if(!data?.content) return '';
  return data.content.filter(b=>b.type==='text').map(b=>b.text||'').join('\n');
}

function parseJsonArrayLoose(text){
  if(!text) return null;
  let raw = text.replace(/```json|```/g,'').trim();
  const start = raw.indexOf('[');
  const end = raw.lastIndexOf(']');
  if(start>=0 && end>start) raw = raw.slice(start, end+1);
  try{ const parsed = JSON.parse(raw); return Array.isArray(parsed) ? parsed : null; }
  catch(e){ return null; }
}

function isArticleUrl(link){
  try{
    const u = new URL(link);
    if(u.protocol!=='http:' && u.protocol!=='https:') return false;
    const path = (u.pathname||'/').replace(/\/+$/,'') || '/';
    // Require a real article path — reject bare publisher homepages
    if(path==='/' || path==='') return false;
    return true;
  }catch(e){ return false; }
}

/** Google News search for a topic in the reader's region + UI language (no country words added to the query). */
function newsSearchUrl(query){
  let country = 'US';
  let lang = 'en';
  try{
    country = (typeof getRegionPrefs === 'function' && getRegionPrefs().country) || 'US';
    lang = typeof currentLang !== 'undefined' && currentLang ? String(currentLang).split('-')[0] : 'en';
  }catch(e){}
  return `https://news.google.com/search?q=${encodeURIComponent(query)}&hl=${lang}-${country}&gl=${country}&ceid=${country}:${lang}`;
}

function topicSearchUrl(topic){
  return newsSearchUrl(topic);
}

/** Keep real article URLs; drop invented homepages; optional topic-search fallback only when link missing and allowSearchFallback. */
function normalizeCatLink(link, topic, {allowSearchFallback=false}={}){
  if(link && isArticleUrl(link)) return link;
  if(link && typeof link==='string'){
    try{
      const u = new URL(link);
      // Explicit Google News / search result is OK as a last resort when model couldn't find an article URL
      if(/news\.google\.com|google\.com\/search/i.test(u.hostname+u.pathname)) return u.href;
    }catch(e){}
  }
  if(allowSearchFallback && topic) return topicSearchUrl(topic);
  return null;
}

function sanitizeCatNewsItems(items, topic){
  return (items||[]).map(item=>({
    headline: item.headline||'',
    body: item.body||'',
    source: item.source||'',
    date: item.date||t('common.today'),
    link: normalizeCatLink(item.link, topic, {allowSearchFallback:false}),
  }));
}

function sanitizeCatMCQItems(items, topic){
  return (items||[]).map(item=>({
    q: item.q||'',
    options: Array.isArray(item.options)?item.options:[],
    correct: typeof item.correct==='number'?item.correct:0,
    explain: item.explain||'',
    synopsis: item.synopsis||'',
    source: item.source||'',
    link: normalizeCatLink(item.link, topic, {allowSearchFallback:false}),
  }));
}

function catNewsLooksGrounded(items){
  if(!Array.isArray(items) || items.length < 2) return false;
  const withBody = items.filter(i=>i.body && String(i.body).length>40 && i.headline).length;
  if(withBody < 2) return false;
  // Escalate if most "links" are bare homepages (model inventing)
  const badHomepages = items.filter(i=>i.link && !isArticleUrl(i.link) && !/news\.google\.com/i.test(String(i.link))).length;
  if(badHomepages >= Math.ceil(items.length/2)) return false;
  return true;
}

function catMCQLooksGrounded(items){
  if(!Array.isArray(items) || items.length < 3) return false;
  const withQ = items.filter(i=>i.q && Array.isArray(i.options) && i.options.length>=2 && i.synopsis).length;
  if(withQ < 3) return false;
  const badHomepages = items.filter(i=>i.link && !isArticleUrl(i.link) && !/news\.google\.com/i.test(String(i.link))).length;
  if(badHomepages >= Math.ceil(items.length/2)) return false;
  return true;
}

async function callCatAIWithSearch({model, tier, max_tokens, system, user}){
  return callAI({
    enableWebSearch: true,
    sourceRegion: viewerSourceRegion(),
    model,
    tier: tier || (model ? undefined : 'fast'),
    max_tokens,
    system,
    messages: [{role:'user', content:user}],
    feature: 'category_khabar_sawaal',
  });
}

/** Prompt audience for live calls — the reader's source region (English; stored content is canonical). */
function catAudience(){
  const rid = viewerSourceRegion();
  const reg = typeof AkhbaarSources !== 'undefined' ? AkhbaarSources.REGIONS[rid] : null;
  return rid === 'intl' || !reg ? 'a global audience' : `readers in ${reg.promptName}`; // i18n-ignore (LLM prompt)
}

async function generateCatNewsGrounded(cat){
  const system = `You are a news curator for Chaupaal, a global social app, writing for ${catAudience()}.
You MUST use the web_search tool to find real, recent articles about "${cat.name}" from mainstream sources.
For each item: summarize ONLY from what the search returned, and set "link" to that article's exact URL from the search results.
If you cannot find a usable real article URL for an item, set "link" to null — NEVER invent or guess a URL, and NEVER use a publisher homepage.
Return ONLY a valid JSON array (no markdown, no commentary) with this exact shape:
[{"headline":"...","body":"...max 80 words...","source":"Publication name","link":"https://... or null","date":"Today"}]
Produce exactly 3 items.`;

  const user = `Search the web for recent news in category "${cat.name}", then return 3 grounded news items as JSON.`;

  let data = await callCatAIWithSearch({tier:'fast', max_tokens:2000, system, user});
  let items = parseJsonArrayLoose(extractAnthropicText(data));
  if(!catNewsLooksGrounded(items)){
    data = await callCatAIWithSearch({tier:'balanced', max_tokens:2500, system, user});
    items = parseJsonArrayLoose(extractAnthropicText(data));
  }
  return items;
}

async function generateCatMCQGrounded(cat){
  const personalityCtx = buildPersonalityContext();
  const system = `You are a quiz maker for Chaupaal, a global social app, writing for ${catAudience()}.
You MUST use the web_search tool to find real, recent articles about "${cat.name}".${personalityCtx?t('peepal.user_context_personalityctx', { personalityCtx }):''}
Each question must be grounded in a searched story: write the synopsis from the article found, and set "link" to that article's exact URL from search results.
If no usable real article URL exists for a question, set "link" to null — NEVER invent URLs or use publisher homepages.
Return ONLY a valid JSON array (no markdown) with this exact shape:
[{
  "q":"...",
  "options":["A","B","C","D"],
  "correct":0,
  "explain":"one line why the correct answer is right",
  "synopsis":"60-word max news summary from the article you found",
  "source":"Publication name",
  "link":"https://... or null"
}]
Produce exactly 5 questions.`;

  const user = `Search the web for recent "${cat.name}" news, then return 5 grounded MCQ questions as JSON.`;

  let data = await callCatAIWithSearch({tier:'fast', max_tokens:3000, system, user});
  let items = parseJsonArrayLoose(extractAnthropicText(data));
  if(!catMCQLooksGrounded(items)){
    data = await callCatAIWithSearch({tier:'balanced', max_tokens:3500, system, user});
    items = parseJsonArrayLoose(extractAnthropicText(data));
  }
  return items;
}

// ===================== PERSONALITY ENGINE (Layer 3) =====================
// Legacy local “personality” hints for Peepal UI copy only.
// P5 user model authority: declared P1 interests → signal rollups/recommendationSignals.
// Do NOT treat personalityProfile as a learnable source (not read by server-lib/user-model.js).
let personalityProfile = JSON.parse(localStorage.getItem('chaupaal_personality')||'{}');

function buildPersonalityContext(){
  if(!Object.keys(personalityProfile).length) return '';
  const traits=[];
  if(personalityProfile.interests?.length) traits.push(`Interests: ${personalityProfile.interests.join(', ')}`);
  if(personalityProfile.topCategory) traits.push(t('peepal.top_category_topcategory', { topCategory: personalityProfile.topCategory }));
  if(personalityProfile.mood) traits.push(t('peepal.recent_mood_mood', { mood: personalityProfile.mood }));
  if(personalityProfile.personality) traits.push(t('peepal.personality_type_personality', { personality: personalityProfile.personality }));
  return traits.join('. ');
}

function updatePersonalityFromAurSunao(questionText, answerText){
  // Map answers to personality signals
  const lq=questionText.toLowerCase();const la=answerText.toLowerCase();
  if(lq.includes('sunday')||lq.includes('ideal')){
    if(la.includes('trek')||la.includes('mountain')) personalityProfile.lifestyle='outdoorsy';
    else if(la.includes('book')||la.includes('read')) personalityProfile.lifestyle='intellectual';
    else if(la.includes('cook')) personalityProfile.lifestyle='homebody';
    else if(la.includes('movie')) personalityProfile.lifestyle='cinephile';
  }
  if(lq.includes('debate')||lq.includes('topic')){
    personalityProfile.debateTopic=answerText;
  }
  if(lq.includes('energized')){
    if(la.includes('one-on-one')||la.includes('solo')) personalityProfile.social='introvert';
    else if(la.includes('large')||la.includes('group')) personalityProfile.social='extrovert';
    else personalityProfile.social='ambivert';
  }
  personalityProfile.lastUpdated=new Date().toISOString();
  try{localStorage.setItem('chaupaal_personality',JSON.stringify(personalityProfile));}catch(e){}
  if(db&&currentUser){db.collection('users').doc(currentUser.uid).update({personalityProfile}).catch((e)=>{if(typeof reportClientError==='function')reportClientError({feature:'personality_save',message:e?.message||String(e)});});}
}

async function analyseEveningCheckIn(text){
  if(!text||text.length<10)return;
  if(typeof isAiFeaturesEnabled==='function' && !(await isAiFeaturesEnabled())) return;
  try{
    const data = await callAI({
        tier:'fast', max_tokens:300, feature:'evening_checkin',
        system:`You are a private AI journal assistant for Chaupaal app. Analyse this daily check-in entry and return ONLY JSON: {"mood":"happy|neutral|stressed|excited|tired|curious","topics":["topic1","topic2"],"interests":["interest1"],"personality_signal":"one word trait"}. No markdown.`,
        messages:[{role:"user",content:text}]
      });
    const raw=data.text||data.content?.map(b=>b.text||'').join('')||'{}';
    const analysis=JSON.parse(raw.replace(/```json|```/g,'').trim());
    if(analysis.mood) personalityProfile.mood=analysis.mood;
    if(analysis.topics?.length) personalityProfile.recentTopics=analysis.topics;
    if(analysis.interests?.length){
      personalityProfile.interests=[...(personalityProfile.interests||[]),...analysis.interests].slice(0,10);
      // auto-suggest categories from interests
      analysis.interests.forEach(interest=>{
        const match=CATEGORY_SUGGESTIONS.find(s=>s.name.toLowerCase().includes(interest.toLowerCase()));
        if(match&&!myCategories.find(c=>c.name===match.name)){
          setTimeout(()=>showToast(t('peepal.name_category_add_karein_aapke_interest', { name: match.name })),2000);
        }
      });
    }
    try{localStorage.setItem('chaupaal_personality',JSON.stringify(personalityProfile));}catch(e){}
    if(db&&currentUser){db.collection('users').doc(currentUser.uid).update({personalityProfile,lastCheckIn:{text,analysis,date:new Date().toISOString()}}).catch((e)=>{if(typeof reportClientError==='function')reportClientError({feature:'personality_save',message:e?.message||String(e)});});}
  }catch(e){}
}

function renderPersonalityProfile(body){
  const traits=[
    {icon:'🎭',label:t('peepal.lifestyle'),val:personalityProfile.lifestyle||t('peepal.not_discovered_yet')},
    {icon:'👥',label:t('peepal.social_style'),val:personalityProfile.social||t('peepal.not_discovered_yet')},
    {icon:'💭',label:t('peepal.debate_topic'),val:personalityProfile.debateTopic||t('peepal.not_discovered_yet')},
    {icon:'😊',label:t('peepal.recent_mood'),val:personalityProfile.mood||t('peepal.not_discovered_yet')},
    {icon:'🏆',label:t('peepal.top_interests'),val:(personalityProfile.interests||[]).slice(0,2).join(', ')||t('peepal.still_being_discovered')},
  ];
  body.innerHTML=`
    <div class="personality-card">
      <div class="personality-title">${tHtml('peepal.aapka_chaupaal_profile')}</div>
      <div class="personality-sub">${tHtml('peepal.built_from_your_answers_only_visible')}</div>
      ${traits.map(t=>`<div class="personality-trait"><span class="trait-icon">${t.icon}</span><span class="trait-label">${t.label}</span><span class="trait-val">${t.val}</span></div>`).join('')}
    </div>
    <div class="match-card">
      <div class="match-card-label">${tHtml('peepal.matchmaking_signals')}</div>
      ${/* i18n-copy */ [[t('peepal.intellectual_curiosity'),72],[t('peepal.social_openness'),58],[t('peepal.news_depth'),85],[t('peepal.debate_readiness'),64]].map(([label,val])=>`
        <div class="match-bar-row">
          <span style="flex:1;font-size:13px;">${label}</span>
          <div class="match-bar"><div class="match-bar-fill" style="width:${val}%"></div></div>
          <span class="match-pct">${val}%</span>
        </div>
      `).join('')}
      <div style="font-size:12px;color:var(--muted);margin-top:10px;">${tHtml('peepal.these_signals_get_better_over_time')}</div>
    </div>
    <div style="background:var(--white);border-radius:16px;padding:16px;margin-bottom:12px;">
      <!-- FUTURE_I18N: friend-about-you prompts -->
      <div style="font-size:12px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.06em;margin-bottom:10px;">${tHtml('peepal.questions_friends_might_see_about_you')}</div>
      ${generateFriendQuestionsAboutUser().map(q=>`<div style="padding:10px 0;border-bottom:1px solid var(--line);font-size:14px;color:var(--ink);">🤔 ${q}</div>`).join('')}
      <div style="font-size:12px;color:var(--muted);margin-top:10px;">${tHtml('peepal.these_can_appear_in_friends_akhbaar')}</div>
    </div>
  `;
}

function generateFriendQuestionsAboutUser(){
  const name=(userProfile?.name||t('peepal.your_friend')).split(' ')[0];
  const lifestyle=personalityProfile.lifestyle;
  const mood=personalityProfile.mood;
  const base=[
    t('peepal.friend_q_weekend', { name }),
    t('peepal.friend_q_news_category', { name }),
    t('peepal.friend_q_streak', { name }),
  ];
  if(lifestyle==='outdoorsy') base.push(t('peepal.where_is_name_s_next_trek', { name }));
  if(lifestyle==='cinephile') base.push(t('peepal.what_was_the_last_movie_name', { name }));
  if(mood==='stressed') base.push(t('peepal.what_s_been_on_name_s', { name }));
  return base.slice(0,3);
}

// ===================== SMART MATCHMAKING (Layer 3) =====================
function computeMatchScore(otherUser){
  let score=0,factors=[];
  // 50-80% preference based
  const preferenceWeight=0.5+Math.random()*0.3;
  // interests overlap
  const myInterests=new Set(personalityProfile.interests||[]);
  const theirInterests=new Set(otherUser.interests||[]);
  const overlap=[...myInterests].filter(i=>theirInterests.has(i)).length;
  if(overlap>0){score+=30*Math.min(overlap/3,1);factors.push(t('peepal.overlap_common_interests', { overlap }));}
  // category ratings proximity
  const myRatings=userProfile?.categoryRatings||{};
  const theirRatings=otherUser.categoryRatings||{};
  const ratingDiff=NEWS_CATEGORIES.reduce((sum,cat)=>sum+Math.abs((myRatings[cat]||1200)-(theirRatings[cat]||1200)),0)/NEWS_CATEGORIES.length;
  if(ratingDiff<100){score+=25;factors.push(t('peepal.similar_ratings'));}
  // 20-50% chance element
  const chanceScore=Math.random()*50;
  score+=chanceScore*(1-preferenceWeight);
  return{score:Math.min(Math.round(score),100),factors};
}

// ===================== SMART NOTIFICATIONS (Layer 3) =====================
const NOTIFICATION_KEYS={morning:'peepal.notif_morning',streak:'peepal.notif_streak',taaza:'peepal.notif_taaza',evening:'peepal.notif_evening',friend_duel:'peepal.notif_friend_duel'};

function getNotificationText(type, vars={}){
  const key=NOTIFICATION_KEYS[type];
  return key?t(key,vars):'';
}

function sendSmartNotification(type, vars={}){
  if(!('Notification' in window)||Notification.permission!=='granted')return;
  if(typeof isNotifEnabled==='function'&&!isNotifEnabled(type))return;
  // Suppress duplicate OS push while app is focused — tab lights + inbox own it
  if(document.visibilityState==='visible'){
    try{
      if(typeof addLocalNotification==='function'){
        addLocalNotification({type,icon:'🔔',text:getNotificationText(type,vars),section:type});
      }
    }catch(e){}
    return;
  }
  const body=getNotificationText(type,vars);
  new Notification('Chaupaal 🪑',{body,icon:'icon.png'});
}

// Wire up Aur Sunao answers to personality engine
document.addEventListener('click',e=>{
  const btn=e.target.closest('.as-opt');
  if(!btn)return;
  const card=btn.closest('.aur-sunao-card');
  if(!card)return;
  const q=card.querySelector('.aur-sunao-q')?.textContent||'';
  updatePersonalityFromAurSunao(q,btn.textContent);
});

// Legacy evening check-in modal (HTML removed — JournalCheckIn owns the sheet).
// Guard so missing #dayCheckModal does not throw and trip the recovery chip.
(function wireLegacyDayCheckModal(){
  const dayCheckModal=document.getElementById('dayCheckModal')||document.querySelector('.day-check-modal');
  if(!dayCheckModal) return;
  dayCheckModal.querySelector('.day-check-send')?.addEventListener('click',async()=>{
    const text=dayCheckModal.querySelector('#dayCheckText')?.value?.trim();
    if(!text)return;
    // Act-based celebration only (4B) — never surface content-reactive copy about what they wrote.
    if(typeof playJournalFinishAnimation==='function') playJournalFinishAnimation();
    else showToast(t('cat_entry_saved'));
    dayCheckModal.classList.remove('open');
    if(typeof removeNavLayer==='function') removeNavLayer(dayCheckModal);
    if(typeof markJournalDoneToday==='function') markJournalDoneToday();
    // Canonical Journal (P3) — no local archive / daily_checkins orphan writes
    try{
      if(typeof JournalCheckIn!=='undefined' && JournalCheckIn.saveJournalEntry){
        await JournalCheckIn.saveJournalEntry({ text, allowAnalysis:false, window:'evening' });
      } else if(db&&currentUser){
        await db.collection('users').doc(currentUser.uid).collection('journal').add({
          text,
          date:new Date().toISOString().slice(0,10),
          allowAnalysis:false,
          checkInWindow:'evening',
          createdAt:firebase.firestore.FieldValue.serverTimestamp(),
          updatedAt:firebase.firestore.FieldValue.serverTimestamp(),
        });
      }
    }catch(e){
      if(typeof showToast==='function') showToast(e?.message==='CAP'?t('peepal.journal_is_full_1000_entries'):t('peepal.could_not_save_journal'));
    }
    // Internal analysis may still run when AI is on — do not show mood/topics UI from it.
    try{ await analyseEveningCheckIn(text); }catch(e){}
    try{ if(typeof onChaupaalJournalCompleted==='function') await onChaupaalJournalCompleted(); }catch(e){}
    try{
      const streak=Number(localStorage.getItem('chaupaal_journal_day_streak')||'0')+1;
      localStorage.setItem('chaupaal_journal_day_streak',String(streak));
      if(typeof updateJournalGrowthMotif==='function') updateJournalGrowthMotif(streak);
    }catch(e){}
  });
  dayCheckModal.querySelector('.day-check-skip')?.addEventListener('click',()=>{
    dayCheckModal.classList.remove('open');
    if(typeof removeNavLayer==='function') removeNavLayer(dayCheckModal);
    if(typeof markJournalDismissedToday==='function') markJournalDismissedToday();
    try{
      if(typeof dismissOpenJournalEvent==='function') dismissOpenJournalEvent();
    }catch(e){}
  });
  dayCheckModal.querySelector('#dayCheckSnooze')?.addEventListener('click',()=>{
    dayCheckModal.classList.remove('open');
    if(typeof removeNavLayer==='function') removeNavLayer(dayCheckModal);
    const until=typeof snoozeJournalPrompt==='function'?snoozeJournalPrompt(3):Date.now()+3*3600*1000;
    try{ if(typeof snoozeOpenJournalEvent==='function') snoozeOpenJournalEvent(until); }catch(e){}
    if(typeof showToast==='function') showToast(t('cat_nudge_later'));
  });

  dayCheckModal.querySelector('.day-check-panel')?.addEventListener('click',(e)=>e.stopPropagation());
  dayCheckModal.addEventListener('click',(e)=>{
    if(e.target!==dayCheckModal) return;
    dayCheckModal.classList.remove('open');
    if(typeof removeNavLayer==='function') removeNavLayer(dayCheckModal);
  });

  const ta=dayCheckModal.querySelector('#dayCheckText');
  if(ta&&!ta.dataset.journalAmbient){
    ta.dataset.journalAmbient='1';
    let last=0;
    ta.addEventListener('input',()=>{
      const now=Date.now();
      if(now-last<90) return;
      last=now;
      if(typeof pulseJournalAmbient==='function') pulseJournalAmbient();
    });
  }
})();

// ===================== PEEPAL =====================
const SAMPLE_PEEPAL=[
  {id:'p1',isSample:true,user:{name:'Maya Chen',avatar:'😊',city:'Toronto',profileType:'personal'},question:t('peepal.if_you_could_only_read_one'),format:'mcq',options:[t('peepal.sample_opt_sports'),t('peepal.sample_opt_tech'),t('peepal.sample_opt_world'),t('peepal.sample_opt_business')],responses:[42,38,15,5],totalResponses:100,comments:12,timeAgo:'2h',tag:'Lifestyle',answered:false},
  {id:'p2',isSample:true,user:{name:'Arjun Mehta',avatar:'🏔️',city:'London',profileType:'personal'},question:t('peepal.do_you_think_ai_generated_news'),format:'binary',options:[t('peepal.sample_opt_yes_always'),t('peepal.sample_opt_no_quality')],responses:[68,32],totalResponses:100,comments:28,timeAgo:'4h',tag:'Tech',answered:false},
  {id:'p3',isSample:true,user:{name:'Sofia Alves',avatar:'👩',city:'São Paulo',profileType:'professional'},question:t('peepal.what_time_do_you_usually_read'),format:'mcq',options:[t('peepal.sample_opt_morning'),t('peepal.sample_opt_lunch'),t('peepal.sample_opt_commute'),t('peepal.sample_opt_bed')],responses:[55,18,20,7],totalResponses:100,comments:8,timeAgo:'6h',tag:'Habits',answered:false},
  {id:'p4',isSample:true,user:{name:'Dev Sharma',avatar:'👨',city:'Mumbai',profileType:'personal'},question:t('peepal.tell_us_what_news_story_has'),format:'open',totalResponses:47,comments:15,timeAgo:'1d',tag:'Personal',answered:false},
];

const SAMPLE_COMMENTS=[
  {id:'pc1',parentId:null,user:{name:'Maya Chen',avatar:'😊',profileType:'personal'},text:t('peepal.such_a_thought_provoking_question_i'),time:'1h'},
  {id:'pc2',parentId:'pc1',user:{name:'Dev Sharma',avatar:'👨',profileType:'personal'},text:t('peepal.completely_agree_especially_with_a_good'),time:'45m'},
  {id:'pc3',parentId:'pc1',user:{name:'Asha',avatar:'🌸',profileType:'personal'},text:t('peepal.same_here_morning_chai_akhbaar_is'),time:'30m'},
  {id:'pc4',parentId:null,user:{name:'Sofia Alves',avatar:'👩',profileType:'professional'},text:t('peepal.night_owls_unite_i_always_read'),time:'3h'},
  {id:'pc5',parentId:'pc4',user:{name:'Vikram',avatar:'🧑',profileType:'personal'},text:t('peepal.night_crew_checking_in'),time:'2h'},
];

// Trust T0: seeds OFF for signed-in live feel. Guest SAMPLE_PEEPAL still labeled Demo.
// Leftover Firestore isSeedContent docs are filtered out while this is false.
// Flip true only for local pre-launch seed testing (server-lib/peepal-seeds.js).
const PEEPAL_SEED_CONTENT_ENABLED=false;
let peepalSeedEnsured=false;

// Start empty — guest path fills labeled SAMPLE; signed-in loads live (never pad fake graph).
let peepalQuestions=[];
let weeklyQuestionCount=0;
let peepalPageCursor=null;
let peepalHasMore=true;
let peepalFeedLoading=false;
let peepalLiveMode=false;

// ⚠️ PRE-LAUNCH TODO (see PEEPAL_SEED_CONTENT_ENABLED): remove this seeding path.
async function ensurePeepalSeedContent(){
  if(!PEEPAL_SEED_CONTENT_ENABLED||peepalSeedEnsured) return;
  if(!currentUser||typeof apiFetch!=='function') return;
  peepalSeedEnsured=true;
  try{
    await apiFetch('/api/peepal-reactions',{method:'POST',needAuth:true,body:{action:'seed'}});
  }catch(e){
    peepalSeedEnsured=false;
    console.warn('[peepal] seed content ensure failed',e);
  }
}

function mapPeepalDoc(raw){
  const created=raw.createdAt?.toMillis?.()||raw.createdAt?.toDate?.()?.getTime?.()||raw.ts||null;
  return {
    id: raw.id,
    firestoreId: raw.id,
    user: raw.user||{name:t('common.user'),avatar:'👤',uid:raw.uid},
    question: raw.question||'',
    format: raw.format||'open',
    options: raw.options||[],
    responses: raw.responses||(raw.options||[]).map(()=>0),
    totalResponses: raw.totalResponses||0,
    comments: raw.comments||0,
    timeAgo: created?undefined:raw.timeAgo,
    ts: created||raw.ts||Date.now(),
    tag: raw.tag||(raw.format||'open').toUpperCase(),
    answered: raw.answered===undefined?false:raw.answered,
    anonymous: !!raw.anonymous,
    deleted: !!raw.deleted,
    uid: raw.uid,
    attachment: raw.attachment||null,
    isSeedContent: raw.isSeedContent===true,
    audience: raw.audience||'everyone',
    updatedAt: raw.updatedAt?.toMillis?.()||raw.updatedAt||null,
    editedAt: raw.editedAt?.toMillis?.()||raw.editedAt||null,
    responseLimitMode: raw.responseLimitMode||'algorithm',
    responseCap: raw.responseCap??null,
    audienceSegments: Array.isArray(raw.audienceSegments)?raw.audienceSegments:[],
    segmentDistributionActive: !!raw.segmentDistributionActive,
    activeSegmentIndex: Number.isFinite(raw.activeSegmentIndex)?raw.activeSegmentIndex:0,
    archived: raw.archived === true,
    saveOnly: raw.saveOnly === true,
    shares: Number(raw.shares) || 0,
    attachments: Array.isArray(raw.attachments) ? raw.attachments : [],
    formSchema: raw.formSchema && typeof raw.formSchema === 'object' ? raw.formSchema : null,
    customAudienceText: raw.customAudienceText || '',
    topics: Array.isArray(raw.topics) ? raw.topics : [],
  };
}

async function hydratePeepalSocial(items){
  const live=(items||[]).filter(q=>q?.firestoreId);
  const work=[];
  if(typeof hydratePeepalReactions==='function') work.push(hydratePeepalReactions(live));
  if(typeof loadContentComments==='function'){
    live.forEach(q=>work.push(
      loadContentComments('peepal',q,{limit:25})
        .then(async comments=>{
          if(!Array.isArray(comments)) return;
          if(typeof enrichUsersWithProfileType==='function'){
            await enrichUsersWithProfileType(comments.map(c=>c.user).filter(Boolean));
          }
          q._comments=comments;
          if(typeof enrichCommentAggregates==='function') enrichCommentAggregates(q._comments);
          if(typeof rankCommentsForPreview==='function'){
            q._previewComments=rankCommentsForPreview(q._comments,{limit:3,viewerUid:currentUser?.uid});
          }
          if(typeof loadCommentLikeStates==='function'&&currentUser&&q._previewComments?.length){
            const likedMap=await loadCommentLikeStates('peepal',q,q._previewComments.map(c=>c.id),currentUser.uid);
            q._previewComments.forEach(c=>{ c.likedByMe=!!likedMap.get(c.id); });
          }
        })
        .catch(()=>{})
    ));
  }
  await Promise.all(work);
  if(live.length) renderPeepalFeed();
}

async function loadPeepalPage({reset=false}={}){
  if(!db||typeof fetchFirestorePage!=='function') return {loaded:0};
  if(peepalFeedLoading) return {loaded:0};
  if(!reset&&!peepalHasMore) return {loaded:0};
  peepalFeedLoading=true;
  try{
    if(reset){ peepalPageCursor=null; peepalHasMore=true; }
    const page=await fetchFirestorePage({
      queryBase: db.collection('peepal'),
      orderField:'createdAt',
      direction:'desc',
      pageSize: typeof FIRESTORE_PAGE_SIZE==='number'?FIRESTORE_PAGE_SIZE:10,
      cursor: reset?null:peepalPageCursor,
      excludeDeleted:true,
    });
    // Seed docs filtered while PEEPAL_SEED_CONTENT_ENABLED is false (Trust T0).
    const mapped=page.items.map(mapPeepalDoc).filter(q=>(PEEPAL_SEED_CONTENT_ENABLED||!q.isSeedContent)&&!(typeof isSoftDeleted==='function'?isSoftDeleted(q):q.deleted)&&!(q.archived===true||q.saveOnly===true))
      // Teens (Global L8/L9): Peepal stays open with the stricter teen content filter + moderation age-restrictions.
      .filter(q=>typeof ChaupaalPrivacy==='undefined'||ChaupaalPrivacy.discoveryOk(q));
    if(typeof enrichUsersWithProfileType==='function'){
      await enrichUsersWithProfileType(mapped.map(q=>q.user).filter(Boolean));
    }
    await hydratePeepalSocial(mapped);
    if(reset&&mapped.length){
      peepalLiveMode=true;
      // Keep any own posts just published that the query hasn't returned yet
      const pending=(peepalQuestions||[]).filter(q=>{
        const id=q.firestoreId||q.id;
        if(!id||!(q.uid===currentUser?.uid||q.user?.uid===currentUser?.uid)) return false;
        if(q.archived||q.saveOnly) return false;
        return !mapped.some(m=>(m.firestoreId||m.id)===id);
      });
      peepalQuestions=[...pending,...mapped];
    } else if(mapped.length){
      const seen=new Set(peepalQuestions.map(q=>q.firestoreId||q.id));
      mapped.forEach(q=>{ if(!seen.has(q.firestoreId||q.id)) peepalQuestions.push(q); });
    } else if(reset){
      // Empty Firestore: guests keep labeled samples; signed-in → honest empty (never fake graph).
      if(typeof currentUser!=='undefined'&&currentUser){
        peepalLiveMode=true;
        peepalQuestions=[];
      } else {
        peepalLiveMode=false;
        peepalQuestions=SAMPLE_PEEPAL.map((q)=>({...q,isSample:true,isDemo:true}));
      }
    }
    peepalPageCursor=page.lastDoc;
    peepalHasMore=page.hasMore;
    return {loaded:mapped.length};
  }catch(e){
    console.warn('[peepal] page load failed', e);
    return {loaded:0,error:e};
  }finally{
    peepalFeedLoading=false;
  }
}

function openVrikshaChaupaalSearch(){
  const types=['users','duniya','peepal','groups','games'];
  const tabBtn=document.querySelector('.bottom-tabs .tab-btn[data-tab="peepal"]');
  if(tabBtn&&!tabBtn.classList.contains('active')) tabBtn.click();
  const mode=typeof window.peepalMode==='function'?window.peepalMode():'vriksha';
  if(mode!=='vriksha'&&typeof setPeepalMode==='function') setPeepalMode('vriksha');
  const fn=window.openUniversalSearch||(typeof openUniversalSearch!=='undefined'?openUniversalSearch:null);
  if(typeof fn==='function') return fn({ types });
  setTimeout(()=>{ if(typeof window.openUniversalSearch==='function') window.openUniversalSearch({ types }); },300);
}
window.openVrikshaChaupaalSearch=openVrikshaChaupaalSearch;

let _vrikshaPicksLoading=false;
async function loadVrikshaFriendPicks(opts){
  const wrap=document.getElementById('vrikshaPicks');
  const row=document.getElementById('vrikshaPicksRow');
  if(!wrap||!row||_vrikshaPicksLoading||typeof getVrikshaFriendPicks!=='function') return;
  _vrikshaPicksLoading=true;
  try{
    const { peeks }=await getVrikshaFriendPicks({ limit:6, reset:!!opts?.reset });
    if(!peeks.length){ wrap.classList.add('hidden'); row.innerHTML=''; return; }
    row.innerHTML=peeks.map(p=>renderCompatPeekCard(p)).join('');
    wireCompatPeekHost(row,peeks);
    wrap.classList.remove('hidden');
    try{ if(typeof hydrateIcons==='function') hydrateIcons(row); }catch(e){}
  }catch(e){
    console.warn('[vriksha] friend picks',e?.message||e);
    wrap.classList.add('hidden');
  }finally{
    _vrikshaPicksLoading=false;
  }
}
window.loadVrikshaFriendPicks=loadVrikshaFriendPicks;

async function initPeepal(){
  const feed=document.getElementById('peepalFeed');if(!feed)return;
  delete feed.dataset.loaded;

  // Intent card (Vriksha) — discussion compose only; people Find → Khoj (K3)
  if(typeof tintPeepalIntentChips==='function') tintPeepalIntentChips(document.getElementById('peepalIntentCard'));
  document.querySelectorAll('#peepalIntentCard .peepal-nudge-chip').forEach(chip=>{
    if(chip.dataset.wired) return;
    chip.dataset.wired='1';
    chip.addEventListener('click',()=>{
      const inp=document.getElementById('peepalAiSearchInput');
      if(inp){inp.value=chip.dataset.hint||'';inp.focus();}
    });
  });

  const openDiscussFromCard=()=>{
    if(typeof currentUser==='undefined'||!currentUser){
      if(typeof requireSignIn==='function') return requireSignIn(typeof t==='function'?t('auth_sign_in_short'):t('peepal.sign_in_to_continue'));
      return;
    }
    const q=document.getElementById('peepalAiSearchInput')?.value?.trim()||'';
    if(q){
      try{ sessionStorage.setItem('chaupaal_peepal_pending_ask', q); }catch(e){}
    }
    if(typeof openPeepalAskSheet==='function') openPeepalAskSheet();
  };

  const goBtn=document.getElementById('peepalAiSearchGo');
  if(goBtn&&!goBtn.dataset.wired){
    goBtn.dataset.wired='1';
    goBtn.addEventListener('click',()=>{
      const q=document.getElementById('peepalAiSearchInput')?.value?.trim()||'';
      try{ sessionStorage.setItem('chaupaal_khoj_pending_query', q); }catch(e){}
      if(typeof setPeepalMode==='function') setPeepalMode('khoj');
    });
  }
  document.getElementById('peepalAiSearchInput')?.addEventListener('keypress',e=>{
    if(e.key==='Enter'&&!e.shiftKey){
      e.preventDefault();
      openDiscussFromCard();
    }
  });
  document.getElementById('peepalAiSearchInput')?.addEventListener('blur',()=>{
    setTimeout(()=>{
      const ae=document.activeElement;
      if(ae?.matches?.('input, textarea, select, [contenteditable="true"]')) return;
      const vv=window.visualViewport;
      const inset=vv?Math.max(0,window.innerHeight-vv.height-(vv.offsetTop||0)):0;
      if(inset>40||document.documentElement.classList.contains('kb-open')) return;
      try{ if(typeof restoreAppShell==='function') restoreAppShell('peepal_intent_blur'); }catch(e){}
    },100);
  });
  const peepalSearchInp=document.getElementById('peepalAiSearchInput');
  if(peepalSearchInp&&typeof enhanceSearchField==='function'&&!peepalSearchInp.dataset.searchFieldWired){
    enhanceSearchField(peepalSearchInp,{
      surfaceId:'peepal',
      onClear(){
        const host=document.getElementById('peepalAiSearchResults');
        if(host){ host.innerHTML=''; host.classList.add('hidden'); }
        document.getElementById('peepalCompatPeeks')?.classList.add('hidden');
      }
    });
  }
  const vSearchBtn=document.getElementById('vrikshaChaupaalSearch');
  if(vSearchBtn&&!vSearchBtn.dataset.wired){
    vSearchBtn.dataset.wired='1';
    vSearchBtn.addEventListener('click',()=>openVrikshaChaupaalSearch());
  }
  const vMoreBtn=document.getElementById('vrikshaPicksMore');
  if(vMoreBtn&&!vMoreBtn.dataset.wired){
    vMoreBtn.dataset.wired='1';
    vMoreBtn.addEventListener('click',()=>{ if(typeof setPeepalMode==='function') setPeepalMode('khoj'); });
  }
  const onVriksha=(typeof window.peepalMode==='function'?window.peepalMode():'vriksha')==='vriksha';
  document.getElementById('vrikshaTop')?.classList.toggle('hidden',!onVriksha);
  try{ if(typeof hydrateIcons==='function') hydrateIcons(document.getElementById('vrikshaTop')); }catch(e){}
  if(onVriksha) loadVrikshaFriendPicks();
  const discussBtn=document.getElementById('peepalIntentDiscuss');
  if(discussBtn&&!discussBtn.dataset.wired){
    discussBtn.dataset.wired='1';
    discussBtn.addEventListener('click', openDiscussFromCard);
  }
  if(typeof bindLivingPlaceholder==='function'){
    bindLivingPlaceholder(document.getElementById('peepalAiSearchInput'),'peepal_discuss');
  }
  document.getElementById('peepalIntentCard')?.classList.remove('hidden');
  // K3: no people-discovery meter / peeks on Vriksha
  document.getElementById('peepalCompatPeeks')?.classList.add('hidden');
  document.getElementById('peepalAiSearchResults')?.classList.add('hidden');
  try{
    document.getElementById('peepalCompatPeeks') && (document.getElementById('peepalCompatPeeks').innerHTML = '');
  }catch(e){}
  try{ if(typeof hydrateIcons==='function') hydrateIcons(document.getElementById('peepalIntentCard')); }catch(e){}

  // K0: do not mount people-discovery grid on Vriksha — Khoj is the sole people surface
  const legacyDiscovery = document.getElementById('peepalDiscovery');
  if (legacyDiscovery) {
    legacyDiscovery.classList.add('hidden');
    legacyDiscovery.innerHTML = '';
    legacyDiscovery.setAttribute('aria-hidden', 'true');
  }

  // Render questions feed (hydrate from Firestore when available)
  if(!feed.dataset.loaded){
    feed.dataset.loaded='1';
    if(db&&currentUser&&typeof loadPeepalPage==='function'){
      if(typeof renderSkeleton==='function') renderSkeleton(feed,{variant:'card',count:2});
      const feedWatch=setTimeout(()=>{
        // Never leave Peepal looking like a permanent skeleton shell
        if(feed.querySelector('.skeleton-wrap,.skeleton')&&!feed.querySelector('.peepal-card,.peepal-q')){
          if(typeof renderErrorState==='function'){
            renderErrorState(feed,{
              title:t('peepal.still_loading_peepal'),
              message:t('peepal.pull_to_refresh_or_try_again'),
              onRetry:()=>{ delete feed.dataset.loaded; initPeepal(); },
            });
          } else {
            feed.innerHTML='<div class="discovery-loading">' + tHtml('peepal.taking_longer_than_usual_tap_peepal') + '</div>';
          }
        }
      },10000);
      try{
        await ensurePeepalSeedContent();
        await loadPeepalPage({reset:true});
      }catch(e){
        if(typeof reportClientError==='function'){
          reportClientError({feature:'peepal_feed',message:e?.message||String(e)});
        }
      }finally{
        clearTimeout(feedWatch);
      }
    } else if(!currentUser){
      // Guest: labeled Demo discussions only (never presented as live)
      peepalLiveMode=false;
      peepalQuestions=SAMPLE_PEEPAL.map((q)=>({...q,isSample:true,isDemo:true}));
    }
    renderPeepalFeed();
    // duniya.js (which owns the nudges) loads after this file; the first tab paint can beat it.
    if(typeof renderPeepalNudges==='function') renderPeepalNudges();
  }
}

function peepalScore(q){
  // P6: server rank wins when present (do not fight intent_discover / rank_content order)
  if(Number.isFinite(Number(q._serverScore))) return Number(q._serverScore);
  // Trending: engagement + personality + recency. Own brand-new posts pin to
  // the top so create → feed always shows the post the user just published.
  const own=currentUser?.uid&&(q.uid===currentUser.uid||q.user?.uid===currentUser.uid);
  const ageMs=Math.max(0, Date.now()-(Number(q.ts)||Date.now()));
  if(own && ageMs < 10*60*1000) return 1e9 - ageMs; // newest own first
  const ageHours=Math.max(ageMs/(1000*60*60), 1/60);
  const engagementVelocity=(Number(q.totalResponses)||0)+(Number(q.comments)||0)*2;
  const personalityMatch=matchPersonalityToQuestion(q);
  const recency=Math.max(0,100-ageHours*3);
  // Stable per-id jitter (not Math.random each render) so scroll position stays put
  const idSeed=String(q.firestoreId||q.id||'');
  let h=0; for(let i=0;i<idSeed.length;i++) h=(h*31+idSeed.charCodeAt(i))|0;
  const randomBoost=(Math.abs(h)%30);
  const reactionBoost=q.myReaction==='up'?18:q.myReaction==='down'?-24:0;
  return (engagementVelocity/ageHours)*0.35 + personalityMatch*0.25 + recency*0.1 + randomBoost*0.3 + reactionBoost;
}

function matchPersonalityToQuestion(q){
  let score=50;
  const interests=personalityProfile.interests||[];
  const tag=q.tag?.toLowerCase()||'';
  if(interests.some(i=>tag.includes(i.toLowerCase())))score+=30;
  if(q.format==='open'&&personalityProfile.social==='introvert')score-=10;
  if(q.format==='mcq'&&myCategories.some(c=>q.tag?.toLowerCase().includes(c.name.toLowerCase())))score+=20;
  return Math.min(score,100);
}

function isPeepalPostOwner(q){
  return !!(currentUser?.uid&&(q?.uid===currentUser.uid||q?.user?.uid===currentUser.uid));
}

function peepalReceptionSummary(summary){
  const up=Math.max(0,Number(summary?.up)||0);
  const down=Math.max(0,Number(summary?.down)||0);
  const total=up+down;
  if(!total) return t('peepal.no_reactions_yet_check_back_after');
  const ratio=up/total;
  if(ratio>=.8) return t('peepal.overwhelmingly_positive_reception_so_far');
  if(ratio>=.62) return t('peepal.mostly_positive_reception_so_far');
  if(ratio>.42) return t('peepal.a_mixed_reception_so_far');
  if(ratio>.2) return t('peepal.mostly_critical_reception_so_far');
  return t('peepal.strongly_critical_reception_so_far');
}

function renderPeepalReactionBar(q){
  const REACTS = [
    { r: 'like', emoji: '👍' },
    { r: 'love', emoji: '❤️' },
    { r: 'fire', emoji: '🔥' },
    { r: 'think', emoji: '🤔' },
    { r: 'funny', emoji: '😂' },
  ];
  const totals = q?.reactions || {};
  const total = REACTS.reduce((s, x) => s + (Number(totals?.[x.r]) || 0), 0);
  if (!total && !currentUser) return '';
  return REACTS.map((x) => {
    const count = Number(totals?.[x.r]) || 0;
    const mine = q.userReaction === x.r;
    return `<button type="button" class="pc-react-btn peepal-reaction-btn${mine ? ' pc-react-btn--active' : ''}" data-reaction="${x.r}" style="${mine ? 'color:var(--red);background:rgba(230,57,70,.08);' : ''}">${x.emoji}${count ? `<span>${count}</span>` : ''}</button>`;
  }).join('');
}

function refreshPeepalPreviewComments(q){
  if(!Array.isArray(q._comments)) return;
  if(typeof enrichCommentAggregates==='function') enrichCommentAggregates(q._comments);
  if(typeof rankCommentsForPreview==='function'){
    q._previewComments=rankCommentsForPreview(q._comments,{limit:3,viewerUid:currentUser?.uid});
  }
}

function renderPeepalFeedCommentsBlock(q){
  const total=Math.max(Number(q.comments)||0,(q._comments||[]).filter(c=>!c.deleted).length);
  if(typeof renderFeedCommentsPreviewHtml!=='function') return '';
  if(!total){
    return renderFeedCommentsPreviewHtml([],[],{prefix:'peepal',showEmpty:true,postId:q.firestoreId||q.id,scope:peepalPostScope(q)});
  }
  refreshPeepalPreviewComments(q);
  return renderFeedCommentsPreviewHtml(q._comments||[],q._previewComments||[],{
    prefix:'peepal',
    totalCount:total,
    postId:q.firestoreId||q.id,
    scope:peepalPostScope(q),
  });
}

function wirePeepalFeedComments(card,q){
  const openSheet=(opts={})=>{
    if(typeof openPeepalCommentsSheet==='function') openPeepalCommentsSheet(q,opts);
    else openPeepalDetail(q,opts);
  };
  card.querySelectorAll('.feed-comment-row').forEach(row=>{
    const preview=(q._previewComments||q._comments||[]).find((c)=>c.id===row.dataset.commentId);
    const author=preview?.user||{};
    if(typeof wireIdentityTaps==='function' && (author.uid||author.username)){
      wireIdentityTaps(row,author,{
        avatarSel:'.feed-comment-avatar',
        nameSel:'.feed-comment-name',
        context:'peepal',
      });
    }
    row.addEventListener('click',(e)=>{
      if(e.target.closest('.feed-comment-avatar, .feed-comment-name, .cp-identity-avatar, .cp-identity-name')) return;
      e.stopPropagation();
      openSheet({focusCommentId:row.dataset.commentId});
    });
  });
  card.querySelector('.feed-comment-more')?.addEventListener('click',(e)=>{
    e.stopPropagation();
    openSheet();
  });
  card.querySelector('.peepal-feed-add-comment')?.addEventListener('click',(e)=>{
    e.stopPropagation();
    if(!currentUser){
      if(typeof requireSignIn==='function') return requireSignIn(typeof t==='function'?t('auth_sign_in_short'):t('peepal.sign_in_to_continue'));
      return;
    }
    openSheet({focusComposer:true});
  });
}

async function setPeepalCardReaction(q,type){
  const previous=q.userReaction||null;
  const next=previous===type?null:type;
  const prevMap={...(q.reactions||{})};
  q.userReaction=next;
  q.reactions={...(q.reactions||{})};
  if(previous) q.reactions[previous]=Math.max(0,(Number(q.reactions[previous])||0)-1);
  if(next) q.reactions[next]=(Number(q.reactions[next])||0)+1;
  renderPeepalFeed();
  try{
    if(typeof setPeepalReaction==='function'){
      const saved=await setPeepalReaction(q,next ? 'up' : null);
      q.myReaction=saved.myReaction||null;
    }
  }catch(e){
    q.userReaction=previous;
    q.reactions=prevMap;
    if(typeof showToast==='function') showToast(typeof friendlyError==='function'?friendlyError(e):t('cat_reaction_fail'));
  }
  renderPeepalFeed();
}

async function submitPeepalInlineReply(q,parentId,text){
  const clean=String(text||'').trim();
  if(!clean) return;
  if(!Array.isArray(q._comments)) q._comments=[];
  const comment={
    id:typeof newCommentId==='function'?newCommentId():'c_'+Date.now(),
    parentId,
    user:typeof currentCommentUser==='function'?currentCommentUser():{name:tEn('common.you'),avatar:'🪑',uid:currentUser?.uid},
    text:clean,
    time:t('common.just_now_2'),
    pending:true,
  };
  q._comments.push(comment);
  q.comments=(q.comments||0)+1;
  renderPeepalFeed();
  try{
    if(typeof persistContentComment==='function'){
      const saved=await persistContentComment('peepal',q,comment);
      if(saved.persisted&&Number.isFinite(saved.comments)) q.comments=saved.comments;
    }
    comment.pending=false;
    if(typeof showToast==='function') showToast(t('cat_reply_posted'));
  }catch(e){
    q._comments=q._comments.filter(c=>c.id!==comment.id);
    q.comments=Math.max(0,(q.comments||1)-1);
    if(typeof showToast==='function') showToast(typeof friendlyError==='function'?friendlyError(e):t('cat_reply_fail'));
  }
  renderPeepalFeed();
}

function peepalSpeakPayload(q){
  const parts=[String(q.question||'').trim()];
  if(Array.isArray(q.options)&&q.options.length){
    parts.push('Options: '+q.options.map((o,i)=>{
      const label=typeof o==='string'?o:(o?.text||o?.label||'');
      return label?`${i+1}. ${label}`:'';
    }).filter(Boolean).join('. '));
  }
  if(q.tag) parts.push('Tag: '+String(q.tag));
  return parts.filter(Boolean).join('. ');
}

function renderPeepalFeed(){
  const feed=document.getElementById('peepalFeed');if(!feed)return;
  const sorted=[...peepalQuestions]
    .filter(q=>!(typeof isSoftDeleted==='function'?isSoftDeleted(q):q.deleted))
    .filter(q=>!(q.archived===true||q.saveOnly===true))
    .filter(q=>PEEPAL_SEED_CONTENT_ENABLED||!q.isSeedContent)
    .sort((a,b)=>{
      try{
        const lhs = Number(peepalScore(b));
        const rhs = Number(peepalScore(a));
        if(Number.isFinite(lhs-rhs)) return lhs-rhs;
      }catch(e){}
      return (Number(b?.ts)||0)-(Number(a?.ts)||0);
    });
  feed.innerHTML='';
  if(!sorted.length){
    if(typeof renderEmptyState==='function'){
      const signedIn=typeof currentUser!=='undefined'&&currentUser;
      renderEmptyState(feed, {
        icon: (typeof TabElements!=='undefined'&&TabElements.markHtml)?TabElements.markHtml('peepal',40):(typeof iconHtml==='function'?iconHtml('tree',{size:40,className:'cp-icon--empty'}):'🌳'),
        title:t('peepal.no_discussions_yet'),
        message: signedIn
          ? t('peepal.explore_khoj_to_find_people_or')
          : t('peepal.explore_freely_sign_in_when_you'),
        actionLabel:t('common.day0_khoj'),
        onAction:()=>{
          if(typeof setPeepalMode==='function') setPeepalMode('khoj');
          else if(typeof showTab==='function') showTab('peepal');
        },
        secondaryActions: [
          {
            label: signedIn ? t('peepal.ask_a_question') : t('peepal.sign_in_to_ask'),
            onAction:()=>{
              if(!signedIn){
                try{
                  if(typeof stashPendingAction==='function') stashPendingAction('peepal_ask');
                  if(typeof stashPendingDeepLink==='function') stashPendingDeepLink();
                }catch(e){}
                if(typeof openAuthSheet==='function') openAuthSheet('login');
                else if(typeof showAuth==='function') showAuth();
                return;
              }
              if(typeof openPeepalAskSheet==='function') openPeepalAskSheet();
            },
          },
        ],
      });
    }
    return;
  }
  sorted.forEach(q=>{
   try{
    const card=document.createElement('div');card.className='peepal-card';
    const peepalId=q.firestoreId||q.id;
    if(peepalId){ card.setAttribute('data-id',String(peepalId)); card.dataset.postId=String(peepalId); }
    const mediaHtml = typeof renderPeepalAttachmentsHtml==='function'?renderPeepalAttachmentsHtml(q):'';
    const canDelete=currentUser&&(q.user?.uid===currentUser.uid||q.uid===currentUser.uid)&&!q.anonymous;
    const collab = Array.isArray(q.attachments) ? q.attachments.find((a) => a.type === 'collab') : null;
    card.innerHTML = `
      <div class="pc-row">
        <div class="pc-avatar peepal-user-avatar" style="cursor:pointer;">${typeof renderUserAvatarHtml==='function'?renderUserAvatarHtml(q.user,{decorative:true}):(q.user.photoURL?`<img src="${escPeepalText(q.user.photoURL)}" alt="">`:escPeepalText(q.user.avatar||'👤'))}</div>
        <div class="pc-body">
          <div class="pc-meta">
            <span class="pc-name">${typeof formatDisplayNameHtml==='function'?formatDisplayNameHtml(q.user.name,q.user):escPeepalText(q.user.name)}${q.isSample?` <span class="cp-demo-badge">${tHtml('peepal.demo')}</span>`:''}</span>
            <span class="pc-dot">·</span>
            <span class="pc-time">${typeof formatRelativeTime==='function'?formatRelativeTime(q.timeAgo||q.ts):escPeepalText(q.timeAgo||'')}</span>
            ${q.tag?`<span class="pc-tag">${optionLabelHtml('akhbaar.cat', q.tag)}</span>`:''}
            ${collab?.collaborator?.username ? `<span class="pc-tag">@${escPeepalText(collab.collaborator.username)}</span>` : ''}
            <div class="pc-actions-right">
              ${canDelete?`<button class="pc-icon-btn peepal-delete-btn" title="${tHtml('peepal.delete')}" aria-label="${tHtml('peepal.delete')}">${typeof iconHtml==='function'?iconHtml('trash',{size:15}):'🗑️'}</button>`:''}
              ${!canDelete&&q.user?.uid&&q.user.uid!==currentUser?.uid?(()=>{const req=!!(q.user?.friendRequested||q._friendRequested);return`<button class="pc-icon-btn peepal-more-btn" title="${tHtml('common.more')}">${typeof iconHtml==='function'?iconHtml('more-vertical',{size:17}):'⋮'}</button><button class="peepal-friend-btn${req?' is-requested':''}" data-uid="${escPeepalText(q.user.uid||'')}" aria-label="${req?tHtml('peepal.cancel_friend_request'):tHtml('peepal.add_friend')}">${req?'Requested':tHtml('common.add_friend')}</button>`;})():''}
              <button class="pc-icon-btn peepal-speak-btn" data-text="${escPeepalText(peepalSpeakPayload(q))}" title="${tHtml('peepal.listen')}">${typeof iconHtml==='function'?iconHtml('volume',{size:15}):'🔊'}</button>
            </div>
          </div>
          <div class="pc-question">${peepalUgc('peepal_question', q.question, q)}</div>
          ${mediaHtml}
          ${renderPeepalOptions(q)}
          <div class="pc-reaction-row">
            ${renderPeepalReactionBar(q)}
            <button type="button" class="pc-react-btn peepal-open-comments">${typeof iconHtml==='function'?iconHtml('message-circle',{size:14}):'💬'}<span>${q.comments||0}</span></button>
            <button type="button" class="pc-react-btn peepal-share-btn">${typeof iconHtml==='function'?iconHtml('share',{size:14}):'↗️'}</button>
            ${canDelete?`<button type="button" class="pc-react-btn peepal-boost-btn" data-boost-post>${typeof iconHtml==='function'?iconHtml('rocket',{size:14}):'🚀'}</button>`:''}
          </div>
          ${renderPeepalFeedCommentsBlock(q)}
        </div>
      </div>
    `;
    card.querySelectorAll('[data-peepal-opt]').forEach(btn=>{
      btn.addEventListener('click',(e)=>{
        e.stopPropagation();
        const idx=Number(btn.getAttribute('data-peepal-opt'));
        if(Number.isFinite(idx)) answerPeepal(q.id, idx, e);
      });
    });
    card.querySelector('.peepal-form-respond')?.addEventListener('submit',(e)=>{
      e.preventDefault();
      e.stopPropagation();
      submitPeepalForm(q, e.currentTarget);
    });
    card.querySelector('[data-form-view]')?.addEventListener('click',(e)=>{
      e.stopPropagation();
      openPeepalFormResponses(q);
    });
    card.querySelector('.peepal-speak-btn')?.addEventListener('click',(e)=>{
      e.stopPropagation();
      speakText(e.currentTarget.dataset.text, e.currentTarget);
    });
    card.querySelector('.peepal-more-btn')?.addEventListener('click',(e)=>{
      e.stopPropagation();
      if(typeof openContentMenu==='function') openContentMenu(q,{surface:'peepal'});
      else if(typeof openFlagSheet==='function') openFlagSheet(q.user||{uid:q.uid},{postId:q.id,targetType:'peepal'});
      else if(typeof showToast==='function') showToast(t('peepal.report_unavailable'));
    });
    // Wired via listener (not inline onclick) so question text can't break out
    // of an attribute-embedded JS string.
    card.querySelector('.peepal-share-btn')?.addEventListener('click',(e)=>{
      e.stopPropagation();
      if(typeof openShareSheet==='function') openShareSheet(q);
      else if(navigator.share){
        navigator.share({title:'Chaupaal',text:String(q.question||'').slice(0,120)}).catch(()=>{});
      }
    });
    if(typeof wireIdentityTaps==='function' && q.user){
      wireIdentityTaps(card,q.user,{
        avatarSel:'.peepal-user-avatar',
        nameSel:'.pc-name',
        context:'peepal',
      });
    } else {
      const peepalAvatar=card.querySelector('.peepal-user-avatar');
      if(peepalAvatar&&q.user?.uid){
        if(typeof bindProfileLongPress==='function') bindProfileLongPress(peepalAvatar,q.user);
        peepalAvatar.addEventListener('click',(e)=>{
          e.stopPropagation();
          if(typeof tapAvatarFromFeed==='function') tapAvatarFromFeed(q.user,{context:'peepal'});
          else if(typeof openPublicProfile==='function') openPublicProfile(q.user,{uid:q.user.uid,username:q.user.username,context:'peepal'});
        });
      }
    }
    card.querySelectorAll('.peepal-reaction-btn').forEach(btn=>btn.addEventListener('click',(e)=>{
      e.stopPropagation();
      if(btn.disabled)return;
      btn.disabled=true;
      setPeepalCardReaction(q,btn.dataset.reaction);
    }));
    card.querySelector('.peepal-open-comments')?.addEventListener('click',(e)=>{e.stopPropagation();openPeepalCommentsSheet(q);});
    wirePeepalFeedComments(card,q);
    card.querySelector('.peepal-friend-btn')?.addEventListener('click', async (e) => {
      e.stopPropagation();
      const btn = e.currentTarget;
      if (btn.disabled) return;
      btn.disabled = true;
      const wasRequested = btn.classList.contains('is-requested');
      btn.classList.toggle('is-requested', !wasRequested);
      btn.textContent = wasRequested ? t('common.add_friend') : t('common.requested');
      btn.setAttribute('aria-label', wasRequested ? t('peepal.add_friend') : t('peepal.cancel_friend_request'));
      try {
        if (wasRequested) {
          if (typeof cancelFriendRequest === 'function') await cancelFriendRequest(btn.dataset.uid);
          q.user._friendRequested = false; q._friendRequested = false;
        } else {
          if (typeof requestFriend === 'function') await requestFriend(btn.dataset.uid);
          q.user._friendRequested = true; q._friendRequested = true;
          if (typeof showToast === 'function') showToast(t('peepal.friend_request_sent'));
        }
      } catch (err) {
        btn.classList.toggle('is-requested', wasRequested);
        btn.textContent = wasRequested ? t('common.requested') : t('common.add_friend');
        btn.setAttribute('aria-label', wasRequested ? t('peepal.cancel_friend_request') : t('peepal.add_friend'));
        if (typeof showToast === 'function') showToast(typeof friendlyError === 'function' ? friendlyError(err) : t('peepal.could_not_update_request'));
      } finally {
        btn.disabled = false;
      }
    });
    card.querySelector('.peepal-delete-btn')?.addEventListener('click',(e)=>{
      e.stopPropagation();
      if(typeof softDeleteContent!=='function') return;
      softDeleteContent({
        kind:'peepal',
        id:q.id,
        firestoreId:q.firestoreId||null,
        collection:'peepal',
        list:peepalQuestions,
        render:renderPeepalFeed,
        label:t('peepal.question_deleted'),
      });
    });
    card.addEventListener('click',(e)=>{
      if(e.target.closest('button,input,textarea,a,form'))return;
      openPeepalDetail(q);
    });
    feed.appendChild(card);
   }catch(cardErr){
      console.warn('[peepal] card render failed', q?.id, cardErr);
      if(typeof reportClientError==='function'){
        reportClientError({feature:'peepal_card',message:cardErr?.message||String(cardErr),stack:cardErr?.stack||''});
      }
      try{
        const fallback=document.createElement('div');
        fallback.className='peepal-card';
        fallback.innerHTML='<div class="cp-feature-error" role="status">' + tHtml('peepal.couldn_t_show_this_post') + '</div>';
        feed.appendChild(fallback);
      }catch(e){}
   }
  });
  if(peepalLiveMode&&peepalHasMore&&typeof ensureLoadMoreButton==='function'){
    ensureLoadMoreButton(feed,{
      label:t('peepal.load_more_questions'),
      onLoadMore:async()=>{
        await loadPeepalPage({reset:false});
        renderPeepalFeed();
      },
    });
  }
  if(typeof mountMusicCards==='function') mountMusicCards(feed);
  try{
    if(typeof observeFeedImpressions==='function'){
      if(window.__peepalImpressionStop) window.__peepalImpressionStop();
      feed.querySelectorAll('.peepal-card[data-id]').forEach((el,i)=>{ el.dataset.pos=String(i); });
      window.__peepalImpressionStop=observeFeedImpressions(feed,{ surface:'peepal', idAttr:'data-id', objType:'post' });
    }
  }catch(e){}
  // P6: async server rank once per load — skip if already applied to this list
  try{
    const needRank=sorted.length && sorted.filter((q)=>Number.isFinite(Number(q._serverScore))).length < Math.min(3, sorted.length);
    if(typeof requestContentRank==='function' && needRank && !window.__peepalRankInflight){
      window.__peepalRankInflight=true;
      requestContentRank('peepal', sorted, {
        friendUids: typeof followingSet!=='undefined' ? [...followingSet] : [],
        limit: Math.min(40, sorted.length),
      }).then((data)=>{
        window.__peepalRankInflight=false;
        if(!data?.order?.length) return;
        const scoreMap=new Map(data.order.map((r)=>[String(r.id), r]));
        let changed=false;
        peepalQuestions.forEach((q)=>{
          const id=String(q.firestoreId||q.id||'');
          const row=scoreMap.get(id);
          if(row && q._serverScore!==row.score){ q._serverScore=row.score; q._rankExplain=row.explain; changed=true; }
        });
        if(changed) renderPeepalFeed();
      }).catch(()=>{ window.__peepalRankInflight=false; });
    }
  }catch(e){ window.__peepalRankInflight=false; }
}

function renderPeepalAttachmentsHtml(q){
  const bits=[];
  if(q.attachment?.type==='image'){
    const attachmentWidth=Number(q.attachment?.width)||0;
    const attachmentHeight=Number(q.attachment?.height)||0;
    const attachmentHasSize=attachmentWidth>0&&attachmentHeight>0;
    const attachmentWrapAttrs=attachmentHasSize?` data-has-ratio="1" style="--media-ratio:${attachmentWidth}/${attachmentHeight};"`:'';
    const attachmentSizeAttrs=attachmentHasSize?` width="${attachmentWidth}" height="${attachmentHeight}" style="aspect-ratio:${attachmentWidth}/${attachmentHeight};"`:'';
    bits.push(`<div class="peepal-media"${attachmentWrapAttrs}><img src="${typeof mediaUrlFor==='function'?mediaUrlFor({media:q.attachment.data,thumb:q.attachment.thumb},'list'):(q.attachment.thumb||q.attachment.data)}" loading="lazy" decoding="async" alt=""${attachmentSizeAttrs}></div>`);
  } else if(q.attachment?.type==='link'){
    bits.push(`<a class="peepal-link-card" href="${/^https?:\/\//i.test(q.attachment.url||'')?escPeepalText(q.attachment.url):'#'}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()"><div class="peepal-link-thumb">🔗</div><div class="peepal-link-info"><div class="peepal-link-title">${escPeepalText(q.attachment.title)}</div><div class="peepal-link-url">${escPeepalText(q.attachment.url)}</div></div></a>`);
  }
  const atts=Array.isArray(q.attachments)?q.attachments:[];
  atts.forEach((a)=>{
    if(!a||!a.type) return;
    if((a.type==='photo'||a.type==='image')&&(a.url||a.media||a.thumb)&&q.attachment?.type!=='image'){
      bits.push(`<div class="peepal-media"><img src="${escPeepalText(a.thumb||a.media||a.url)}" alt=""></div>`);
    } else if(a.type==='video'&&(a.url||a.media)){
      bits.push(`<div class="peepal-media peepal-media--video"><video src="${escPeepalText(a.media||a.url)}" controls playsinline preload="metadata"${a.thumb?` poster="${escPeepalText(a.thumb)}"`:''}></video></div>`);
    } else if(a.type==='gif'&&(a.url||a.preview)){
      bits.push(`<div class="peepal-media"><img src="${escPeepalText(a.preview||a.url)}" alt="GIF"></div>`);
    } else if(a.type==='music'&&a.song&&typeof renderMusicCard==='function'){
      bits.push(`<div class="peepal-music-slot">${renderMusicCard(a.song,{variant:'chat'})}</div>`);
    } else if(a.type==='link'&&a.url&&q.attachment?.type!=='link'){
      bits.push(`<a class="peepal-link-card" href="${escPeepalText(a.url)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()"><div class="peepal-link-thumb">🔗</div><div class="peepal-link-info"><div class="peepal-link-title">${escPeepalText(a.title||a.url)}</div></div></a>`);
    } else if(a.type==='location'){
      bits.push(`<div class="peepal-loc-chip">${escPeepalText(a.label||t('discovery.location'))}</div>`);
    } else if(a.type==='document'&&a.url){
      bits.push(`<a class="peepal-doc-chip" href="${escPeepalText(a.url)}" target="_blank" rel="noopener">${escPeepalText(a.name||t('discovery.document'))}</a>`);
    }
  });
  return bits.join('');
}

function renderPeepalFormHtml(q){
  const questions=Array.isArray(q.formSchema?.questions)?q.formSchema.questions:[];
  const own=currentUser&&(q.uid===currentUser.uid||q.user?.uid===currentUser.uid)&&!q.anonymous;
  if(own){
    return `<button type="button" class="peepal-submit-btn peepal-form-view" data-form-view="${escPeepalText(q.id)}">${tHtml('peepal.view_responses_count', { count: q.totalResponses||0 })}</button>`;
  }
  if(q.answered){
    return `<div style="font-size:13px;color:var(--muted);padding:4px 0;">${tHtml('peepal.form_submitted_responses', { count: q.totalResponses||0 })}</div>`;
  }
  const fields=questions.map((qq)=>{
    const id=`f_${q.id}_${qq.id}`;
    if(qq.type==='long') return `<label class="peepal-form-field">${peepalUgc('peepal_form_prompt', qq.prompt, q)}${qq.required?' *':''}<textarea data-fid="${escPeepalText(qq.id)}" rows="3" ${qq.required?'required':''}></textarea></label>`;
    if(qq.type==='choice') return `<fieldset class="peepal-form-field"><legend>${peepalUgc('peepal_form_prompt', qq.prompt, q)}${qq.required?' *':''}</legend>${(qq.options||[]).map((o)=>`<label><input type="radio" name="${id}" data-fid="${escPeepalText(qq.id)}" value="${escPeepalText(o)}"> ${peepalUgc('peepal_form_option', o, q)}</label>`).join('')}</fieldset>`;
    if(qq.type==='checks') return `<fieldset class="peepal-form-field"><legend>${peepalUgc('peepal_form_prompt', qq.prompt, q)}${qq.required?' *':''}</legend>${(qq.options||[]).map((o)=>`<label><input type="checkbox" data-fid="${escPeepalText(qq.id)}" value="${escPeepalText(o)}"> ${peepalUgc('peepal_form_option', o, q)}</label>`).join('')}</fieldset>`;
    return `<label class="peepal-form-field">${peepalUgc('peepal_form_prompt', qq.prompt, q)}${qq.required?' *':''}<input type="text" data-fid="${escPeepalText(qq.id)}" ${qq.required?'required':''}></label>`;
  }).join('');
  return `<form class="peepal-form-respond" data-form-post="${escPeepalText(q.id)}">${fields}<button type="submit" class="peepal-submit-btn">${tHtml('peepal.submit')}</button></form>`;
}

function renderPeepalOptions(q){
  try{
    if(q.format==='form') return renderPeepalFormHtml(q);
    const typingSection=(promptText)=>`
      <div class="peepal-typing-section" id="typing_${q.id}" style="${q.answered===false?'display:none;':''}margin-top:10px;border-top:1px solid var(--line);padding-top:10px;">
        <div style="font-size:11px;font-weight:700;color:var(--muted);margin-bottom:6px;">${tHtml('peepal.want_to_add_your_thoughts_optional')}</div>
        <div style="display:flex;gap:6px;">
          <input class="peepal-open-input" style="flex:1;margin:0;" placeholder="${promptText||tHtml('peepal.share_more_about_your_answer')}" id="typing_input_${q.id}">
          <button onclick="submitPeepalTyping('${q.id}',event)" style="padding:8px 12px;background:var(--red);color:#fff;border:none;border-radius:10px;font-weight:700;font-size:12px;cursor:pointer;flex-shrink:0;">→</button>
        </div>
      </div>
    `;

    if(q.format==='open'){
      if(q.answered)return`
        <div style="font-size:13px;color:var(--muted);padding:4px 0;">${tHtml('peepal.response_shared_responses', { count: q.totalResponses||0 })}</div>
        ${q.myTypedAnswer?`<div style="font-size:13px;color:var(--ink);background:var(--cream);border-radius:10px;padding:8px 12px;margin-top:6px;border-inline-start:3px solid var(--red);">${escPeepalText('"'+q.myTypedAnswer+'"')}</div>`:''}
      `;
      return`
        <textarea class="peepal-open-input" placeholder="${tHtml('peepal.share_your_thoughts')}" id="open_${q.id}" rows="2" style="resize:none;min-height:60px;"></textarea>
        <button class="peepal-submit-btn" onclick="submitPeepalOpen('${q.id}')">${tHtml('peepal.post_answer')}</button>
      `;
    }

    const options=Array.isArray(q.options)?q.options:[];
    if(!options.length){
      return`<div class="cp-feature-error" role="status">${tHtml('peepal.no_response_options_for_this_post')}</div>`;
    }
    // Align responses length to options — never assume parallel arrays match
    const responses=options.map((_,i)=>Number(Array.isArray(q.responses)?q.responses[i]:0)||0);
    const total=responses.reduce((a,b)=>a+b,0)||1;
    // Avoid Math.max(...arr) — large option lists can throw RangeError and abort the whole feed
    let maxResp=0;
    for(let i=0;i<responses.length;i++) if(responses[i]>maxResp) maxResp=responses[i];

    const optionsHtml=`<div class="peepal-options">${options.map((o,i)=>{
      const pct=Math.round((responses[i]/total)*100);
      const isTop=responses[i]===maxResp && maxResp>0;
      const isAnswered=q.answered===i;
      const label=peepalUgc('peepal_option', o, q);
      return`<button type="button" class="peepal-opt ${isAnswered?'answered':''} ${isTop&&q.answered!==false?'top':''}" data-peepal-opt="${i}">
        <span>${label}</span>
        ${q.answered!==false?`<span class="peepal-pct">${pct}%</span>`:''}
      </button>${q.answered!==false?`<div class="peepal-opt-bar"><div class="peepal-opt-bar-fill" style="width:${pct}%"></div></div>`:''}`;
    }).join('')}</div>`;

    const typingPrompt=q.format==='binary'?t('peepal.tell_us_why_you_chose_this'):t('peepal.add_your_perspective');
    return optionsHtml + typingSection(typingPrompt);
  }catch(e){
    if(typeof reportClientError==='function'){
      reportClientError({feature:'peepal_options',message:e?.message||String(e),stack:e?.stack||''});
    }
    return`<div class="cp-feature-error" role="status">${tHtml('peepal.couldn_t_show_options_try_again')}</div>`;
  }
}

function escPeepalText(s){
  return String(s??'')
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;');
}

function submitPeepalTyping(id, e){
  if(e)e.stopPropagation();
  const input=document.getElementById(`typing_input_${id}`);
  if(!input||!input.value.trim())return;
  const q=peepalQuestions.find(q=>q.id===id);if(!q)return;
  q.myTypedAnswer=input.value.trim();
  input.value='';
  showToast(t('cat_perspective_added'));
  // Feed to personality engine for matchmaking
  updatePersonalityFromPeepalAnswer(q, q.myTypedAnswer);
  renderPeepalFeed();
}

async function updatePersonalityFromPeepalAnswer(q, typedAnswer){
  // Run async analysis on typed answer (no-op when master AI off)
  if(typeof isAiFeaturesEnabled==='function' && !(await isAiFeaturesEnabled())) return;
  try{
    const data = await callAI({
        tier:'fast', max_tokens:150, feature:'peepal_personality',
        system:'Extract personality signals from a user\'s typed answer to a community question. Return ONLY JSON: {"traits":["list of 1-3 personality traits"],"interests":["topics they care about"],"vibe":"1-word social vibe: intellectual|adventurous|creative|empathetic|humorous|ambitious"}. Be concise.',
        messages:[{role:'user',content:`Question: "${q.question}"\nAnswer: "${typedAnswer}"`}] // i18n-ignore (model input)
      });
    const analysis=JSON.parse((data.content?.[0]?.text||data.text||'{}').replace(/```json|```/g,'').trim());
    // Merge into personality profile
    if(analysis.traits) personalityProfile.traits=[...new Set([...(personalityProfile.traits||[]),...analysis.traits])].slice(0,10);
    if(analysis.interests) personalityProfile.interests=[...new Set([...(personalityProfile.interests||[]),...analysis.interests])].slice(0,15);
    if(analysis.vibe) personalityProfile.lifestyle=analysis.vibe;
    try{localStorage.setItem('chaupaal_personality',JSON.stringify(personalityProfile));}catch(e){}
    if(db&&currentUser) db.collection('users').doc(currentUser.uid).update({personalityProfile}).catch((e)=>{if(typeof reportClientError==='function')reportClientError({feature:'personality_save',message:e?.message||String(e)});});
  }catch(e){}
}


function peepalCapReached(q){
  const cap=q?.responseCap;
  if(cap==null||cap==='unlimited'||cap==='algorithm'||cap==='') return false;
  const n=Number(cap);
  if(!Number.isFinite(n)||n<=0) return false;
  return Number(q.totalResponses||0)>=n;
}

async function persistPeepalAnswer(q, extra){
  const postId=q?.firestoreId||q?.id;
  if(!postId||typeof apiFetch!=='function') return { ok:true, local:true };
  try{
    const env=await apiFetch('/api/peepal-reactions',{
      method:'POST', needAuth:true,
      body: Object.assign({ action:'record_peepal_answer', postId }, extra||{}),
    });
    if(env?.ok===false){
      const code=env?.error?.code;
      if(code==='CAP_REACHED') return { ok:false, cap:true, message: env.error?.message };
      if(code==='ALREADY_ANSWERED') return { ok:false, already:true };
      return { ok:false, message: env.error?.message };
    }
    return { ok:true };
  }catch(e){
    return { ok:false, message: e?.message };
  }
}

function answerPeepal(id,optIdx,e){
  e.stopPropagation();
  const q=peepalQuestions.find(q=>q.id===id);if(!q||q.answered!==false)return;
  if(peepalCapReached(q)){ if(typeof showToast==='function') showToast(t('peepal.this_discussion_is_no_longer_collecting')); return; }
  persistPeepalAnswer(q,{ optionIndex: optIdx }).then((r)=>{
    if(r.cap){ showToast(r.message||t('peepal.responses_are_full')); return; }
    if(!r.ok && !r.already){ /* still paint locally */ }
    if(!q.responses) q.responses=[];
    q.answered=optIdx;q.responses[optIdx]=(q.responses[optIdx]||0)+1;q.totalResponses++;
    renderPeepalFeed();
    setTimeout(()=>{
      const typingEl=document.getElementById(`typing_${id}`);
      if(typingEl){typingEl.style.display='block';document.getElementById(`typing_input_${id}`)?.focus();}
      showToast(t('cat_see_comments'));
    },300);
  });
}

function submitPeepalOpen(id){
  const input=document.getElementById(`open_${id}`);
  if(!input||!input.value.trim())return;
  const q=peepalQuestions.find(q=>q.id===id);if(!q)return;
  if(peepalCapReached(q)){ if(typeof showToast==='function') showToast(t('peepal.this_discussion_is_no_longer_collecting')); return; }
  const text=input.value.trim();
  persistPeepalAnswer(q,{ text }).then((r)=>{
    if(r.cap){ showToast(r.message||t('peepal.responses_are_full')); return; }
    q.answered=true;q.totalResponses++;
    q.myTypedAnswer=text;
    renderPeepalFeed();
    showToast(t('cat_response_in'));
  });
}

async function submitPeepalForm(q, form){
  if(!q||!form) return;
  if(peepalCapReached(q)){ showToast(t('peepal.this_discussion_is_no_longer_collecting')); return; }
  const answers={};
  q.formSchema?.questions?.forEach((qq)=>{
    if(qq.type==='checks'){
      answers[qq.id]=[...form.querySelectorAll(`[data-fid="${qq.id}"]:checked`)].map((el)=>el.value);
    } else if(qq.type==='choice'){
      answers[qq.id]=form.querySelector(`[data-fid="${qq.id}"]:checked`)?.value||'';
    } else {
      answers[qq.id]=form.querySelector(`[data-fid="${qq.id}"]`)?.value||'';
    }
  });
  const postId=q.firestoreId||q.id;
  try{
    const env=await apiFetch('/api/peepal-reactions',{
      method:'POST', needAuth:true,
      body:{ action:'submit_form', postId, answers },
    });
    if(env?.ok===false){
      showToast(env.error?.message||t('peepal.couldn_t_submit'));
      return;
    }
    q.answered=true;q.totalResponses++;
    renderPeepalFeed();
    showToast(t('peepal.response_sent'));
  }catch(e){
    showToast(t('peepal.couldn_t_submit'));
  }
}

async function openPeepalFormResponses(q){
  const postId=q.firestoreId||q.id;
  if(!postId||typeof apiFetch!=='function') return;
  try{
    const env=await apiFetch('/api/peepal-reactions',{
      method:'POST', needAuth:true,
      body:{ action:'list_form_responses', postId },
    });
    const data=env?.data||env||{};
    const items=data.items||[];
    const qs=data.formSchema?.questions||q.formSchema?.questions||[];
    const sheet=document.createElement('div');
    sheet.className='peepal-ask-sheet open';
    sheet.innerHTML=`<div class="peepal-ask-header"><button type="button" data-close style="border:0;background:none;font-size:18px;">✕</button><div class="peepal-ask-title">${tHtml('peepal.responses')}</div><span></span></div>
      <div class="peepal-ask-body">${items.length?items.map((it)=>`<div class="peepal-form-resp">${qs.map((qq)=>`<p><strong>${escPeepalText(qq.prompt)}</strong><br>${escPeepalText(Array.isArray(it.answers?.[qq.id])?it.answers[qq.id].join(', '):(it.answers?.[qq.id]||'—'))}</p>`).join('')}</div>`).join(''):'<p class="peepal-compat-empty">' + tHtml('peepal.no_responses_yet') + '</p>'}</div>`;
    document.querySelector('.device')?.appendChild(sheet);
    sheet.querySelector('[data-close]')?.addEventListener('click',()=>sheet.remove());
  }catch(e){
    showToast(t('peepal.couldn_t_load_responses'));
  }
}

/** Persist segment fulfilled count via payments/reactions API (cascade tracking). */
async function recordPeepalSegmentResponse(q){
  const postId=q?.firestoreId||q?.id;
  if(!postId||!q?.audienceSegments?.length) return;
  if(typeof apiFetch!=='function') return;
  try{
    await apiFetch('/api/peepal-reactions',{
      method:'POST', needAuth:true,
      body:{ action:'record_segment_response', postId },
    });
  }catch(e){}
}

/** Poster-only Boost — honest coming-soon via unified payments scaffold. Never fakes a charge. */
async function openPeepalBoostComingSoon(q){
  const postId=q?.firestoreId||q?.id;
  if(!postId){ showToast(t('cat_boost_soon_short')); return; }
  if(typeof showToast==='function') showToast(t('cat_boost_checking'));
  try{
    if(typeof apiFetch!=='function'){
      showToast(t('cat_boost_not_live'));
      return;
    }
    const envelope=await apiFetch('/api/peepal-reactions',{
      method:'POST', needAuth:true,
      body:{ action:'boost_post', postId, amountPaise:9900, label:tEn('peepal.boost_peepal_post') },
    });
    const data=envelope?.data||envelope||{};
    if(data.comingSoon || data.status==='coming_soon'){
      showToast(t('cat_boost_nothing'));
      return;
    }
    showToast(data.message||t('peepal.boost_unavailable_right_now_nothing_was'));
  }catch(e){
    showToast(t('cat_boost_nothing'));
  }
}
window.openPeepalBoostComingSoon=openPeepalBoostComingSoon;
window.recordPeepalSegmentResponse=recordPeepalSegmentResponse;
window.submitPeepalOpen=submitPeepalOpen;
window.answerPeepal=answerPeepal;
// Feed-render boundary (CONVENTIONS 4c) — dynamic list from network content
if (typeof safeFeature === 'function') renderPeepalFeed = safeFeature('peepal_feed', renderPeepalFeed);

function openPeepalCommentsSheet(q,{focusCommentId=null,focusComposer=false}={}){
  const sheet=document.getElementById('peepalCommentsSheet');
  if(!sheet) return openPeepalDetail(q,{focusCommentId,focusComposer});
  const canLoadPersistentComments = typeof socialContentCanPersist === 'function' && socialContentCanPersist('peepal', q);
  if(!Array.isArray(q._comments)) q._comments = canLoadPersistentComments ? [] : SAMPLE_COMMENTS.map(c=>({...c}));
  const comments=q._comments;
  let replyTo=null;
  let layerHandle=null;
  const close=()=>{
    if(typeof closeAiKeyboard==='function') closeAiKeyboard();
    sheet.classList.remove('open');
    setTimeout(()=>{ if(!sheet.classList.contains('open')) sheet.classList.add('hidden'); },220);
  };
  sheet.classList.remove('hidden');
  sheet.innerHTML=`
    <div class="social-comments-handle" aria-hidden="true"></div>
    <div class="social-comments-header">
      <div>
        <div class="social-comments-title">${typeof t==='function'?t('comment_sheet_title'):tHtml('common.comment_sheet_title')}</div>
        <div class="social-comments-subtitle">${q.comments||0} on ${q.user?.name||tHtml('peepal.this_post')}</div>
      </div>
      <button type="button" class="social-comments-close cp-tap-target" data-close-comments aria-label="${tHtml('peepal.close_comments')}">✕</button>
    </div>
    <div class="social-comments-body">
      <div class="social-comments-context">
        <strong>${typeof formatDisplayNameHtml==='function'?formatDisplayNameHtml(q.user?.name||t('peepal.post'),q.user):(q.user?.name||tHtml('peepal.post'))}</strong>
        <span>${peepalUgc('peepal_question', q.question||'', q)}</span>
      </div>
      <div id="peepalSheetCommentsList" class="comments-list"></div>
    </div>
    <div id="peepalSheetReplyHint" class="comment-reply-hint hidden"></div>
    <div class="social-comments-composer">
      <input class="comment-input" id="peepalSheetCommentInput" placeholder="${typeof t==='function'?t('comment_add_placeholder'):tHtml('common.comment_add_placeholder')}">
      <button class="btn btn--primary comment-send cp-tap-target" id="peepalSheetCommentSend">${tHtml('peepal.post')}</button>
    </div>
  `;
  if(typeof openLayer==='function') layerHandle=openLayer(sheet, close, { role:'dialog', remove:false, label: typeof t==='function'?t('comment_sheet_title'):t('common.comment_sheet_title') });
  sheet.querySelector('[data-close-comments]')?.addEventListener('click',()=>layerHandle?layerHandle.close():close());
  requestAnimationFrame(()=>sheet.classList.add('open'));
  try{
    const pid=q.firestoreId||q.id;
    if(pid&&typeof buildDeepLink==='function'&&typeof setNavLayerUrl==='function') setNavLayerUrl(sheet, buildDeepLink('post',pid));
  }catch(e){}

  const listEl=sheet.querySelector('#peepalSheetCommentsList');
  const hint=sheet.querySelector('#peepalSheetReplyHint');
  const input=sheet.querySelector('#peepalSheetCommentInput');
  const send=sheet.querySelector('#peepalSheetCommentSend');
  const commentActions=typeof createCommentActionHandlers==='function'
    ? createCommentActionHandlers({collection:'peepal',content:q,comments,refresh:refreshComments})
    : {};

  function clearReply(){
    replyTo=null;
    if(hint){ hint.classList.add('hidden'); hint.innerHTML=''; }
  }

  function refreshComments(){
    refreshPeepalPreviewComments(q);
    listEl.innerHTML = typeof renderCommentsHtml === 'function'
      ? renderCommentsHtml(comments,{ surface:'peepal', previewReplies:2, scope:'public' })
      : '';
    if(typeof wireCommentsList==='function'){
      wireCommentsList(listEl, comments, {
        ...commentActions,
        surface:'peepal',
        collection:'peepal',
        content:q,
        onReply(parentId){
          replyTo=parentId;
          const parent=comments.find((c)=>c.id===parentId);
          if(hint){
            hint.classList.remove('hidden');
            const name=parent?.user?.name||'comment';
            hint.innerHTML = `Replying to <strong>${typeof formatDisplayNameHtml==='function'?formatDisplayNameHtml(name,parent?.user):name}</strong> <button type="button" id="cancelPeepalSheetReply">${typeof t==='function'?t('cancel'):tHtml('common.cancel')}</button>`;
            hint.querySelector('#cancelPeepalSheetReply')?.addEventListener('click', clearReply);
          }
          const mention = parent?.user?.username || parent?.user?.name?.split?.(' ')?.[0];
          if(input && mention && !String(input.value||'').trim()) input.value = `@${mention} `;
          input?.focus();
        },
      });
    }
    renderPeepalFeed();
  }

  refreshComments();
  // Warm comment cache paint
  if (typeof commentMsgCache?.get === 'function') {
    const postId = q.firestoreId || q.id;
    commentMsgCache.get('peepal', postId).then((cached) => {
      if (!cached?.comments?.length || comments.length) return;
      comments.splice(0, comments.length, ...cached.comments);
      q._comments = comments;
      refreshComments();
    }).catch(() => {});
  }
  if (canLoadPersistentComments && typeof loadContentComments === 'function') {
    if (send) send.disabled = true;
    if (!listEl.querySelector('.comment-item') && typeof renderSkeleton === 'function') renderSkeleton(listEl, { variant: 'list', count: 3 });
    loadContentComments('peepal', q, {limit:25})
      .then(async (loaded) => {
        if (!Array.isArray(loaded)) return;
        comments.splice(0, comments.length, ...loaded);
        q._comments = comments;
        if (typeof enrichUsersWithProfileType === 'function') {
          await enrichUsersWithProfileType(comments.map((c) => c.user).filter(Boolean));
        }
        refreshComments();
        if (typeof commentMsgCache?.put === 'function') {
          commentMsgCache.put('peepal', q.firestoreId || q.id, comments).catch(() => {});
        }
      })
      .catch((err) => {
        if (typeof renderErrorState === 'function') {
          renderErrorState(listEl, {
            title: t('peepal.couldn_t_load_comments'),
            message: typeof friendlyError === 'function' ? friendlyError(err) : t('common.please_try_again'),
            onRetry: () => openPeepalCommentsSheet(q,{focusCommentId,focusComposer}),
          });
        }
      })
      .finally(() => {
        if (send) send.disabled = false;
        if(focusCommentId && typeof focusCommentRow==='function') focusCommentRow(listEl,focusCommentId);
      });
  }

  send?.addEventListener('click', async () => {
    if(!currentUser){
      if(typeof requireSignIn==='function') return requireSignIn(typeof t==='function'?t('auth_sign_in_short'):t('peepal.sign_in_to_continue'));
      return;
    }
    const txt = input?.value?.trim();
    if (!txt) return;
    const id = typeof newCommentId === 'function' ? newCommentId() : 'c_' + Date.now();
    const c = {
      id,
      parentId: replyTo || null,
      user: typeof currentCommentUser === 'function' ? currentCommentUser() : { name: userProfile?.name || 'You', avatar: '🪑' },
      text: txt,
      time: t('common.just_now_2'),
      pending: true,
      likeCount:0,
      replyCount:0,
    };
    const apply = () => {
      comments.push(c);
      q.comments = (q.comments || 0) + 1;
      if(input) input.value = '';
      clearReply();
      refreshComments();
    };
    const revert = () => {
      const i = comments.findIndex((x) => x.id === id);
      if (i >= 0) comments.splice(i, 1);
      q.comments = Math.max(0, (q.comments || 1) - 1);
      refreshComments();
    };
    if (typeof runOptimistic === 'function') {
      await runOptimistic({
        apply,
        revert,
        commit: async () => {
          if (typeof assertRateLimit === 'function') await assertRateLimit('comment');
          if (typeof persistContentComment === 'function') {
            const saved = await persistContentComment('peepal', q, c);
            if (saved.persisted && Number.isFinite(saved.comments)) q.comments = saved.comments;
          }
          c.pending = false;
          refreshComments();
          if (typeof commentMsgCache?.put === 'function') {
            commentMsgCache.put('peepal', q.firestoreId || q.id, comments).catch(() => {});
          }
        },
      });
    } else {
      apply();
      c.pending = false;
      refreshComments();
    }
  });

  setTimeout(()=>{
    if(input) wireAiKbToInput(input,t('peepal.peepal_question_slice', { slice: q.question.slice(0,80) }));
    if(focusComposer) input?.focus();
    if(focusCommentId && typeof focusCommentRow==='function') focusCommentRow(listEl,focusCommentId);
  },100);
}

/** Open a Peepal discussion by id (Mashhoor tiles, deeplinks). */
async function openPeepalPost(postId, opts) {
  const id = String(postId || '').trim();
  if (!id) {
    if (typeof showToast === 'function') showToast(t('peepal.discussion_unavailable'));
    return;
  }
  let q =
    (typeof peepalQuestions !== 'undefined' && Array.isArray(peepalQuestions)
      ? peepalQuestions.find((x) => x.id === id || x.firestoreId === id)
      : null) || null;
  if (!q && db) {
    try {
      const snap = await db.collection('peepal').doc(id).get();
      if (snap.exists) {
        q = mapPeepalDoc({ id: snap.id, ...snap.data() });
        if (typeof enrichUsersWithProfileType === 'function' && q.user) {
          await enrichUsersWithProfileType([q.user]);
        }
      }
    } catch (e) {
      console.warn('[peepal] openPeepalPost', e?.message || e);
    }
  }
  if (!q || q.deleted || q.archived || q.saveOnly) {
    if (typeof showToast === 'function') showToast(t('peepal.discussion_unavailable'));
    return;
  }
  openPeepalDetail(q, opts || {});
}
window.openPeepalPost = openPeepalPost;

function openPeepalDetail(q,{focusCommentId=null,focusComposer=false}={}){
  const detail=document.getElementById('peepalDetail');
  detail.classList.remove('hidden');
  requestAnimationFrame(()=>detail.classList.add('open'));
  const canLoadPersistentComments = typeof socialContentCanPersist === 'function' && socialContentCanPersist('peepal', q);
  if(!Array.isArray(q._comments)) q._comments = canLoadPersistentComments ? [] : SAMPLE_COMMENTS.map(c=>({...c}));
  const comments = q._comments;
  const attachmentWidth=Number(q.attachment?.width)||0;
  const attachmentHeight=Number(q.attachment?.height)||0;
  const attachmentHasSize=attachmentWidth>0&&attachmentHeight>0;
  const attachmentWrapAttrs=attachmentHasSize?` data-has-ratio="1" style="margin:12px 0;--media-ratio:${attachmentWidth}/${attachmentHeight};"`:' style="margin:12px 0;"';
  const attachmentSizeAttrs=attachmentHasSize?` width="${attachmentWidth}" height="${attachmentHeight}" style="width:100%;aspect-ratio:${attachmentWidth}/${attachmentHeight};border-radius:12px;"`:' style="width:100%;border-radius:12px;"';
  let replyTo = null;
  const isOwner = !!(currentUser && (q.uid === currentUser.uid || q.user?.uid === currentUser.uid));
  detail.innerHTML=`
    <div class="peepal-detail-header">
      <button class="peepal-detail-back cp-tap-target cp-back-btn" id="peepalDetailBack" aria-label="${tHtml('common.back')}">${typeof iconHtml==='function'?iconHtml('arrow-left',{size:22}):''}</button>
      <div class="peepal-detail-title" style="display:flex;align-items:center;gap:8px;">${(typeof TabElements!=='undefined'&&TabElements.markHtml)?TabElements.markHtml('peepal',20):(typeof iconHtml==='function'?iconHtml('tree',{size:20}):'🌳')} Peepal</div>
      <div class="peepal-detail-actions">
        ${isOwner ? `<button type="button" class="peepal-detail-action-btn" data-peepal-edit aria-label="${tHtml('peepal.edit')}">${typeof iconHtml==='function'?iconHtml('pen',{size:18}):tHtml('peepal.edit')}</button>` : ''}
        <button type="button" class="peepal-detail-action-btn" data-peepal-share aria-label="${tHtml('common.share')}">${typeof iconHtml==='function'?iconHtml('share',{size:18}):tHtml('common.share')}</button>
      </div>
    </div>
    <div class="peepal-detail-body">
      <div class="peepal-card-header" style="padding:0 0 12px;">
        <div class="peepal-user-avatar">${escPeepalText(q.user.avatar||'👤')}</div>
        <div>
          <div class="peepal-user-name">${typeof formatDisplayNameHtml==='function'?formatDisplayNameHtml(q.user.name,q.user):escPeepalText(q.user.name)}</div>
          <div class="peepal-user-meta">${escPeepalText(q.user.city||'')} · ${escPeepalText(typeof formatRelativeTime==='function'?formatRelativeTime(q.timeAgo||q.ts):q.timeAgo)}</div>
        </div>
      </div>
      <div class="peepal-question-text">${peepalUgc('peepal_question', q.question, q)}</div>
      ${q.attachment?.type==='image'?`<div class="peepal-media"${attachmentWrapAttrs}><img src="${typeof mediaUrlFor==='function'?mediaUrlFor({media:q.attachment.data,thumb:q.attachment.thumb},'detail'):(q.attachment.data||q.attachment.thumb)}" alt="${tHtml('peepal.image_for_post', { name: q.user?.name||'Peepal' })}" decoding="async"${attachmentSizeAttrs}></div>`:''}
      ${renderPeepalOptions(q)}
      ${renderPeepalReactionBar(q)}
      <div style="height:16px;"></div>
      <div class="spark-nudge">
        <div class="spark-nudge-text">👋 ${tHtml('peepal.name_would_love_your_thoughts', { name: { html: '<strong><bdi>' + escPeepalText((q.user.name||'').split(' ')[0]) + '</bdi></strong>' } })}</div>
        <button type="button" class="spark-nudge-btn" data-say-hi>${tHtml('common.message')}</button>
      </div>
      <div style="font-size:13px;font-weight:700;margin-bottom:12px;">${tHtml('peepal.comments_count_title', { count: q.comments || 0 })}</div>
      <div id="peepalCommentsList" class="comments-list">
        ${typeof renderCommentsHtml==='function'?renderCommentsHtml(comments,{ scope:'public' }):''}
      </div>
    </div>
    <div id="peepalReplyHint" class="comment-reply-hint hidden"></div>
    <div class="comment-input-bar">
      <input class="comment-input" id="commentInput" placeholder="${tHtml('peepal.add_a_comment')}">
      <button class="btn btn--primary comment-send cp-tap-target" id="commentSend">${tHtml('peepal.post')}</button>
    </div>
  `;
  const closeDetail=()=>{
    if(typeof closeAiKeyboard==='function') closeAiKeyboard();
    detail.classList.remove('open');setTimeout(()=>{ if(!detail.classList.contains('open')) detail.classList.add('hidden'); },300);
    try{ if(typeof restoreAppShell==='function') restoreAppShell('peepal_detail_back'); }catch(e){}
  };
  if(typeof pushNavLayer==='function') pushNavLayer(detail, closeDetail);
  document.getElementById('peepalDetailBack').addEventListener('click',()=>{
    if(typeof removeNavLayer==='function') removeNavLayer(detail);
    closeDetail();
  });
  detail.querySelector('[data-peepal-edit]')?.addEventListener('click',(e)=>{
    e.stopPropagation();
    if(typeof openPeepalEditSheet==='function') openPeepalEditSheet(q);
  });
  detail.querySelector('[data-peepal-share]')?.addEventListener('click',(e)=>{
    e.stopPropagation();
    if(typeof openShareSheet==='function') openShareSheet(q);
  });
  if(typeof wireIdentityTaps==='function' && q.user){
    wireIdentityTaps(detail,q.user,{
      avatarSel:'.peepal-user-avatar',
      nameSel:'.peepal-user-name',
      context:'peepal',
    });
  }
  detail.querySelector('[data-say-hi]')?.addEventListener('click',async(e)=>{
    e.preventDefault();
    e.stopPropagation();
    const author=q.user||{};
    const uid=author.uid||author.id||null;
    if(!currentUser){
      if(typeof showGuestSignInBanner==='function') showGuestSignInBanner();
      if(typeof showAuth==='function') showAuth();
      else if(typeof showToast==='function') showToast(t('peepal.sign_in_to_message'));
      return;
    }
    if(!uid){
      if(typeof showToast==='function') showToast(t('peepal.can_t_message_this_person_yet'));
      return;
    }
    if(uid===currentUser.uid){
      if(typeof showToast==='function') showToast(t('peepal.that_s_your_own_post'));
      return;
    }
    if(typeof dismissedUids!=='undefined'&&dismissedUids instanceof Set&&dismissedUids.has(uid)){
      if(typeof showToast==='function') showToast(t('peepal.you_ve_blocked_this_person'));
      return;
    }
    if(typeof openDmWithSharedHello==='function'){
      await openDmWithSharedHello({
        uid,
        name:author.name||t('common.friend'),
        avatar:author.avatar||'👤',
        starterText:'Hi!',
        origin:'peepal_say_hi',
        peerProfileType:author.profileType||null,
      });
    } else if(typeof showToast==='function'){
      showToast(t('peepal.messaging_unavailable'));
    }
  });
  detail.querySelectorAll('[data-peepal-opt]').forEach(btn=>{
    btn.addEventListener('click',(e)=>{
      e.stopPropagation();
      const idx=Number(btn.getAttribute('data-peepal-opt'));
      if(Number.isFinite(idx)) answerPeepal(q.id, idx, e);
    });
  });
  try{
    const pid=q.firestoreId||q.id;
    if(pid&&typeof buildDeepLink==='function'&&typeof setNavLayerUrl==='function') setNavLayerUrl(detail, buildDeepLink('post',pid));
  }catch(e){}

  const listEl = document.getElementById('peepalCommentsList');
  const hint = document.getElementById('peepalReplyHint');
  const input = document.getElementById('commentInput');
  const commentSend = document.getElementById('commentSend');
  const commentActions=typeof createCommentActionHandlers==='function'
    ? createCommentActionHandlers({collection:'peepal',content:q,comments,refresh:refreshComments})
    : {};
  detail.querySelectorAll('.peepal-reaction-btn').forEach(btn=>btn.addEventListener('click',(e)=>{
    e.stopPropagation();
    detail.classList.remove('open');
    setTimeout(()=>detail.classList.add('hidden'),300);
    setPeepalCardReaction(q,btn.dataset.reaction);
  }));

  function refreshComments() {
    if (!listEl) return;
    listEl.innerHTML = typeof renderCommentsHtml === 'function' ? renderCommentsHtml(comments,{ scope:'public' }) : '';
    if (typeof wireCommentsList === 'function') {
      wireCommentsList(listEl, comments, {
        ...commentActions,
        onReply(parentId) {
          replyTo = parentId;
          const parent = comments.find((c) => c.id === parentId);
          if (hint) {
            hint.classList.remove('hidden');
            hint.innerHTML = `${tHtml('common.replying_to', { name: { html: '<strong>' + (typeof formatDisplayNameHtml==='function'?formatDisplayNameHtml(parent?.user?.name||t('common.someone'),parent?.user):tHtml('common.someone_name', { name: parent?.user?.name||t('common.someone') })) + '</strong>' } })} <button type="button" id="cancelPeepalReply">${tHtml('common.cancel')}</button>`;
            hint.querySelector('#cancelPeepalReply')?.addEventListener('click', () => {
              replyTo = null;
              hint.classList.add('hidden');
              hint.innerHTML = '';
            });
          }
          input?.focus();
        },
      });
    }
  }
  refreshComments();
  if (canLoadPersistentComments && typeof loadContentComments === 'function') {
    if (commentSend) commentSend.disabled = true;
    if (typeof renderSkeleton === 'function') renderSkeleton(listEl, { variant: 'list', count: 3 });
    loadContentComments('peepal', q)
      .then(async (loaded) => {
        if (!Array.isArray(loaded)) return;
        comments.splice(0, comments.length, ...loaded);
        q._comments = comments;
        if (typeof enrichUsersWithProfileType === 'function') {
          await enrichUsersWithProfileType(comments.map((c) => c.user).filter(Boolean));
        }
        refreshComments();
      })
      .catch((err) => {
        if (typeof renderErrorState === 'function') {
          renderErrorState(listEl, {
            title: t('peepal.couldn_t_load_comments'),
            message: typeof friendlyError === 'function' ? friendlyError(err) : t('common.please_try_again'),
            onRetry: () => openPeepalDetail(q),
          });
        }
      })
      .finally(() => {
        if (commentSend) commentSend.disabled = false;
        if(focusCommentId){
          listEl?.querySelector(`[data-cid="${focusCommentId}"]`)?.scrollIntoView({behavior:'smooth',block:'center'});
        }
      });
  }

  commentSend.addEventListener('click', async () => {
    if (!input.value.trim()) return;
    const txt = input.value.trim();
    const id = typeof newCommentId === 'function' ? newCommentId() : 'c_' + Date.now();
    const c = {
      id,
      parentId: replyTo || null,
      user: typeof currentCommentUser === 'function' ? currentCommentUser() : { name: userProfile?.name || 'You', avatar: '🪑' },
      text: txt,
      time: t('common.just_now_2'),
      pending: true,
    };
    const apply = () => {
      comments.push(c);
      q.comments = (q.comments || 0) + 1;
      input.value = '';
      replyTo = null;
      if (hint) {
        hint.classList.add('hidden');
        hint.innerHTML = '';
      }
      const title = detail.querySelector('.peepal-detail-body > div[style*="font-weight:700"]');
      // refresh count label roughly
      detail.querySelectorAll('.peepal-detail-body > div').forEach((el) => {
        if (el.textContent && el.textContent.startsWith('Comments')) el.textContent = t('peepal.comments_comments', { comments: q.comments });
      });
      refreshComments();
    };
    const revert = () => {
      const i = comments.findIndex((x) => x.id === id);
      if (i >= 0) comments.splice(i, 1);
      q.comments = Math.max(0, (q.comments || 1) - 1);
      refreshComments();
    };
    if (typeof runOptimistic === 'function') {
      await runOptimistic({
        apply,
        revert,
        commit: async () => {
          if (typeof assertRateLimit === 'function') await assertRateLimit('comment');
          if (typeof persistContentComment === 'function') {
            const saved = await persistContentComment('peepal', q, c);
            if (saved.persisted) {
              c.persisted = true;
              if (Number.isFinite(saved.comments)) q.comments = saved.comments;
            }
          }
          c.pending = false;
          refreshComments();
        },
      });
    } else {
      apply();
      c.pending = false;
    }
  });
  setTimeout(()=>{
    const ci=document.getElementById('commentInput');
    if(ci) wireAiKbToInput(ci,t('peepal.peepal_question_slice', { slice: q.question.slice(0,80) }));
    if(focusComposer) ci?.focus();
    if(focusCommentId) listEl?.querySelector(`[data-cid="${focusCommentId}"]`)?.scrollIntoView({behavior:'smooth',block:'center'});
  },100);
}

// openPeepalAskSheet moved below

