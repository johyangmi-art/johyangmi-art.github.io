(() => {
  'use strict';
  const data = window.PORTFOLIO;
  const $ = id => document.getElementById(id);
  const translations = {
    ko: {skip:'본문으로 이동', menu:'메뉴', works:'작품', exhibitions:'전시', projects:'프로젝트', about:'작가', contact:'연락처', practice:'작가 아카이브', viewworks:'작품 보기', selectedworks:'주요 작품', worknote:'도자 조각과 설치, 일상의 흔적.', archive:'전체 전시 이력', projectnote:'지역, 장소, 사람을 연결하는 작업.', artisttitle:'작가 소개', aboutcaption:'플라스틱 스투파, 설치 과정 · 2026', cv:'이력', copyright:'© 조향미. 작품 및 이미지의 권리는 각 저작권자에게 있습니다.', top:'맨 위로 ↑', all:'전체', video:'프로젝트 영상 보기', close:'닫기', empty:'등록된 자료가 없습니다.'},
    en: {skip:'Skip to content', menu:'Menu', works:'Works', exhibitions:'Exhibitions', projects:'Projects', about:'About', contact:'Contact', practice:'Artist archive', viewworks:'View works', selectedworks:'Selected works', worknote:'Ceramic sculpture, installation, and traces of everyday life.', archive:'Full exhibition history', projectnote:'Work connecting communities, places and people.', artisttitle:'About the artist', aboutcaption:'Plastic Stupa, installation process · 2026', cv:'Curriculum vitae', copyright:'© Jo Hyangmi. Rights in artworks and images belong to their respective owners.', top:'Back to top ↑', all:'All works', video:'View project video', close:'Close', empty:'No entries yet.'}
  };
  let lang = 'ko';
  try { lang = localStorage.getItem('jo-hyangmi-language') === 'en' ? 'en' : 'ko'; } catch (_) {}
  let currentSeries = 'all';
  let currentDetail = null;
  let lastFocus = null;
  let previousAnchor = '#works';
  translations.ko.home = '홈';
  translations.en.home = 'Home';
  const pages = ['home','works','exhibitions','projects','about','cv','contact'];
  const listingPage = type => ({work:'works',exhibition:'exhibitions',project:'projects'})[type];
  function showPage(page) {
    if(!pages.includes(page) || (page==='contact' && $('contact').hidden)) page='home';
    const changed = document.body.dataset.page!==page;
    document.body.dataset.page=page;
    pages.forEach(id=>$(id).classList.toggle('active-page',id===page));
    $('nav').querySelectorAll('a').forEach(a=>{
      if(a.hash==='#'+page) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    });
    if(changed) window.scrollTo(0,0);
  }
  const t = key => translations[lang][key] || key;
  const bi = (obj, key) => lang === 'en' ? (obj[key+'En'] || obj[key] || '') : (obj[key] || obj[key+'En'] || '');
  function element(tag, className, content) {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (content != null && content !== '') n.textContent = content;
    return n;
  }
  function image(src, alt, lazy = true) {
    const n = element('img'); n.src = src || ''; n.alt = alt || '';
    if (lazy) n.loading='lazy'; n.decoding='async'; return n;
  }
  function card(item, type) {
    const article = element('article', `card-wrap ${type}-card`);
    const button = element('button','card'); button.type='button';
    button.setAttribute('aria-label', bi(item,'title'));
    const visual = element('div','card-image');
    if (item.cover) visual.append(image(item.cover, bi(item,'title')));
    else visual.classList.add('no-cover');
    const cap=element('div','card-caption'); const text=element('div');
    if(type !== 'work' && bi(item,'kind')) text.append(element('span','card-badge',bi(item,'kind')));
    text.append(element('h3','card-title',bi(item,'title')));
    const metadata = type === 'work' ? bi(item,'material') : [bi(item,'date')||item.year,bi(item,'venue')].filter(Boolean).join(' · ');
    if(metadata) text.append(element('p','card-meta',metadata));
    cap.append(text);
    if(type==='work' && item.year) cap.append(element('span','card-year',item.year));
    button.append(visual,cap);
    button.addEventListener('click',()=>openDetail(type,item,true));
    article.append(button); return article;
  }
  function renderFilters() {
    const series = new Map();
    data.works.forEach(w=>{ if(w.series) series.set(w.series,lang==='en'?(w.seriesEn||w.series):w.series); });
    if(currentSeries !== 'all' && !series.has(currentSeries)) currentSeries='all';
    $('filters').replaceChildren();
    [['all',t('all')],...series].forEach(([key,label])=>{
      const b=element('button',`filter${key===currentSeries?' active':''}`,label); b.type='button'; b.setAttribute('aria-pressed',key===currentSeries?'true':'false');
      b.onclick=()=>{currentSeries=key;renderFilters();renderWorks();}; $('filters').append(b);
    });
  }
  function renderWorks() {
    const works = currentSeries==='all'?data.works:data.works.filter(item=>item.series===currentSeries);
    const latestYear = item => Math.max(0, ...(String(item.year || '').match(/\b\d{4}\b/g) || []).map(Number));
    const orderedWorks = [...works].sort((a,b)=>latestYear(b)-latestYear(a));
    $('works-grid').classList.toggle('is-all',currentSeries==='all');
    $('works-grid').replaceChildren(...orderedWorks.map(w=>card(w,'work')));
    if(!works.length) $('works-grid').append(element('p','card-meta',t('empty')));
  }
  function renderCV() {
    const opened=new Set(Array.from($('cv-groups').querySelectorAll('details[open]')).map(n=>n.dataset.title));
    $('cv-groups').replaceChildren();
    data.cv.forEach((group,i)=>{
      const details=element('details'); details.dataset.title=group.title;
      if(opened.size?opened.has(group.title):i<2) details.open=true;
      details.append(element('summary','',bi(group,'title')));
      const list=element('ul','cv-list'); group.entries.forEach(entry=>{
        const li=element('li');li.append(element('time','',entry.year), element('span','',bi(entry,'text')));list.append(li);
      }); details.append(list); $('cv-groups').append(details);
    });
  }
  function renderContact() {
    const a=data.artist; $('contact-links').replaceChildren();
    if(a.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.email)){
      const l=element('a','text-link',a.email);l.href='mailto:'+a.email;$('contact-links').append(l);
    }
    if(a.instagram){
      const value=a.instagram.trim();
      const url=value.startsWith('https://www.instagram.com/')?value:'https://www.instagram.com/'+value.replace(/^@/,'').replace(/[^a-zA-Z0-9._]/g,'')+'/';
      const l=element('a','text-link','Instagram ↗');l.href=url;l.target='_blank';l.rel='noopener noreferrer';$('contact-links').append(l);
    }
    $('contact').hidden=$('contact-links').children.length===0; $('contact-nav').hidden=$('contact').hidden;
  }
  function render() {
    document.documentElement.lang=lang;
    document.querySelectorAll('[data-t]').forEach(n=>{n.textContent=t(n.dataset.t);});
    document.querySelectorAll('[data-lang]').forEach(b=>{b.classList.toggle('active',b.dataset.lang===lang);b.setAttribute('aria-pressed',b.dataset.lang===lang?'true':'false');});
    $('hero-title').textContent=bi(data.artist,'name');
    $('hero-name-en').textContent=lang==='ko'?data.artist.nameEn:data.artist.name;
    $('hero-role').textContent=bi(data.artist,'role'); $('hero-description').textContent=bi(data.artist,'intro');
    $('hero-img').src=data.hero.image; $('hero-img').alt=bi(data.hero,'alt');$('hero-caption').textContent=bi(data.hero,'caption');$('hero-credit').textContent=data.hero.credit||'';
    $('about-name').textContent=bi(data.artist,'name'); $('about-role').textContent=bi(data.artist,'role'); $('about-statement').textContent=bi(data.artist,'statement');
    renderFilters();renderWorks();
    $('exhibition-grid').replaceChildren(...data.exhibitions.map(x=>card(x,'exhibition')));
    $('projects-grid').replaceChildren(...data.projects.map(x=>card(x,'project')));renderCV();renderContact();
    $('dialog-close').setAttribute('aria-label',t('close'));
    if(currentDetail) renderDetail(currentDetail.type,currentDetail.item);
  }
  function renderDetail(type,item) {
    const title=bi(item,'title'); const body=$('detail-body'); body.replaceChildren();
    const header=element('div','detail-header');
    const mainVisual=element('figure');
    const cover=item.cover || item.images?.[0]?.src;
    const gallery=(item.images||[]).filter(x=>x.src!==cover);
    if(cover){mainVisual.append(image(cover,title,false));const credit=(item.images||[]).find(x=>x.src===cover)?.credit;if(credit) mainVisual.append(element('figcaption','detail-credit',credit));}
    const text=element('div');text.append(element('p','eyebrow', type==='work'?bi(item,'series'):bi(item,'kind')));
    const h=element('h2','detail-title',title);h.id='detail-title';text.append(h);
    [bi(item,'date')||item.year,bi(item,'venue'),bi(item,'material'),bi(item,'size')].filter(Boolean).forEach(s=>text.append(element('p','detail-meta',s)));
    text.append(element('p','detail-description',bi(item,'description')));
    if(item.url && /^https:\/\//i.test(item.url)){const link=element('a','text-link detail-link',t('video')+' ↗');link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';text.append(link);}
    if(gallery.length){
      const viewPhotos=element('button','text-link detail-link detail-photos-button',lang==='ko'?`추가 사진 ${gallery.length}장 보기 ↓`:`View ${gallery.length} more ${gallery.length===1?'photo':'photos'} ↓`);
      viewPhotos.type='button';
      viewPhotos.onclick=()=>body.querySelector('.detail-gallery').scrollIntoView({block:'start'});
      text.append(viewPhotos);
    }
    header.append(mainVisual,text);body.append(header);
    if(gallery.length){const section=element('div','detail-gallery');gallery.forEach(g=>{
      const fig=element('figure');fig.append(image(g.src,bi(g,'caption')||title));const cap=element('figcaption','',bi(g,'caption'));if(g.credit)cap.append(element('small','',g.credit));fig.append(cap);section.append(fig);
    });body.append(section);}
  }
  function openDetail(type,item,updateHash) {
    lastFocus=document.activeElement;currentDetail={type,item};renderDetail(type,item);
    if(updateHash){previousAnchor=location.hash && !/^#(work|exhibition|project)\//.test(location.hash)?location.hash:'#'+(type==='work'?'works':type==='exhibition'?'exhibitions':'projects');history.pushState(null,'',`#${type}/${encodeURIComponent(item.id)}`);}
    if(!$('detail-dialog').open)$('detail-dialog').showModal();document.body.classList.add('dialog-open');$('dialog-close').focus();
  }
  function closeDetail(updateHash) {
    if($('detail-dialog').open)$('detail-dialog').close();document.body.classList.remove('dialog-open');currentDetail=null;
    if(updateHash && /^#(work|exhibition|project)\//.test(location.hash))history.replaceState(null,'',previousAnchor||'#works');
    lastFocus?.focus();
  }
  function handleHash() {
    const match=location.hash.match(/^#(work|exhibition|project)\/(.*)$/);
    if(match){const list=match[1]==='work'?data.works:match[1]==='exhibition'?data.exhibitions:data.projects;let id;try{id=decodeURIComponent(match[2]);}catch(_){return;}
      const item=list.find(x=>x.id===id)||(match[1]==='work'&&id==='catalog-s09'?list.find(x=>x.id==='tower-2025'):null);if(item){showPage(listingPage(match[1]));previousAnchor='#'+listingPage(match[1]);openDetail(match[1],item,false);}
      else showPage(listingPage(match[1]));
    }else {if(currentDetail)closeDetail(false);showPage(location.hash.slice(1)||'home');}
  }
  $('dialog-close').onclick=()=>closeDetail(true);
  $('detail-dialog').addEventListener('cancel',e=>{e.preventDefault();closeDetail(true);});
  $('detail-dialog').addEventListener('click',e=>{if(e.target===$('detail-dialog'))closeDetail(true);});
  document.querySelectorAll('[data-lang]').forEach(button=>button.onclick=()=>{lang=button.dataset.lang;try{localStorage.setItem('jo-hyangmi-language',lang);}catch(_){} render();});
  $('menu-toggle').onclick=()=>{const open=$('nav').classList.toggle('open');$('menu-toggle').setAttribute('aria-expanded',open?'true':'false');};
  $('nav').querySelectorAll('a').forEach(a=>a.onclick=()=>{$('nav').classList.remove('open');$('menu-toggle').setAttribute('aria-expanded','false');});
  addEventListener('hashchange',handleHash);addEventListener('popstate',handleHash);
  render();handleHash();
})();

