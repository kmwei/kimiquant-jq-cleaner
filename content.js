(() => {
  'use strict';
  const { DEFAULT, normalize, classify } = globalThis.KQRules;
  const HIDE = 'kq-jq-hidden', MARK = 'kq-jq-marked';
  const HEADER = '.jq-c-list_community__title';
  const LINK = 'a[href*="/community/detail/"],a[href*="/community/post/detail"],a[href^="/post/"],a[href*="joinquant.com/post/"]';
  const BODY = '.jq-c-list_community__summary,.jq-c-list_community__desc,.jq-c-list_community__description,.jq-c-list_community__content,.jq-c-list_community__abstract,[class*="__summary"],[class*="__abstract"],[class*="__desc"],p';
  let settings = {...DEFAULT}, touched = new Set(), timer, ready = false;
  let stats = { supported:false, total:0, hits:0, hidden:0, mode:'hide' };
  const text = el => normalize(el?.textContent);
  function isList() {
    const path = location.pathname.replace(/\/+$/, '');
    return /^\/(?:view\/)?community(?:\/(?:list|index|post\/list|article\/list|search)(?:\/.*)?)?$/.test(path);
  }
  function titleIn(card) {
    const head = card.matches(HEADER) ? card : card.querySelector(HEADER);
    if (head) return head.querySelector('.jq-c-list_community__text') || head.querySelector(LINK) || head;
    const a = [...card.querySelectorAll(LINK)].find(el=>text(el).length>0 && text(el).length<=180);
    return a || card.querySelector('h2,h3,h4,[class*="post-title"],[class*="article-title"]');
  }
  function snippetIn(card, title) {
    // Different list layouts use different summary elements. Read every matching
    // element and the complete isolated row, rather than only its first paragraph.
    const parts = [...card.querySelectorAll(BODY)]
      .filter(el=>!el.contains(title)&&!title.contains(el)&&text(el))
      .map(text);
    return [...new Set([...parts, text(card)])].join('\n');
  }
  function collect() {
    const found = new Map();
    const add = (card) => { if (!card || card===document.body || card===document.documentElement || card.matches(HEADER)) return; const title=titleIn(card); if (title&&text(title)&&text(title).length<=240) found.set(card,title); };
    // Prefer the highest repeated row with exactly one known heading, never hide a list wrapper.
    for (const h of document.querySelectorAll(HEADER)) {
      let chosen=null;
      for(let node=h.parentElement, i=0;node&&node.parentElement&&i<7;node=node.parentElement,i++) {
        if(node===document.body || node.querySelectorAll(HEADER).length!==1) break;
        const peers=[...node.parentElement.children].filter(x=>x.querySelectorAll(HEADER).length===1);
        if(peers.length>=2 && node.querySelector(HEADER)) { chosen=node; break; }
      }
      if(chosen) add(chosen);
      else {
        const explicit=h.closest('article,li,[role="listitem"],[class*="__item"],[class*="post-item"],[class*="article-item"],.jq-c-list_community');
        if(explicit && explicit.querySelectorAll(HEADER).length===1) add(explicit);
        else {
          const parent=h.parentElement;
          if(parent && parent.querySelectorAll(HEADER).length===1 && parent.querySelector(BODY)) add(parent);
        }
      }
    }
    // Cover list markup without the known heading class, using unique post URLs per row.
    const urls = el => new Set([...el.querySelectorAll(LINK)].map(a=>a.getAttribute('href')));
    for(const a of document.querySelectorAll(LINK)) {
      if(!text(a)||text(a).length>180||[...found.keys()].some(card=>card.contains(a))) continue;
      let candidate=null;
      for(let node=a.parentElement,i=0;node&&node.parentElement&&i<7;node=node.parentElement,i++) {
        if(node===document.body||urls(node).size!==1) break;
        const peers=[...node.parentElement.children].filter(x=>urls(x).size===1);
        const explicit=node.matches('article,li,[role="listitem"],[class*="post-item"],[class*="article-item"],[class*="community-item"]');
        if((peers.length>=2||explicit)&&node.querySelector(BODY)) {candidate=node;break;}
      }
      if(candidate&&!([...found.keys()].some(card=>candidate.contains(card)||card.contains(candidate)))) add(candidate);
    }
    return found;
  }
  function clear(card){card.classList.remove(HIDE,MARK);card.removeAttribute('data-kq-jq-reason');}
  function scan(){
    if(!ready)return stats;
    if(!isList()){for(const c of touched)clear(c);touched.clear();return stats={supported:false,total:0,hits:0,hidden:0,mode:settings.mode};}
    const cards=collect();let hits=0;
    for(const c of touched)if(!cards.has(c))clear(c);
    touched=new Set(cards.keys());
    for(const [card,title] of cards){
      const reason=classify(text(title),snippetIn(card,title),settings);
      if(reason)hits++;
      card.classList.toggle(HIDE,!!reason&&settings.mode==='hide');
      card.classList.toggle(MARK,!!reason&&settings.mode==='mark');
      if(reason&&settings.mode==='mark')card.setAttribute('data-kq-jq-reason',reason);else card.removeAttribute('data-kq-jq-reason');
    }
    return stats={supported:true,total:cards.size,hits,hidden:settings.mode==='hide'?hits:0,mode:settings.mode};
  }
  function schedule(){clearTimeout(timer);timer=setTimeout(scan,100);}
  function update(value){settings={...DEFAULT,...value};if(!['hide','mark','off'].includes(settings.mode))settings.mode='hide';ready=true;scan();}
  chrome.runtime.onMessage.addListener((msg,sender,reply)=>{if(msg?.type==='KQ_STATS'){reply(scan());} });
  chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes.kqSettings)update(changes.kqSettings.newValue);});
  chrome.storage.local.get('kqSettings').then(result=>update(result.kqSettings)).catch(()=>update());
  new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,characterData:true});
  window.addEventListener('popstate',schedule);
  let href=location.href;setInterval(()=>{if(location.href!==href){href=location.href;schedule();}},600);
})();
