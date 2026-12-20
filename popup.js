(() => {
  'use strict';
  const {DEFAULT}=globalThis.KQRules, $=s=>document.querySelector(s);
  let settings={...DEFAULT}, tabId, poll;
  function renderControls(){for(const b of document.querySelectorAll('[data-mode]')){const on=b.dataset.mode===settings.mode;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));}$('#snippets').checked=!!settings.snippets;$('#custom').value=settings.custom||'';$('#state').textContent=settings.mode==='off'?'已关闭':settings.mode==='mark'?'标记模式':'已启用';}
  async function refresh(){
    let data;try{if(tabId!=null)data=await chrome.tabs.sendMessage(tabId,{type:'KQ_STATS'});}catch(_){}
    for(const key of ['total','hits','hidden'])$('#'+key).textContent=data?.supported?String(data[key]):'—';
    $('#hint').textContent=data?.supported?(data.total?'统计当前已加载的帖子，不含未翻页内容。':'尚未识别帖子；请等待列表加载，或刷新页面。'):'请打开聚宽社区文章列表；安装后首次使用请刷新网页。';
  }
  async function save(message){try{await chrome.storage.local.set({kqSettings:settings});renderControls();$('#feedback').textContent=message;setTimeout(refresh,150);}catch(e){$('#feedback').textContent='保存失败，请重试。';}}
  function draft(){settings.custom=$('#custom').value;settings.snippets=$('#snippets').checked;}
  for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{draft();settings.mode=b.dataset.mode;save('过滤模式已应用');};
  $('#snippets').onchange=()=>{draft();save('设置已应用');};
  $('#save').onclick=()=>{draft();save('关键词已保存');};
  $('#reset').onclick=()=>{settings={...DEFAULT};save('已恢复默认设置');};
  async function init(){try{const result=await chrome.storage.local.get('kqSettings');settings={...DEFAULT,...result.kqSettings};const [tab]=await chrome.tabs.query({active:true,currentWindow:true});tabId=tab?.id;}catch(_){}renderControls();refresh();poll=setInterval(refresh,1200);}
  window.addEventListener('unload',()=>clearInterval(poll));init();
})();
