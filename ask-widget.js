// 상송하우스 「물어보기」 위젯 (26-12-20 건호, 후니님 12-19 「사이트에 ai 위젯을」)
// 예약 전 손님이 묻는 것을 AI 지미가 사이트 안내(site_info)만 보고 답한다. 받는 곳: sangsong-talk 서버 POST /ask {mode:"site"}.
// - 대화는 이 페이지 메모리에만 둔다(쿠키·localStorage·sessionStorage 안 씀). 새로고침하면 사라진다.
// - 서버엔 최근 4턴만 같이 보낸다(앞 말을 이어 묻기용).
// - 모든 이름은 ssask- 로 시작한다. visit.js·board.js 와 겹치는 전역 없음.
(function(){
  'use strict';
  if(window.__ssask)return; window.__ssask=1;
  var me=document.currentScript;
  var API=(me&&me.getAttribute('data-api'))||'https://sangsong-talk.poomasi.org/ask';
  var LANG=document.documentElement.lang==='en'?'en':'ko';
  var T={
    ko:{fab:'물어보기',title:'상송하우스에 물어보기',close:'닫기',
      note:'AI 지미가 사이트 안내만 보고 답합니다. 예약 확정·요금 확정은 예약 화면에서 해 주세요.',
      hello:'안녕하세요, 상송하우스 안내를 맡은 AI 지미입니다. 요금·인원·규칙·위치·빈 날짜를 물어보세요. 어느 나라 말로 물으셔도 그 말로 답합니다. 답은 AI(클로드)가 사이트 안내만 보고 만듭니다. 질문은 안내를 고치는 데 쓰려고 남기니 이름·연락처는 적지 마세요.',
      ph:'궁금한 것을 적어 주세요',send:'보내기',book:'예약 화면 열기',
      chips:['요금이 얼마예요?','최소 몇 박이에요?','반려동물 돼요?','바다까지 얼마나 걸려요?'],
      busy:'지금은 답을 드리기 어려워요. 예약 화면이나 네이버·에어비앤비 메시지로 물어 주세요.',
      many:'질문이 많아 잠깐 쉬어요. 조금 뒤에 다시 물어 주시거나 예약 화면에서 확인해 주세요.',
      log:'대화'},
    en:{fab:'Ask',title:'Ask Sangsong House',close:'Close',
      note:'AI Jimmy answers only from this site’s information. Bookings and final prices are confirmed on the booking screen.',
      hello:'Hi, I’m Jimmy, the AI assistant for Sangsong House. Ask me about rates, guests, house rules, location or open dates — in any language. Answers are written by an AI (Claude) using only this site’s information. Questions are kept to improve these answers, so please don’t include your name or contact details.',
      ph:'Type your question',send:'Send',book:'Open booking screen',
      chips:['How much per night?','Minimum stay?','Are pets allowed?','How far is the beach?'],
      busy:'Sorry, I can’t answer right now. Please ask on the booking screen or by Naver/Airbnb message.',
      many:'Too many questions right now. Please try again a little later, or check the booking screen.',
      log:'Conversation'}
  }[LANG];

  var hist=[]; // {role:'user'|'assistant', text} — 메모리에만
  var busy=false, last=null;

  function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
  var ICON_CHAT='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/></svg>';
  var ICON_X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';

  var fab=el('button','ssask-fab');fab.type='button';fab.setAttribute('aria-haspopup','dialog');fab.setAttribute('aria-expanded','false');
  fab.innerHTML=ICON_CHAT;fab.appendChild(el('span',null,T.fab));

  var panel=el('div','ssask-panel');panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','false');
  panel.id='ssask-panel';panel.setAttribute('aria-labelledby','ssask-title');fab.setAttribute('aria-controls','ssask-panel');
  var head=el('div','ssask-head');var h=el('h2','ssask-title',T.title);h.id='ssask-title';
  var x=el('button','ssask-x');x.type='button';x.setAttribute('aria-label',T.close);x.innerHTML=ICON_X;
  head.appendChild(h);head.appendChild(x);
  var note=el('p','ssask-note',T.note);
  var log=el('div','ssask-log');log.setAttribute('role','log');log.setAttribute('aria-live','polite');log.setAttribute('aria-label',T.log);
  var chips=el('div','ssask-chips');
  T.chips.forEach(function(c){var b=el('button','ssask-chip',c);b.type='button';b.addEventListener('click',function(){ask(c)});chips.appendChild(b)});
  var form=el('form','ssask-form');form.setAttribute('novalidate','');
  var inp=el('input','ssask-in');inp.type='text';inp.maxLength=300;inp.placeholder=T.ph;inp.setAttribute('aria-label',T.ph);inp.autocomplete='off';
  var send=el('button','ssask-send',T.send);send.type='submit';
  form.appendChild(inp);form.appendChild(send);
  var foot=el('p','ssask-foot');
  var bookA=document.querySelector('a[data-book]');
  if(bookA){var a=el('a',null,T.book);a.href=bookA.href;a.target='_blank';a.rel='noopener';foot.appendChild(a)}
  [head,note,log,chips,form,foot].forEach(function(n){panel.appendChild(n)});

  function add(text,who){var m=el('div','ssask-msg '+(who==='me'?'ssask-me':'ssask-bot'),text);log.appendChild(m);log.scrollTop=log.scrollHeight;return m}
  add(T.hello,'bot');

  function open(){last=document.activeElement;panel.hidden=false;fab.hidden=true;fab.setAttribute('aria-expanded','true');setTimeout(function(){inp.focus()},30)}
  function close(){panel.hidden=true;fab.hidden=false;fab.setAttribute('aria-expanded','false');(last&&last!==document.body?last:fab).focus()}
  fab.addEventListener('click',open);
  x.addEventListener('click',close);
  panel.addEventListener('keydown',function(e){if(e.key==='Escape')close()});

  function ask(q){
    q=String(q||'').trim().slice(0,300);
    if(!q||busy)return;
    busy=true;send.disabled=true;chips.hidden=true;
    add(q,'me');inp.value='';
    var wait=add('…','bot');wait.classList.add('ssask-wait');
    var ctl=window.AbortController?new AbortController():null;
    var timer=setTimeout(function(){if(ctl)ctl.abort()},55000);
    var body=JSON.stringify({mode:'site',q:q,lang:LANG,history:hist.slice(-8)});
    fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:body,credentials:'omit',signal:ctl?ctl.signal:undefined})
      .then(function(r){
        if(r.status===429)return {err:T.many};
        if(!r.ok)return {err:T.busy};
        return r.json().then(function(d){return d&&typeof d.answer==='string'&&d.answer?{answer:d.answer}:{err:T.busy}},function(){return {err:T.busy}});
      },function(){return {err:T.busy}})
      .then(function(res){
        clearTimeout(timer);
        wait.classList.remove('ssask-wait');
        wait.textContent=res.answer||res.err;
        if(res.answer){hist.push({role:'user',text:q});hist.push({role:'assistant',text:res.answer});if(hist.length>8)hist=hist.slice(-8)}
        log.scrollTop=log.scrollHeight;
        busy=false;send.disabled=false;inp.focus();
      });
  }
  form.addEventListener('submit',function(e){e.preventDefault();ask(inp.value)});

  function mount(){document.body.appendChild(fab);document.body.appendChild(panel)}
  if(document.body)mount();else document.addEventListener('DOMContentLoaded',mount);
})();
