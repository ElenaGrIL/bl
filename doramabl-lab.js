/* Dorama BL LAB | LAB 1.0 | 2026-12-12 */
(function(){
'use strict';

var version='LAB 1.0', panel=null, generation=0, screen=null, screenBack=null;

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
 var root=$('<div class="doramabl-lab-screen"></div>');
 root.css({height:'100%',overflow:'auto',background:'#181c23'});
 var started=false;
 this.create=function(){return root;};
 this.render=function(){return root;};
 this.start=function(){
  screen=root;
  if(!started){
   started=true;
   start(object.query,function(){Lampa.Activity.backward();},object.movie);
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

function aliases(c,q,d,en){
 c=c||{};d=d||{};en=en||{};
 var out=[],seen={};
 function add(v){if(typeof v!=='string')return;v=v.trim();var k=norm(v);if(!k||seen['$'+k]||v.length>150)return;seen['$'+k]=true;out.push(v);}
 var base=[q,c.name,c.title,c.original_name,c.original_title,c.bl_display_name,d.name,d.title,en.name,en.title];
 if(Array.isArray(c.bl_names))base=base.concat(c.bl_names);
 var tr=d.translations&&d.translations.translations||[];
 tr.forEach(function(t){var v=t.data||{};if(t.iso_639_1==='ru'||t.iso_639_1==='en')base.push(v.name||v.title);});
 var at=d.alternative_titles||{};
 (at.results||at.titles||[]).forEach(function(t){base.push(t.title);});
 tr.forEach(function(t){var v=t.data||{};base.push(v.name||v.title);});
 base.forEach(add);
 return out.sort(function(a,b){function rank(v){return /[А-Яа-яЁё]/.test(v)?0:/[a-z]/i.test(v)?1:2;}return rank(a)-rank(b);});
}
// TVmaze public metadata API: lookup by external ID only.
function mazeAliases(ids,cb){
 var imdb=String(ids.imdb_id||''),tvdb=String(ids.tvdb_id||'');
 var q=/^tt\d+$/.test(imdb)?'imdb='+imdb:/^\d+$/.test(tvdb)?'thetvdb='+tvdb:'';
 if(!q)return cb([]);
 var site={host:/^api\.tvmaze\.com$/i};
 function json(url,done){
  get(url,site,function(h){try{done(JSON.parse(h));}catch(e){done(null);}},function(){done(null);});
 }
 json('https://api.tvmaze.com/lookup/shows?'+q,function(show){
  if(!show||!/^\d+$/.test(String(show.id)))return cb([]);
  var ext=show.externals||{};
  if(q.indexOf('imdb=')===0&&ext.imdb!==imdb)return cb([]);
  if(q.indexOf('thetvdb=')===0&&String(ext.thetvdb)!==tvdb)return cb([]);
  json('https://api.tvmaze.com/shows/'+show.id+'/akas',function(rows){
   var out=[show.name];
   if(Array.isArray(rows))rows.forEach(function(a){if(a.country&&a.country.code==='RU')out.unshift(a.name);else out.push(a.name);});
   cb(out);
  });
 });
}
function fetchAliases(c,q,cb){
 var initial=aliases(c,q),id=c&&c.id;
 if(!/^\d+$/.test(String(id))||!Lampa.TMDB||!Lampa.Reguest)return cb(initial);
 if(c.source&&c.source!=='tmdb')return cb(initial);
 var type=c.media_type==='movie'||(!c.name&&c.title&&!c.first_air_date)?'movie':'tv';
 var d={},en={},left=2,done=false,timer;
 function finish(){if(done)return;done=true;clearTimeout(timer);var names=aliases(c,q,d,en);var ids=d.external_ids||en.external_ids||c.external_ids||c;mazeAliases(ids,function(extra){cb(aliases({bl_names:names.concat(extra)},q));});}
 function request(lang,extra,save){
  var ended=false;
  function end(v){if(ended)return;ended=true;if(v&&String(v.id)===String(id))save(v);if(--left===0)finish();}
  try{var r=new Lampa.Reguest();r.timeout(4000);r.silent(Lampa.TMDB.api(type+'/'+id+'?api_key='+encodeURIComponent(Lampa.TMDB.key())+'&language='+lang+extra),end,function(){end(null);});}catch(e){end(null);}
 }
 timer=setTimeout(finish,4500);
 request('ru-RU','&append_to_response=translations,alternative_titles,external_ids',function(v){d=v;});
 request('en-US','',function(v){en=v;});
}
function start(query,exit,movie){
 var variants=aliases(movie,query),loaded=false;
 if(movie&&movie.bl_direct){
  var idx=movie.bl_direct.source==='MyBLWatch'?0:movie.bl_direct.source==='DoramaLand'?1:-1;
  if(idx<0){msg('Неизвестный источник');return exit();}
  var site=sites[idx],u=resolve(movie.bl_direct.url,site.search,site);
  if(!u){msg('Неверная ссылка');return exit();}
  var p=path(u);
  if(!(idx===0?/^\/series\/[^/]+$/.test(p):/^\/[^/]+$/.test(p))){msg('Неверная карточка');return exit();}
  return episodes({title:query,url:u.href,path:p},parse(''),u.href,site,idx,exit);
 }
 function sources(){
  menu(variants[0]||query,sites.map(function(s,i){return {title:s.name,index:i};}),function(i){search(i.index);},exit);
 }
 function search(index){
  var s=sites[index];
  menu(s.name+' — получение названий...',[],function(){},sources);
  var token=generation;
  function run(){
   if(token!==generation)return;
   var list=variants.slice(0,16),seen={},queue=[];
   list.forEach(function(v){
    [v,v.replace(/ё/g,'е').replace(/Ё/g,'Е')].forEach(function(n){if(n&&!seen['$'+n]){seen['$'+n]=true;queue.push(n);}});
   });
   var errors=0,report=[],fallback=[];
   function attempt(i){
    if(i>=queue.length){
     var rows=report.map(function(t){return {title:t};});
     menu(s.name+' — результаты поиска',rows,function(){},sources);
     return;
    }
    menu(s.name+' — поиск: '+queue[i],[],function(){},sources);
    get(s.search+encodeURIComponent(queue[i]),s,function(h,base){
     try{
      var doc=parse(h),found=cards(doc,queue[i],base,s,index);
      report.push(queue[i]+' — найдено: '+found.length);
      if(!found.length)return attempt(i+1);
      function show(){menu(s.name,found,function(c){episodes(c,doc,base,s,index,show);},sources);}
      if(found.length===1&&!movie)episodes(found[0],doc,base,s,index,sources);
      else show();
     }catch(e){errors++;report.push(queue[i]+' — '+e.message);attempt(i+1);}
    },function(e){errors++;report.push(queue[i]+' — '+e);attempt(i+1);});
   }
   attempt(0);
  }
  if(loaded||!movie)return run();
  fetchAliases(movie,query,function(v){if(token!==generation)return;variants=v;loaded=true;run();});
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
   url:'',title:'Dorama BL LAB — '+q,
   component:'doramabl_lab_screen',page:1,query:q
  });
 });
}

// LAB 1.0: scoped experimental integration with the existing Online Mod list.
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
 Lampa.Activity.push({url:'',title:'Dorama BL LAB '+version+' — '+q,component:'doramabl_lab_screen',page:1,query:q,movie:c});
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
  if(!r.offsetParent||r.querySelector('.doramabl-lab-online'))continue;
  var rows=r.querySelectorAll('.selector'),sample=null,hits={};
  for(var k=0;k<rows.length;k++){
   var n=norm(rows[k].textContent);
   if(names.indexOf(n)>=0){hits[n]=true;if(!sample)sample=rows[k];}
  }
  if(Object.keys(hits).length<2||!sample||!sample.parentNode)continue;
  var c=currentCard();
  if(!cardQuery(c))continue;
  var parent=sample.parentNode;
  if(parent.querySelector('.doramabl-lab-online'))return;
  var row=sample.cloneNode(false);
  row.removeAttribute('id');
  row.className=String(row.className).replace(/\b(selected|active|focus)\b/g,'')+' doramabl-lab-online';
  row.textContent='Dorama BL LAB '+version;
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

 if(window.doramabl_lab_t44)return;

 window.doramabl_lab_t44=true;
 setTimeout(function(){try{msg('Dorama BL LAB '+version);}catch(e){}},2500);
 Lampa.Component.add('doramabl_lab_screen',TestScreen);
 window.doramablOpenSourceLab=function(c){
  Lampa.Activity.push({url:'',title:'Dorama BL LAB 1.0 — '+c.title,component:'doramabl_lab_screen',page:1,query:c.title,movie:{bl_direct:{source:c.source,url:c.url}}});
 };

 Lampa.SettingsApi.addComponent({
  component:'doramabl_lab',
  name:'Dorama BL LAB',
  icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></svg>'
 });

 Lampa.SettingsApi.addParam({
  component:'doramabl_lab',
  param:{
   name:'doramabl_lab_custom',
   type:'button'
  },
  field:{
   name:'Найти сериал',
   description:version
  },
  onChange:custom
 });
 // LAB: no injection into shared Online Mod.
}

if(window.Lampa){
 if(window.appready)init();
 else Lampa.Listener.follow('app',function(e){
  if(e.type==='ready')init();
 });
}

})();