/* Dorama BL TEST | T2.1 | 2026-12-12 */
(function(){
'use strict';

var version='T2.1', panel=null, key=null, generation=0;

var sites=[
 {name:'MyBLWatch',search:'https://myblwatch.com/catalog?q=',host:/^myblwatch\.com$/i},
 {name:'DoramaLand',search:'https://dorama.land/search?q=',host:/^dorama\.land$/i},
 {name:'LakornLand',search:'https://m.lakornland.top/search?text=',host:/^(m\.lakornland\.top|lakorn\.land)$/i}
];

function norm(s){
 return String(s||'').toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ').trim();
}

function msg(s){
 Lampa.Noty.show(s);
}

function parse(h){
 return new DOMParser().parseFromString(h,'text/html');
}

function resolve(h,b,s){
 try{
  if(!h||h.charAt(0)==='#')return null;
  var u=new URL(h,b);
  return u.protocol==='https:'&&s.host.test(u.hostname)?u:null;
 }catch(e){return null;}
}

function path(u){
 return u.pathname.replace(/\/$/,'');
}

function label(a){
 var im=a.querySelector('img');
 return [a.textContent,a.getAttribute('title'),
 a.getAttribute('aria-label'),im&&im.getAttribute('alt')].join(' ');
}

function get(address,s,ok,fail){
 var token=generation,x=new XMLHttpRequest(),done=false;

 function end(error){
  if(done)return;
  done=true;
  if(token!==generation)return;
  if(error)fail(error);
  else ok(x.responseText||'',x.responseURL||address);
 }

 try{
  x.open('GET',address,true);
  x.timeout=12000;

  x.onload=function(){
   end(x.status>=200&&x.status<300&&
   resolve(x.responseURL||address,address,s)?
   null:'HTTP '+x.status+' / адрес');
  };

  x.onerror=function(){end('Сетевая ошибка');};
  x.ontimeout=function(){end('Тайм-аут');};
  x.send();

 }catch(e){end(e.message);}
}

function clear(){
 generation++;

 if(key)document.removeEventListener('keydown',key,true);

 key=null;

 if(panel&&panel.parentNode)
  panel.parentNode.removeChild(panel);

 panel=null;
}

function backKey(e){
 return [8,27,461,10009].indexOf(e.keyCode||e.which)>=0;
}

function menu(title,items,choose,back){
 clear();

 panel=document.createElement('div');

 panel.style.cssText='position:fixed;left:36%;right:4%;top:12%;bottom:6%;z-index:90000;background:#181c23;color:white;padding:1em;overflow:auto;border-radius:8px';

 document.body.appendChild(panel);

 var head=document.createElement('h2');
 head.textContent=title;
 panel.appendChild(head);

 items=[{title:'← Назад',back:true}].concat(items);

 var rows=[],pos=items.length>1?1:0;

 function draw(){
  rows.forEach(function(r,i){
   r.style.background=i===pos?'#485568':'#303640';
   r.style.border=i===pos?'2px solid white':'2px solid transparent';
  });

  if(rows[pos])rows[pos].scrollIntoView(false);
 }

 function enter(i){
  if(items[i].back)back();
  else choose(items[i]);
 }

 items.forEach(function(item,i){
  var r=document.createElement('div');

  r.textContent=item.title;

  r.style.cssText='padding:.7em;margin:.3em 0;font-size:1.15em;border-radius:6px;cursor:pointer';

  r.onclick=function(e){
   e.stopPropagation();
   enter(i);
  };

  panel.appendChild(r);
  rows.push(r);
 });

 key=function(e){
  var c=e.keyCode||e.which;

  if(!backKey(e)&&[38,40,37,39,13].indexOf(c)<0)return;

  e.preventDefault();
  e.stopImmediatePropagation();

  if(backKey(e))return back();
  if(c===13)return enter(pos);

  pos=Math.max(0,Math.min(items.length-1,
  pos+((c===38||c===37)?-1:1)));

  draw();
 };

 document.addEventListener('keydown',key,true);
 draw();
}

function cards(doc,query,base,s,index){
 var out=[],seen={};

 Array.prototype.forEach.call(
 doc.querySelectorAll('a[href]'),function(a){

  if(norm(label(a)).indexOf(norm(query))<0)return;

  var u=resolve(a.getAttribute('href'),base,s);

  if(!u)return;

  var p=path(u);

  if(/-\d+-seriya$/i.test(p)||seen['$'+p])return;

  if(!(index===0?
   /^\/series\/[^/]+$/.test(p):
   /^\/[^/]+$/.test(p)&&
   !/^\/(search|catalog|schedule)$/i.test(p)))return;

  seen['$'+p]=true;

  out.push({
   title:String(a.textContent||label(a))
   .replace(/\s+/g,' ').trim().slice(0,100)||query,
   url:u.href,
   path:p
  });
 });

 return out;
}

function collect(doc,base,card,s,index,out){
 var parents=[card.path];

 if(index===1&&/-a$/.test(card.path))
  parents.push(card.path.slice(0,-2));

 Array.prototype.forEach.call(
 doc.querySelectorAll('a[href]'),function(a){

  var u=resolve(a.getAttribute('href'),base,s);

  if(!u)return;

  var p=path(u);

  parents.forEach(function(parent){

   if(p.indexOf(parent+'/')!==0&&
   p.indexOf(parent+'-')!==0)return;

   var tail=p.slice(parent.length);

   var m=tail.match(
    /^(?:\/|-)(\d+)(?:-seriya)?$/i
   )||tail.match(
    /^\/(?:episode|episodes|seriya)[\/-](\d+)$/i
   );

   if(!m)return;

   var n=Number(m[1]);

   if(n&&!out[n]){
    out[n]={
     title:n+' серия',
     n:n,
     url:u.href
    };
   }
  });
 });
}

function start(query,exit){

 function sources(){
  menu(query,sites.map(function(s,i){
   return {title:s.name,index:i};
  }),function(i){
   search(i.index);
  },exit);
 }

 function search(index){
  var s=sites[index],variants=[query];

  var alt=query.replace(/ё/g,'е').replace(/Ё/g,'Е');

  if(alt!==query)variants.push(alt);

  menu(s.name+' — поиск...',[],function(){},sources);

  function attempt(i){
   get(s.search+encodeURIComponent(variants[i]),s,
   function(h,b){

    try{
     var d=parse(h);
     var found=cards(d,query,b,s,index);

     if(!found.length&&i+1<variants.length)
      return attempt(i+1);

     if(!found.length){
      msg('Карточки не найдены');
      return sources();
     }

     function show(){
      menu(s.name,found,function(c){
       episodes(c,d,b,s,index,show);
      },sources);
     }

     if(found.length===1)
      episodes(found[0],d,b,s,index,sources);
     else show();

    }catch(e){
     msg('Ошибка поиска: '+e.message);
     sources();
    }

   },function(e){
    msg(e);
    sources();
   });
  }

  attempt(0);
 }

 sources();
}

function episodes(card,doc,base,s,index,back){

 menu(s.name+' — загрузка серий...',[],
 function(){},back);

 get(card.url,s,function(h,b){

  try{
   var out={};

   collect(parse(h),b,card,s,index,out);
   collect(doc,base,card,s,index,out);

   var eps=Object.keys(out).map(function(k){
    return out[k];
   }).sort(function(a,b){
    return a.n-b.n;
   });

   if(!eps.length){
    msg('Серии не распознаны');
    return back();
   }

   function show(){
    menu(s.name+' — '+eps.length+' серий',
    eps,function(ep){
     play(s,ep,show);
    },back);
   }

   show();

  }catch(e){
   msg('Ошибка серий: '+e.message);
   back();
  }

 },function(e){
  msg(e);
  back();
 });
}

function play(s,ep,back){

 menu(ep.title+' — загрузка...',[],
 function(){},back);

 get(ep.url,s,function(h,b){

  var d=parse(h);

  var nodes=d.querySelectorAll(
   'iframe[src],iframe[data-src]'
  );

  var items=[],seen={};

  Array.prototype.forEach.call(nodes,function(n){

   try{
    var u=new URL(
     n.getAttribute('data-src')||
     n.getAttribute('src'),b
    );

    if(u.protocol!=='https:'||seen[u.href])return;

    seen[u.href]=true;

    items.push({
     title:'Плеер '+(items.length+1),
     url:u.href
    });

   }catch(e){}
  });

  if(!items.length){
   msg('Встроенный плеер не найден');
   return back();
  }

  function show(){
   menu(ep.title,items,function(i){
    player(i.url,show);
   },back);
  }

  show();

 },function(e){
  msg(e);
  back();
 });
}

function player(address,back){

 clear();

 panel=document.createElement('div');

 panel.style.cssText='position:fixed;inset:0;left:0;right:0;top:0;bottom:0;background:black;z-index:999999';

 var f=document.createElement('iframe');

 f.src=address;
 f.style.cssText='width:100%;height:100%;border:0';

 f.setAttribute('allowfullscreen','true');

 f.setAttribute('allow',
 'autoplay; fullscreen; picture-in-picture');

 var x=document.createElement('div');

 x.textContent='← Назад';

 x.style.cssText='position:absolute;right:15px;top:10px;background:#333;color:white;padding:10px 20px;font-size:26px;cursor:pointer;z-index:2';

 x.onclick=back;

 panel.appendChild(f);
 panel.appendChild(x);
 document.body.appendChild(panel);

 key=function(e){
  if(backKey(e)){
   e.preventDefault();
   e.stopImmediatePropagation();
   back();
  }
 };

 document.addEventListener('keydown',key,true);
}

function custom(){

 var p=Lampa.Controller.enabled();
 var name=p&&p.name||'settings_component';

 function exit(){
  clear();
  Lampa.Controller.toggle(name);
 }

 Lampa.Input.edit({
  value:'',
  free:true
 },function(q){

  exit();

  q=String(q||'').trim();

  if(q)start(q,exit);
 });
}

function init(){

 if(window.doramabl_test_t21)return;

 window.doramabl_test_t21=true;

 Lampa.SettingsApi.addComponent({
  component:'doramabl_test',
  name:'Dorama BL TEST',
  icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></svg>'
 });

 Lampa.SettingsApi.addParam({
  component:'doramabl_test',
  param:{
   name:'doramabl_test_custom',
   type:'button'
  },
  field:{
   name:'Найти сериал',
   description:version
  },
  onChange:custom
 });
}

if(window.Lampa){
 if(window.appready)init();
 else Lampa.Listener.follow('app',function(e){
  if(e.type==='ready')init();
 });
}

})();