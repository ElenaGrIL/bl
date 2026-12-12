/* Dorama BL TEST | T4.0 | 2026-12-12 */
(function(){
'use strict';

var version='T4.0', panel=null, generation=0, screen=null, screenBack=null;

var sites=[
 {name:'MyBLWatch',search:'https://myblwatch.com/catalog?q=',host:/^myblwatch\.com$/i},
 {name:'DoramaLand',search:'https://dorama.land/search?q=',host:/^dorama\.land$/i}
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
 if(panel&&panel.parentNode)panel.parentNode.removeChild(panel);
 panel=null;
}

function activate(){
 if(!screen)return;
 Lampa.Controller.add('content',{
  toggle:function(){
   if(!screen)return;
   Lampa.Controller.collectionSet(screen);
   Lampa.Controller.collectionFocus(false,screen);
  },
  up:function(){Navigator.move('up');},
  down:function(){Navigator.move('down');},
  left:function(){Navigator.move('left');},
  right:function(){Navigator.move('right');},
  back:function(){if(screenBack)screenBack();}
 });
 Lampa.Controller.toggle('content');
}

function menu(title,items,choose,back){
 clear();
 if(!screen)return;
 screenBack=back;
 panel=document.createElement('div');
 panel.style.cssText='padding:1em 2em;box-sizing:border-box;min-height:100%;background:#181c23;color:white';
 screen[0].appendChild(panel);
 var head=document.createElement('h2');
 head.textContent=title;
 panel.appendChild(head);
 items=[{title:'← Назад',back:true}].concat(items);
 items.forEach(function(item){
  var r=document.createElement('div');
  r.className='selector';
  r.textContent=item.title;
  r.style.cssText='padding:.7em;margin:.3em 0;font-size:1.15em;border-radius:6px;cursor:pointer;background:#303640';
  $(r).on('hover:enter',function(){
   if(item.back)back();
   else choose(item);
  });
  $(r).on('hover:focus',function(){
   if(r.scrollIntoView)r.scrollIntoView(false);
  });
  panel.appendChild(r);
 });
 activate();
}

function TestScreen(object){
 var root=$('<div class="doramabl-t22-screen"></div>');
 root.css({height:'100%',overflow:'auto',background:'#181c23'});
 var started=false;
 this.create=function(){return root;};
 this.render=function(){return root;};
 this.start=function(){
  screen=root;
  if(!started){
   started=true;
   start(object.query,function(){Lampa.Activity.backward();});
  }else activate();
 };
 this.stop=function(){};
 this.pause=function(){};
 this.empty=function(){};
 this.destroy=function(){
  if(screen===root){
   clear();
   screen=null;
   screenBack=null;
  }
  root.remove();
 };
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
 if(!screen)return;
 screenBack=back;
 panel=document.createElement('div');
 panel.style.cssText='position:relative;width:100%;height:82vh;background:black';
 var f=document.createElement('iframe');
 f.src=address;
 f.style.cssText='width:100%;height:100%;border:0';
 f.setAttribute('allowfullscreen','true');
 f.setAttribute('allow','autoplay; fullscreen; picture-in-picture');
 var x=document.createElement('div');
 x.className='selector';
 x.textContent='← Назад';
 x.style.cssText='position:absolute;right:15px;top:10px;background:#333;color:white;padding:10px 20px;font-size:26px;cursor:pointer;z-index:2';
 $(x).on('hover:enter',back);
 panel.appendChild(f);
 panel.appendChild(x);
 screen[0].appendChild(panel);
 activate();
}

function custom(){
 Lampa.Input.edit({value:'',free:true},function(q){
  q=String(q||'').trim();
  if(!q)return;
  if(typeof Lampa.Controller.toContent==='function')
   Lampa.Controller.toContent();
  Lampa.Activity.push({
   url:'',title:'Dorama BL TEST — '+q,
   component:'doramabl_test_screen',page:1,query:q
  });
 });
}

// T4.0: scoped experimental integration with the existing Online Mod list.
function currentCard(){
 try{
  var a=Lampa.Activity.active()||{};
  return a.card||a.movie||(a.activity&&(a.activity.card||a.activity.movie))||{};
 }catch(e){return {};}
}
function cardQuery(c){
 return String(c.title||c.name||c.original_title||c.original_name||'').trim();
}
function openCard(c){
 var q=cardQuery(c);
 if(!q){msg('Dorama BL: карточка не найдена');return;}
 if(Lampa.Select&&typeof Lampa.Select.close==='function')Lampa.Select.close();
 if(typeof Lampa.Controller.toContent==='function')Lampa.Controller.toContent();
 Lampa.Activity.push({url:'',title:'Dorama BL TEST '+version+' — '+q,component:'doramabl_test_screen',page:1,query:q,movie:c});
}
function injectOnline(){
 if(panel)return;
 var roots=document.querySelectorAll('.selectbox,.selectbox__content,.scroll__body,.settings-param__items');
 var names=['kodik','filmix','hdrezka','cdnvideohub'];
 var labels=document.querySelectorAll('div,span');
 var online=false;
 for(var i=0;i<labels.length;i++){
  if(labels[i].offsetParent&&norm(labels[i].textContent)==='онлайн мод'){online=true;break;}
 }
 if(!online)return;
 for(var j=0;j<roots.length;j++){
  var r=roots[j];
  if(!r.offsetParent||r.querySelector('.doramabl-t40-online'))continue;
  var rows=r.querySelectorAll('.selector'),sample=null,hits={};
  for(var k=0;k<rows.length;k++){
   var n=norm(rows[k].textContent);
   if(names.indexOf(n)>=0){hits[n]=true;if(!sample)sample=rows[k];}
  }
  if(Object.keys(hits).length<2||!sample||!sample.parentNode)continue;
  var c=currentCard();
  if(!cardQuery(c))continue;
  var parent=sample.parentNode;
  if(parent.querySelector('.doramabl-t40-online'))return;
  var row=sample.cloneNode(false);
  row.removeAttribute('id');
  row.className=String(row.className).replace(/\b(selected|active|focus)\b/g,'')+' doramabl-t40-online';
  row.textContent='Dorama BL TEST '+version;
  var busy=false;
  function enter(e){
   if(e){e.preventDefault();e.stopPropagation();}
   if(busy)return;busy=true;
   var selected=currentCard();
   if(!cardQuery(selected))selected=c;
   openCard(selected);
  }
  $(row).on('hover:enter',enter);
  parent.appendChild(row);
  return;
 }
}
function watchOnline(){
 if(!window.MutationObserver)return;
 var timer;
 new MutationObserver(function(){
  clearTimeout(timer);timer=setTimeout(injectOnline,80);
 }).observe(document.body,{childList:true,subtree:true});
 injectOnline();
}

function init(){

 if(window.doramabl_test_t40)return;

 window.doramabl_test_t40=true;
 try{msg('Dorama BL TEST '+version);}catch(e){}
 Lampa.Component.add('doramabl_test_screen',TestScreen);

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
 watchOnline();
}

if(window.Lampa){
 if(window.appready)init();
 else Lampa.Listener.follow('app',function(e){
  if(e.type==='ready')init();
 });
}

})();