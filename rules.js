(function(global){
  'use strict';
  const DEFAULT = { mode: 'hide', snippets: true, custom: '' };
  // Strict by design: discussions about points/check-ins are filtered too.
  const KEYWORDS = Object.freeze([
    '积分','签到','互助','点赞','互赞','求赞','回赞','刷赞','互点','互关',
    '必回','秒回','打卡','薅羊毛','集赞','赞赞','点个赞','赞一下','赞一赞',
    '互帮互助','互舔','水帖','水贴'
  ]);
  const normalize = s => String(s || '').normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/\s+/g, ' ').trim();
  const compact = s => normalize(s).toLowerCase().replace(/[\s，。！？、：；,.!?:;·～~_\-]+/g, '');
  function classify(title, snippet, settings = DEFAULT) {
    const t = compact(title), fullSnippet = compact(snippet);
    if (t.includes('kimi量化') || fullSnippet.includes('kimi量化')) return null;
    const b = settings.snippets ? fullSnippet : '';
    const custom = String(settings.custom || '').split(/[\n,，;；]+/).map(s => normalize(s)).filter(Boolean);
    const builtIn = KEYWORDS.find(k => t.includes(compact(k)) || b.includes(compact(k)));
    const extra = custom.find(k => compact(k) && (t.includes(compact(k)) || b.includes(compact(k))));
    if (extra) return '自定义关键词：' + extra;
    if (builtIn) return '屏蔽关键词：' + builtIn;
    if (/(?:点[赞攒]|赞)(?:就回|必返|秒返|求互|互帮|互惠|必回)|(?:求|帮我|帮忙|跪求|拜托)(?:赞|点[赞攒])/.test(t + '\n' + b)) return '疑似求赞互刷';
    return null;
  }
  const api = { DEFAULT, KEYWORDS, normalize, classify };
  if(typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.KQRules = api;
})(globalThis);
