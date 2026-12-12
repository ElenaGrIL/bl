/* BL TEST T5.0 | 2026-12-12 | source-first experimental catalog */
(function(){
'use strict';
if(window.plugin_bl_test_t50)return;
window.plugin_bl_test_t50=true;
var version='BL TEST T5.0';
var sources=[
 {name:'MyBLWatch',url:'https://myblwatch.com/catalog?sort=new',host:'myblwatch.com'},
 {name:'DoramaLand',url:'https://dorama.land/tags/tayskie-lakorny-p',host:'dorama.land'}
];
function url(v,b){try{if(!v)return null;var u=new URL(v,b);return u.protocol==='https:'?u:null;}catch(e){return null;}}
function fetch(u,cb){
 var x=new XMLHttpRequest(),done=false;
 function end(d,b){if(done)return;done=true;cb(d,b);}
 try{x.open('GET',u,true);x.timeout=10000;
 x.onload=function(){var b=x.responseURL||u;try{if(x.status<200||x.status>=300||new URL(b).hostname!==new URL(u).hostname)return end(null);end(new DOMParser().parseFromString(x.responseText,'text/html'),b);}catch(e){end(null);}};
 x.onerror=x.ontimeout=function(){end(null);};x.send();}catch(e){end(null);}
}
function isBL(t){return /(?:\bGay Romance\b|\bBoys[’' ]* Love\b|\bBL\b|яой|сёнэн-ай|сенен-ай)/i.test(t)&&!/(?:\bLesbian Romance\b|\bGirls[’' ]* Love\b|\bGL\b|сёдзё-ай|юри)/i.test(t);}
function links(doc,base,source){
 var out=[],seen={};
 Array.prototype.forEach.call(doc.querySelectorAll('a[href]'),function(a){
 var u=url(a.getAttribute('href'),base),im=a.querySelector('img');
 if(!u||u.hostname!==source.host||!im)return;
 var p=u.pathname.replace(/\/$/,'');
 if(source.host==='myblwatch.com'?!/^\/series\/[^/]+$/.test(p):!/^\/[^/]+$/.test(p)||/-\d+-seriya$/.test(p))return;
 u.search='';u.hash='';if(seen[u.href])return;
 var t=(im.getAttribute('alt')||a.getAttribute('title')||a.textContent||'').trim();
 if(!t)return;
 seen[u.href]=true;
 var pic=url(im.getAttribute('data-src')||im.getAttribute('src'),base);
 var context=a.parentElement?a.parentElement.textContent:'';var yr=t.match(/\b(19\d{2}|20\d{2})\b/)||context.match(/\b(19\d{2}|20\d{2})\b/);out.push({title:t,picture:pic?pic.href:'',url:u.href,year:yr?Number(yr[1]):0});
 });return out;
}
function verify(doc,c,source){
 if(!doc)return null;var h=doc.querySelector('h1');if(!h)return null;
 var tags=[];
 if(source.host==='dorama.land'){
  var genre=null;
  Array.prototype.some.call(doc.querySelectorAll('dt,th,div,span,b,strong'),function(n){
   if(!/^Жанр(?:ы)?\s*:?$/i.test(n.textContent.trim()))return false;
   var sibling=n.nextElementSibling;
   if(sibling&&sibling.textContent.length<350){genre=sibling.textContent.trim();return true;}
   var parent=n.parentElement;
   if(parent&&parent.textContent.length<350){genre=parent.textContent.trim();return true;}
   return false;
  });
  if(!genre||!isBL(genre))return null;
 }
 Array.prototype.forEach.call(doc.querySelectorAll('a,span,button'),function(n){
 var t=n.textContent.trim();
 if(t.length<85&&/(?:\bGay Romance\b|\bBoys[’' ]* Love\b|\bBL\b|яой|сёнэн-ай|сенен-ай|\bGirls[’' ]* Love\b|\bGL\b|юри)/i.test(t)&&!n.querySelector('a,span,button'))tags.push(t);
 });
 if(!isBL(tags.join(' ')))return null;
 var t=h.textContent.trim();if(!t)return null;
 if(source.host==='dorama.land')t=t.replace(/\s+(?:лакорн|дорама|сериал)\s*\(?(\d{4})\)?(?:\s+смотреть.*)?$/i,' ($1)').replace(/\s+смотреть онлайн.*$/i,'');
 var yr=t.match(/\b(19\d{2}|20\d{2})\b/);
 var pic=doc.querySelector('meta[property="og:image"]'),desc=doc.querySelector('meta[name="description"]'),p=pic&&url(pic.content,c.url);
 return {title:t,picture:c.picture||(p?p.href:''),url:c.url,description:desc?desc.content:'',source:source.name,year:yr?Number(yr[1]):(c.year||0)};
}
function nextPage(doc,base,source){
 var current=url(base,base),p=Number(current.searchParams.get('page')||1),next=null; if(!current)return null;
 Array.prototype.forEach.call(doc.querySelectorAll('a[href]'),function(a){
 var u=url(a.getAttribute('href'),base);
 if(u&&u.hostname===source.host&&u.pathname===current.pathname&&Number(u.searchParams.get('page'))===p+1){current.searchParams.forEach(function(v,k){if(k!=='page'&&!u.searchParams.has(k))u.searchParams.set(k,v);});next=u.href;}
 });return next;
}
var pageCache={},pending={},cacheKey='bl_test_t45_verified';
try{var stored=JSON.parse(localStorage.getItem(cacheKey)||'{}');Object.keys(stored).forEach(function(k){if(Date.now()-stored[k].time<21600000)pageCache[k]=stored[k];});}catch(e){}
function saveCache(){try{localStorage.setItem(cacheKey,JSON.stringify(pageCache));}catch(e){}}
function getPage(src,address,cb,early){
 if(pageCache[address]){cb(pageCache[address]);return;}
 if(pending[address]){pending[address].push(cb);return;}
 pending[address]=[cb];
 function finish(result){var wait=pending[address]||[];delete pending[address];if(result&&!result.failed){pageCache[address]=result;saveCache();}wait.forEach(function(fn){fn(result);});}
 fetch(address,function(doc,base){
 if(!doc)return finish(null);
 var cards=links(doc,base,src),next=nextPage(doc,base,src),found=[],i=0,active=0,preview=false,failed=0;
 function pump(){
 while(active<5&&i<cards.length){
 (function(c,pos){active++;function done(d){active--;if(!d)failed++;var item=verify(d,c,src);if(item){item.position=pos;found.push(item);}
 if(early&&!preview&&found.length>=14){preview=true;early({found:found.slice().sort(function(a,b){return a.position-b.position;}),next:next});}
 pump();}fetch(c.url,function(d){if(d)done(d);else fetch(c.url,done);});})(cards[i],i);i++;
 }
 if(!active&&i>=cards.length&&pending[address])finish({found:found.sort(function(a,b){return a.position-b.position;}),next:next,count:cards.length,time:Date.now(),failed:failed});
 }
 pump();
 });
}
function nativeCard(c){return {params:{on:{'hover:enter':function(){openNative({bl_item:c});}}},id:c.url,name:c.title.replace(/\s*\(\d{4}\)\s*$/,''),title:c.title.replace(/\s*\(\d{4}\)\s*$/,''),first_air_date:c.year?c.year+'-01-01':'',img:c.picture,poster:c.picture,background_image:c.picture,overview:c.description,source:'bl_test_t50',bl_item:c};}
function subset(list,key){var a=list.slice();if(key==='year')return a.filter(function(c){return c.year===new Date().getFullYear();});if(key==='new')return a.filter(function(c){return c.year===new Date().getFullYear();}).sort(function(x,y){return x.position-y.position;});return a;}
var opening=false;
function openNative(c){
 if(opening)return;
 if(c&&c.bl_search){Lampa.Activity.push({title:'Поиск BL',component:'bl_test_main_t50',page:1,search:true});return;}
 if(!c||!c.bl_item){Lampa.Noty.show('Нет данных карточки BL');return;}
 var item=c.bl_item;
 opening=true;
 try{
  var info=$('<div></div>').css({display:'flex',alignItems:'flex-start',padding:'1em'});
  if(item.picture)info.append($('<img>').attr('src',item.picture).css({width:'7em',marginRight:'1em',borderRadius:'.4em'}));
  info.append($('<div></div>').text(item.description||'Описание отсутствует').css({flex:'1',whiteSpace:'normal'}));
  Lampa.Select.show({title:item.title,items:[
   {title:'Описание',html:info,noenter:true},
   {title:'Смотреть онлайн — '+item.source,selected:true,play:true},
   {title:'Назад'}
  ],onSelect:function(row){
   opening=false;
   if(row.play){
    if(typeof window.doramablOpenSourceTest==='function')window.doramablOpenSourceTest(item);
    else{Lampa.Noty.show('Требуется Dorama BL TEST T4.5');Lampa.Controller.toggle('content');}
   }else Lampa.Controller.toggle('content');
  },onBack:function(){opening=false;Lampa.Controller.toggle('content');}});
 }catch(e){opening=false;Lampa.Noty.show('BL: '+e.message);}
}
function bindCard(card,data){
 if(!card||!data)return;
 function enter(){openNative(data);}
 if(typeof card.use==='function')card.use({onlyEnter:enter,onCreate:function(){
  var el=this.render&&this.render();
  if(el&&el.off&&el.on){el.off('hover:enter');el.on('hover:enter',enter);}
 }});
}
function NativeMain(object){
 var comp=Lampa.Maker.make('Main',object),built=false,dead=false;
 var sections=[{title:'🔥 Новые BL — '+new Date().getFullYear(),key:'new'},{title:'🆕 BL '+new Date().getFullYear(),key:'year'},{title:'⭐ Популярные BL (порядок источника)',key:'popular'},{title:'❤️ Все BL',key:'all'}];
 comp.use({
 onCreate:function(){var self=this;self.activity.loader(true);
 function show(page){if(dead||built||!page)return;built=true;self.activity.loader(false);var rows=sections.map(function(sec){return {title:sec.title,results:subset(page.found,sec.key).map(nativeCard),bl_title:sec.title,bl_key:sec.key,page:1,total_pages:page.next?2:1,total_results:page.found.length,params:{items:{view:7}}};});rows.push({title:'Поиск и источники',results:[{id:'bl-search',name:'Поиск BL',bl_search:true,source:'bl_test_t50'}],page:1,total_pages:1,total_results:1});self.build(rows);}
 getPage(sources[0],sources[0].url,function(page){if(!page){self.activity.loader(false);Lampa.Noty.show('MyBLWatch недоступен');return;}show(page);});
 },
 onInstance:function(line,data){line.use({onMore:function(){if(!data.bl_key){openNative({bl_search:true});return;}Lampa.Activity.push({title:data.bl_title,component:'bl_test_section_t50',page:1,category:data.bl_key});},onInstance:function(card,cardData){bindCard(card,cardData);}});}
 });
 var destroy=comp.destroy; if(typeof destroy==='function')comp.destroy=function(){dead=true;return destroy.apply(comp,arguments);};
 return comp;
}
function makeFeed(src,address,category,reader){
 var next=address,seenPages={},seenItems={},queue=[],ended=false,busy=false,failed=false,number=0,delivered=0;
 function take(ok,fail){
 if(busy)return fail('busy');
 busy=true;
 function deliver(){
 busy=false;number++;
 var items=queue.splice(0,28);delivered+=items.length;
 ok({results:items.map(nativeCard),page:number,total_pages:ended&&!queue.length?number:number+1,total_results:ended&&!queue.length?delivered:Math.max(delivered+queue.length+28,number*28+28)});
 }
 function advance(){
 if(queue.length>=28||ended)return deliver();
 if(!next||seenPages[next]){ended=true;return deliver();}
 var address=next;
 reader(src,address,function(page){
 if(!page){busy=false;return fail('network');}
 seenPages[address]=true;next=page.next;
 subset(page.found,category).forEach(function(c){if(!seenItems[c.url]){seenItems[c.url]=true;queue.push(c);}});
 if(!next||seenPages[next])ended=true;
 if(page.failed)failed=true;
 if(queue.length>=28&&number===0)return deliver();
 if(queue.length&&ended)return deliver();
 setTimeout(advance,0);
 });
 }
 advance();
 }
 return {take:take};
}
function NativeSection(object){
 var comp=new Lampa.InteractionCategory(object),dead=false;
 var feed=makeFeed(sources[0],object.address||sources[0].url,object.category,getPage);
 function first(self){
  self.activity.loader(true);
  feed.take(function(json){if(dead)return;self.activity.loader(false);if(json.results.length)self.build(json);else self.empty();},function(){if(dead)return;self.activity.loader(false);self.empty();Lampa.Noty.show('Ошибка загрузки BL');});
 }
 function nextPage(resolve,reject){feed.take(function(json){if(!dead){comp.total_pages=json.total_pages;resolve(json);}},function(){if(!dead){if(comp.object&&comp.object.page>1)comp.object.page--;reject();}});}
 if(typeof comp.use==='function'&&typeof comp.emit==='function'){
  // Native category contract: base.create initializes scroll; onCreate loads data.
  comp.use({onCreate:function(){first(this);},onNext:nextPage,onInstance:bindCard});
 }else{
  comp.create=function(){first(this);return this.render();};
  comp.nextPageReuest=function(next,resolve,reject){nextPage(resolve,reject);};
  comp.onEnter=function(card,data){openNative(data&&data.bl_item?data:card&&card.bl_item?card:card&&card.data);};
 }
 var destroy=comp.destroy;if(typeof destroy==='function')comp.destroy=function(){dead=true;return destroy.apply(comp,arguments);};
 return comp;
}
function Screen(object){
 var root=$('<div></div>').css({height:'100%',overflow:'auto',padding:'1em 2em'}),dead=false,started=false,back,serial=0,cache=pageCache,lastFocus=null;
 function activate(){
 Lampa.Controller.add('content',{
 toggle:function(){Lampa.Controller.collectionSet(root);Lampa.Controller.collectionFocus(lastFocus||false,root);},
 up:function(){Navigator.move('up');},down:function(){Navigator.move('down');},left:function(){Navigator.move('left');},right:function(){Navigator.move('right');},back:function(){if(back)back();}
 });Lampa.Controller.toggle('content');
 }
 function button(t,fn,pic){
 var r=$('<div class="selector"></div>').css({padding:'.65em',margin:'.3em 0',background:'#303640',borderRadius:'6px',display:'flex',alignItems:'center'});
 if(pic)r.append($('<img>').attr('src',pic).css({width:'3em',marginRight:'1em'}));
 r.append($('<span></span>').text(t));r.on('hover:enter',fn).on('hover:focus',function(){if(r[0].scrollIntoView)r[0].scrollIntoView(false);});root.append(r);
 }
 function tile(c,grid,fn){
 var r=$('<div class="selector"></div>').css({display:'inline-block',verticalAlign:'top',width:'18.5%',margin:'0.75%',padding:'.45em',boxSizing:'border-box',borderRadius:'.5em',background:'rgba(30,35,45,.65)'});
 var im=$('<img>').attr('src',c.picture||'').css({width:'100%',height:'17em',objectFit:'contain',borderRadius:'.35em',display:'block'});
 r.append(im);r.append($('<div></div>').text(c.title).css({fontSize:'1.15em',height:'2.8em',overflow:'hidden',paddingTop:'.45em'}));
 r.on('hover:enter',fn).on('hover:focus',function(){lastFocus=r[0];if(r[0].scrollIntoView)r[0].scrollIntoView(false);});grid.append(r);
 }
 function selectCategory(found,category){
 var list=found.slice(),year=new Date().getFullYear();
 if(category==='year')return list.filter(function(c){return c.year===year;});
 if(category==='new')return list.filter(function(c){return c.year===year;}).sort(function(a,b){return a.position-b.position;});
 return list;
 }
 function home(){
 serial++;lastFocus=null;root.empty();root.scrollTop(0);back=function(){Lampa.Activity.backward();};
 var src=sources[0],saved=cache[src.url];
 button('Источники и поиск',menu);
 if(!saved){button('Загрузить BL',function(){load(src,src.url,'all');});loadHome();return;}
 var sections=[{title:'🔥 Новые BL',key:'new'},{title:'🆕 BL '+new Date().getFullYear(),key:'year'},{title:'⭐ Популярные BL — порядок каталога источника',key:'popular'},{title:'❤️ Все BL',key:'all'}];
 sections.forEach(function(section){
 var bar=$('<h2></h2>').text(section.title).css({margin:'1em 0 .4em'});root.append(bar);
 var grid=$('<div></div>');root.append(grid);
 selectCategory(saved.found,section.key).slice(0,5).forEach(function(c){tile(c,grid,function(){detailHome(c,src);});});
 button('Все в разделе →',function(){load(src,src.url,section.key);});
 });activate();
 }
 function detailHome(c,src){detail(c,src,src.url,'all');back=home;root.find('.selector').first().off('hover:enter').on('hover:enter',home);}
 function loadHome(){load(sources[0],sources[0].url,'home');}
 function menu(){
 serial++;lastFocus=null;root.empty();back=function(){Lampa.Activity.backward();};button('← Назад',back);
 sources.forEach(function(src){
 button(src.name,function(){load(src,src.url);});
 button('Поиск: '+src.name,function(){
 Lampa.Input.edit({value:'',free:true},function(q){
 if(q)load(src,src.host==='myblwatch.com'?'https://myblwatch.com/catalog?q='+encodeURIComponent(q):'https://dorama.land/search?q='+encodeURIComponent(q));else menu();
 });
 });
 });activate();
 }
 function load(src,address,category){
 var token=++serial;lastFocus=null;root.empty();root.scrollTop(0);back=home;button('← Назад',home);
 var status=$('<div></div>').text(src.name+' — загрузка и проверка BL');root.append(status);activate();
 function display(found,next,count){
 if(dead||token!==serial)return;
 if(category==='home'){home();return;}
 root.empty();lastFocus=null;button('← Главная BL',home);button('Источники и поиск',menu);
 root.append($('<h2></h2>').text(src.name+' — BL ('+found.length+')').css({margin:'.5em 0'}));
 var grid=$('<div></div>');root.append(grid);
 var list=selectCategory(found,category);
 list.forEach(function(c){tile(c,grid,function(){detail(c,src,address,category);});});
 if(!found.length)root.append($('<p></p>').text('BL не найдено. Проверено карточек: '+count));
 if(next)button('Следующая страница →',function(){load(src,next,category);});activate();
 }
 if(cache[address]){var saved=cache[address];display(saved.found,saved.next,saved.count);return;}
 fetch(address,function(doc,base){
 if(dead||token!==serial)return;
 if(!doc){status.text('Источник недоступен');return;}
 var cards=links(doc,base,src),next=nextPage(doc,base,src),i=0,active=0,found=[],finished=0,shown=false;
 function pump(){
 if(dead||token!==serial||shown)return;
 while(active<3&&i<cards.length){
 (function(c,position){
 active++;fetch(c.url,function(d){
 if(dead||token!==serial)return;
 active--;finished++;
 var item=verify(d,c,src);if(item){item.position=position;found.push(item);}
 status.text('Проверено '+finished+' из '+cards.length+'; BL: '+found.length);
 pump();
 });
 })(cards[i],i);i++;
 }
 if(active||i<cards.length)return;
 shown=true;
 found.sort(function(a,b){return a.position-b.position;});
 cache[address]={found:found,next:next,count:cards.length};
 display(found,next,cards.length);
 }
 pump();
 });
 }
 function detail(c,src,address,category){
 serial++;lastFocus=null;root.empty();back=function(){load(src,address,category);};button('← Назад к каталогу',back);
 var layout=$('<div></div>').css({display:'flex',alignItems:'flex-start',padding:'1em 0'});
 if(c.picture)layout.append($('<img>').attr('src',c.picture).css({width:'25%',maxHeight:'23em',objectFit:'contain',marginRight:'2em',borderRadius:'.5em'}));
 var info=$('<div></div>').css({flex:'1',fontSize:'1.3em'});
 info.append($('<h2></h2>').text(c.title).css({fontSize:'1.7em',marginBottom:'.7em'}));
 info.append($('<p></p>').text(c.description));info.append($('<p></p>').text('Источник: '+c.source).css({opacity:'.7',marginTop:'1em'}));
 layout.append(info);root.append(layout);
 button('Смотреть онлайн — '+c.source,function(){
 if(typeof window.doramablOpenSourceTest!=='function'){Lampa.Noty.show('Требуется Dorama BL TEST T4.5');return;}
 window.doramablOpenSourceTest(c);
 });activate();
 }
 this.create=function(){if(this.activity)this.activity.loader(false);return root;};this.render=function(js){return js?root[0]:root;};
 this.start=function(){if(this.activity)this.activity.loader(false);if(!started){started=true;if(object&&object.item){var c=object.item;detail(c,c.source==='DoramaLand'?sources[1]:sources[0],sources[0].url,'all');back=function(){Lampa.Activity.backward();};root.find('.selector').first().off('hover:enter').on('hover:enter',back);}else if(object&&object.search){menu();}else if(object&&object.category){load(sources[0],sources[0].url,object.category);}else home();}else activate();};
 this.pause=function(){};this.stop=function(){};this.empty=function(){};
 this.destroy=function(){dead=true;serial++;root.remove();};
}
function init(){
 Lampa.Component.add('bl_test_main_t50',Screen);
 Lampa.Component.add('bl_test_native_t50',NativeMain);
 Lampa.Component.add('bl_test_section_t50',NativeSection);
 Lampa.Component.add('bl_test_detail_t50',Screen);
 function add(){
 var m=$('.menu .menu__list').eq(0);
 if(!m.length||m.find('[data-sid="bl-test-t50"]').length)return;
 var b=$('<li class="menu__item selector" data-sid="bl-test-t50"><div class="menu__text">BL TEST T5.0</div></li>');
 b.on('hover:enter',function(){Lampa.Activity.push({title:version,component:'bl_test_native_t50',page:1});});m.append(b);
 }
 add();setInterval(add,4000);Lampa.Noty.show(version);
}
if(window.appready)init();else Lampa.Listener.follow('app',function(e){if(e.type==='ready')init();});
})();
