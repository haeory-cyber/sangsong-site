// 상송하우스 — 손님 사진 게시판 · 방명록 · 예약 신청 (index.html·en/index.html 공용)
// 🔴 예약 신청은 페이앱 심사 통과 뒤 지미가 아래 한 줄을 true 로 바꿔 배포한다.
const BOOKING_OPEN=true;

(function(){
  'use strict';
  var API='https://tnivhcpjrhkmekcfqgdn.supabase.co/functions/v1/sangsong-api';
  var PHOTO_HOST='https://tnivhcpjrhkmekcfqgdn.supabase.co/storage/v1/object/public/sangsong-photos/';
  var L=document.documentElement.lang==='en'?'en':'ko';
  var T={
    ko:{neterr:'연결이 원활하지 않습니다. 잠시 뒤 다시 시도해 주세요.',more:'더 보기',loading:'불러오는 중…',
      gbEmpty:'아직 남긴 글이 없습니다. 첫 글을 남겨 주세요.',gbLeft:'남은 글자 ',gbOk:'글을 남겼습니다. 고맙습니다.',
      needName:'이름을 적어 주세요.',needBody:'글을 적어 주세요.',
      phEmpty:'아직 올라온 사진이 없습니다. 머문 날의 사진을 첫 번째로 남겨 주세요.',needFile:'사진을 골라 주세요.',
      max5:'사진은 한 번에 5장까지 올릴 수 있습니다.',prep:'사진 준비 중',up:'올리는 중',phOk:'사진을 보냈습니다. 주인이 확인한 뒤 올라갑니다. 고맙습니다.',
      phPart:'장 올렸습니다. 올리지 못한 사진: ',badImg:'이 사진은 열 수 없습니다(다른 형식으로 저장해 주세요)',
      view:'크게 보기: ',photoOf:'님이 올린 사진',
      bkNeed:'입실일·퇴실일·인원·이름·휴대폰을 모두 적어 주세요.',bkPast:'입실일은 오늘 이후로 골라 주세요.',
      bkMin:'퇴실일은 입실일 다음 날 이후로 골라 주세요.',bkPhone:'휴대폰 번호를 숫자 10~11자리로 적어 주세요.',
      bkOk:'신청이 접수되었습니다. 주인이 날짜를 확인하고 결제 문자를 보내 드립니다.',bkNav:'예약 신청',sending:'보내는 중…'},
    en:{neterr:'Connection problem. Please try again in a moment.',more:'Show more',loading:'Loading…',
      gbEmpty:'No entries yet. Be the first to leave a note.',gbLeft:'Characters left: ',gbOk:'Thank you for your note.',
      needName:'Please enter your name.',needBody:'Please write a message.',
      phEmpty:'No guest photos yet. Be the first to share one from your stay.',needFile:'Please choose a photo.',
      max5:'You can upload up to 5 photos at a time.',prep:'Preparing',up:'Uploading',phOk:'Photos sent. They will appear after the host has reviewed them. Thank you.',
      phPart:' uploaded. Not uploaded: ',badImg:'this photo could not be opened (please save it in another format)',
      view:'View larger: ',photoOf:'Photo by ',
      bkNeed:'Please fill in check-in, check-out, guests, name and phone.',bkPast:'Check-in must be today or later.',
      bkMin:'Check-out must be at least one day after check-in.',bkPhone:'Please enter a 10-11 digit phone number.',
      bkOk:'Your request has been received. The host will check the dates and send you a payment text message.',bkNav:'Book',sending:'Sending…'}
  }[L];

  function $(id){return document.getElementById(id)}
  function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
  function msg(node,text,kind){node.textContent=text||'';node.className='b-msg'+(kind?' '+kind:'')}
  function chars(s){return Array.from(s).length}
  function ymd(iso){
    try{var p=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(iso));return p.replace(/-/g,'.')}
    catch(e){return (iso||'').slice(0,10).replace(/-/g,'.')}
  }
  function seoulToday(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}
  function api(path,opt){
    return fetch(API+path,opt).then(function(r){
      return r.json().catch(function(){return {ok:false,error:T.neterr}}).then(function(d){if(!d||d.ok!==true){throw new Error((d&&d.error)||T.neterr)}return d});
    },function(){throw new Error(T.neterr)});
  }

  // ---------------- 방명록 ----------------
  (function(){
    var list=$('gbList'),more=$('gbMore'),form=$('gbForm');
    if(!list||!form)return;
    var empty=$('gbEmpty'),last=0,busy=false;
    function card(it){
      var c=el('article','gb-card'),hd=el('div','hd');
      hd.appendChild(el('b',null,it.name));
      var t=el('time',null,ymd(it.created_at));t.setAttribute('datetime',it.created_at);hd.appendChild(t);
      c.appendChild(hd);c.appendChild(el('p',null,it.body));
      return c;
    }
    function load(){
      if(busy)return;busy=true;more.disabled=true;
      api('/guestbook?limit=30'+(last?'&before='+last:'')).then(function(d){
        d.items.forEach(function(it){list.appendChild(card(it));last=it.id});
        empty.hidden=list.children.length>0;
        more.hidden=d.items.length<30;
      }).catch(function(e){if(!list.children.length){empty.hidden=false;empty.textContent=e.message}})
      .then(function(){busy=false;more.disabled=false});
    }
    more.addEventListener('click',load);
    var body=form.elements.body,cnt=$('gbCount'),out=$('gbMsg'),btn=form.querySelector('button[type=submit]');
    function upd(){cnt.textContent=T.gbLeft+Math.max(0,500-chars(body.value))}
    body.addEventListener('input',upd);upd();
    form.addEventListener('submit',function(e){
      e.preventDefault();
      var name=form.elements.name.value.trim(),text=body.value.trim();
      if(!name){msg(out,T.needName,'err');form.elements.name.focus();return}
      if(!text){msg(out,T.needBody,'err');body.focus();return}
      btn.disabled=true;msg(out,T.sending);
      api('/guestbook',{method:'POST',headers:{'content-type':'application/json'},
        body:JSON.stringify({name:name,body:text,lang:L,website:form.elements.website.value})})
      .then(function(d){
        if(d.item){list.insertBefore(card(d.item),list.firstChild);empty.hidden=true}
        body.value='';upd();msg(out,T.gbOk,'ok');
      }).catch(function(err){msg(out,err.message,'err')}).then(function(){btn.disabled=false});
    });
    load();
  })();

  // ---------------- 손님 사진 ----------------
  (function(){
    var grid=$('pGrid'),more=$('pMore'),form=$('pForm');
    if(!grid||!form)return;
    var empty=$('pEmpty'),items=[],last=0,busy=false;
    // 라이트박스 (주인 사진 갤러리 #lb 와 따로 돈다)
    var lb=$('plb'),img=$('plbImg'),cap=$('plbCap'),cnt=$('plbCnt'),i=0,back=null;
    function show(n){
      i=(n+items.length)%items.length;var it=items[i];
      img.src=it.url;img.alt=it.caption||((L==='en'?T.photoOf+it.name:it.name+' '+T.photoOf));
      cap.textContent=it.name+(it.caption?' — '+it.caption:'');cnt.textContent=(i+1)+' / '+items.length;
    }
    function open(n){back=document.activeElement;show(n);lb.classList.add('open');document.body.style.overflow='hidden';lb.querySelector('.x').focus()}
    function close(){lb.classList.remove('open');document.body.style.overflow='';img.removeAttribute('src');if(back)back.focus()}
    lb.querySelector('.x').addEventListener('click',close);
    lb.querySelector('.pv').addEventListener('click',function(){show(i-1)});
    lb.querySelector('.nx').addEventListener('click',function(){show(i+1)});
    lb.addEventListener('click',function(e){if(e.target===lb||e.target.tagName==='FIGURE')close()});
    document.addEventListener('keydown',function(e){
      if(!lb.classList.contains('open'))return;
      if(e.key==='Escape')close();else if(e.key==='ArrowLeft')show(i-1);else if(e.key==='ArrowRight')show(i+1);
      else if(e.key==='Tab'){var f=[].slice.call(lb.querySelectorAll('button'));var a=f.indexOf(document.activeElement);e.preventDefault();f[(a+(e.shiftKey?-1:1)+f.length)%f.length].focus()}
    });
    var sx=null;
    lb.addEventListener('touchstart',function(e){sx=e.touches[0].clientX},{passive:true});
    lb.addEventListener('touchend',function(e){if(sx===null)return;var d=e.changedTouches[0].clientX-sx;if(Math.abs(d)>50)show(d<0?i+1:i-1);sx=null});

    function tile(it,prepend){
      if(typeof it.url!=='string'||it.url.indexOf(PHOTO_HOST)!==0)return;
      var b=el('button');b.type='button';
      var im=el('img');im.src=it.url;im.loading='lazy';im.decoding='async';
      im.alt=it.caption||(L==='en'?T.photoOf+it.name:it.name+' '+T.photoOf);
      if(it.w&&it.h){im.width=it.w;im.height=it.h}
      b.appendChild(im);b.appendChild(el('span','who',it.name));
      b.setAttribute('aria-label',T.view+im.alt);
      if(prepend){items.unshift(it);grid.insertBefore(b,grid.firstChild)}else{items.push(it);grid.appendChild(b)}
    }
    grid.addEventListener('click',function(e){
      var b=e.target.closest('button');if(!b)return;
      open([].indexOf.call(grid.children,b));
    });
    function load(){
      if(busy)return;busy=true;more.disabled=true;
      api('/photos?limit=24'+(last?'&before='+last:'')).then(function(d){
        d.items.forEach(function(it){tile(it);last=it.id});
        empty.hidden=items.length>0;more.hidden=d.items.length<24;
      }).catch(function(e){if(!items.length){empty.hidden=false;empty.textContent=e.message}})
      .then(function(){busy=false;more.disabled=false});
    }
    more.addEventListener('click',load);

    // 브라우저에서 다시 그린다: 긴 변 1600px · JPEG 0.82 → EXIF·GPS 위치정보가 빠진다
    function decode(file){
      if(window.createImageBitmap){
        return createImageBitmap(file,{imageOrientation:'from-image'}).catch(function(){return viaImg(file)});
      }
      return viaImg(file);
    }
    function viaImg(file){
      return new Promise(function(res,rej){
        var u=URL.createObjectURL(file),im=new Image();
        im.onload=function(){res(im);setTimeout(function(){URL.revokeObjectURL(u)},0)};
        im.onerror=function(){URL.revokeObjectURL(u);rej(new Error('decode'))};
        im.src=u;
      });
    }
    function shrink(file){
      return decode(file).then(function(src){
        var w=src.width||src.naturalWidth,h=src.height||src.naturalHeight,k=Math.min(1,1600/Math.max(w,h));
        var cw=Math.max(1,Math.round(w*k)),ch=Math.max(1,Math.round(h*k));
        var c=document.createElement('canvas');c.width=cw;c.height=ch;
        var g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cw,ch);g.drawImage(src,0,0,cw,ch);
        if(src.close)src.close();
        function blob(q){return new Promise(function(res,rej){c.toBlob(function(b){b?res(b):rej(new Error('encode'))},'image/jpeg',q)})}
        return blob(.82).then(function(b){return b.size>2*1024*1024?blob(.7):b}).then(function(b){return {blob:b,w:cw,h:ch}});
      });
    }
    var prog=$('pProg'),out=$('pMsg'),btn=form.querySelector('button[type=submit]');
    form.addEventListener('submit',function(e){
      e.preventDefault();
      var name=form.elements.name.value.trim(),files=[].slice.call(form.elements.file.files||[]);
      if(!name){msg(out,T.needName,'err');form.elements.name.focus();return}
      if(!files.length){msg(out,T.needFile,'err');form.elements.file.focus();return}
      if(files.length>5){msg(out,T.max5,'err');return}
      var caption=form.elements.caption.value.trim(),hp=form.elements.website.value;
      btn.disabled=true;prog.hidden=false;prog.max=files.length*2;prog.value=0;
      var done=0,failed=[];
      var chain=Promise.resolve();
      files.forEach(function(f,n){
        chain=chain.then(function(){
          msg(out,T.prep+' '+(n+1)+' / '+files.length);
          return shrink(f).then(function(r){
            prog.value=n*2+1;msg(out,T.up+' '+(n+1)+' / '+files.length);
            var fd=new FormData();
            fd.append('name',name);fd.append('caption',caption);fd.append('lang',L);fd.append('website',hp);
            fd.append('w',r.w);fd.append('h',r.h);fd.append('file',r.blob,'photo.jpg');
            return api('/photos',{method:'POST',body:fd});
          },function(){throw new Error(T.badImg)}).then(function(d){
            done++;if(d.item&&!d.pending){tile(d.item,true);empty.hidden=true} // 승인제: pending 이면 격자에 넣지 않는다
          }).catch(function(err){failed.push(f.name+' — '+err.message)}).then(function(){prog.value=n*2+2});
        });
      });
      chain.then(function(){
        btn.disabled=false;prog.hidden=true;
        if(!failed.length){msg(out,T.phOk,'ok');form.reset()}
        else msg(out,done+T.phPart+failed.join(' / '),'err');
      });
    });
    load();
  })();

  // ---------------- 예약 신청 (BOOKING_OPEN 일 때만 보인다) ----------------
  (function(){
    var sec=$('book'),form=$('bkForm');
    if(!sec||!form)return;
    if(!BOOKING_OPEN)return;
    sec.hidden=false;sec.setAttribute('data-pay','on');
    var nav=document.querySelector('.top nav a[href="#info"]');
    if(nav&&!document.querySelector('.top nav a[href="#book"]')){var a=el('a',null,T.bkNav);a.href='#book';nav.parentNode.insertBefore(a,nav.nextSibling)}
    var today=seoulToday(),ci=form.elements.checkin,co=form.elements.checkout;
    ci.min=today;co.min=today;
    ci.addEventListener('change',function(){if(ci.value){var d=new Date(ci.value+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+2);co.min=d.toISOString().slice(0,10);if(!co.value||co.value<co.min)co.value=co.min}});
    var out=$('bkMsg'),btn=form.querySelector('button[type=submit]');
    form.addEventListener('submit',function(e){
      e.preventDefault();
      var f=form.elements,g=parseInt(f.guests.value,10),phone=f.phone.value.replace(/[\s\-+().]/g,'');
      if(!f.checkin.value||!f.checkout.value||!g||!f.name.value.trim()||!phone){msg(out,T.bkNeed,'err');return}
      if(f.checkin.value<today){msg(out,T.bkPast,'err');return}
      if((Date.parse(f.checkout.value)-Date.parse(f.checkin.value))/864e5<1){msg(out,T.bkMin,'err');return}
      if(!/^[0-9]{10,11}$/.test(phone)){msg(out,T.bkPhone,'err');f.phone.focus();return}
      btn.disabled=true;msg(out,T.sending);
      api('/booking',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({
        checkin:f.checkin.value,checkout:f.checkout.value,guests:g,name:f.name.value.trim(),phone:phone,
        memo:f.memo.value.trim(),lang:L,website:f.website.value})})
      .then(function(){form.reset();msg(out,T.bkOk,'ok')})
      .catch(function(err){msg(out,err.message,'err')}).then(function(){btn.disabled=false});
    });
  })();
})();
