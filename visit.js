// 상송하우스 방문 집계 — 쿠키·localStorage 없이 「몇 명이 어느 페이지를 봤고 어떤 예약 버튼을 눌렀나」만 센다.
// 받는 곳: 우리 Supabase 엣지 함수 sangsong-api POST /visit (원본 ~/poomasi/sangsong/board/). IP·브라우저 정보 원문은 저장하지 않는다.
// 보내는 값: event(view|click) · page(경로) · lang · target(누른 버튼 종류) · ref(들어온 곳의 도메인만, 없으면 direct).
// 실패해도 화면엔 아무 영향이 없어야 한다 — 모든 것을 try 로 감싸고 응답은 보지 않는다.
(function(){
  'use strict';
  try{
    var API='https://tnivhcpjrhkmekcfqgdn.supabase.co/functions/v1/sangsong-api/visit';
    var host=location.hostname;
    if(navigator.webdriver||location.protocol!=='https:'&&location.protocol!=='http:')return;
    if(host==='localhost'||host==='127.0.0.1'||host==='[::1]'||host==='::1'||/\.localhost$/.test(host))return;

    var PAGES={'/':'/','/index.html':'/','/en':'/en/','/en/':'/en/','/en/index.html':'/en/','/talk':'/talk/','/talk/':'/talk/','/talk/index.html':'/talk/'};
    var page=PAGES[location.pathname];
    if(!page)return;
    var lang=document.documentElement.lang==='en'?'en':'ko';

    var ref='direct';
    try{if(document.referrer){var r=new URL(document.referrer).hostname.toLowerCase();if(r)ref=r.slice(0,100)}}catch(e){}

    var sent=0;
    function send(ev,target){
      if(sent>=40)return; // 한 페이지에서 너무 많이 보내지 않는다
      sent++;
      var body=JSON.stringify({event:ev,page:page,lang:lang,target:target||'',ref:ref});
      try{
        // 문자열 → text/plain: CORS 사전요청이 없다. 응답은 쓰지 않는다.
        if(navigator.sendBeacon&&navigator.sendBeacon(API,body))return;
      }catch(e){}
      try{fetch(API,{method:'POST',body:body,mode:'no-cors',keepalive:true,credentials:'omit',headers:{'content-type':'text/plain'}}).catch(function(){})}catch(e){}
    }

    function kind(a){
      var href=a.getAttribute('href')||'';
      if(/^tel:/i.test(href))return 'tel';
      if(/^mailto:/i.test(href))return 'mail';
      var u;try{u=new URL(a.href)}catch(e){return ''}
      var h=u.hostname.toLowerCase();
      if(/(^|\.)airbnb\.[a-z.]+$/.test(h))return 'airbnb';
      if(h==='booking.naver.com'||h==='m.booking.naver.com')return 'naver';
      if(h==='place.naver.com'||h==='m.place.naver.com')return 'naver_place';
      if(h==='map.naver.com'||h==='map.kakao.com'||h==='maps.app.goo.gl'||/(^|\.)google\.[a-z.]+$/.test(h)&&/^\/maps/.test(u.pathname)||/^maps\.google\./.test(h))return 'map';
      return '';
    }

    document.addEventListener('click',function(e){
      try{
        var a=e.target&&e.target.closest&&e.target.closest('a[href]');
        if(!a)return;
        var k=kind(a);
        if(k)send('click',k);
      }catch(x){}
    },true);

    // 예약 신청 칸(#bkForm, board.js)을 보낼 때 — 신청 내용은 보내지 않는다. 누름만 센다.
    document.addEventListener('submit',function(e){
      try{if(e.target&&e.target.id==='bkForm')send('click','book_form')}catch(x){}
    },true);

    send('view');
  }catch(e){}
})();
