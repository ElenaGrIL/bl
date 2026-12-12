/* BL TEST T4.1 | 2026-12-12 | source-first experimental catalog */
(function(){
'use strict';
if(window.plugin_bl_test_t41)return;
window.plugin_bl_test_t41=true;
var version='BL TEST T4.1';
var sources=[
 {name:'MyBLWatch',url:'https://myblwatch.com/catalog',host:'myblwatch.com'},
 {name:'DoramaLand',url:'https://dorama.land/',host:'dorama.land'}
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
 out.push({title:t,picture:pic?pic.href:'',url:u.href});
 });return out;
}
function verify(doc,c,source){
 if(!doc)return null;var h=doc.querySelector('h1');if(!h)return null;
 var tags=[];
 Array.prototype.forEach.call(doc.querySelectorAll('a,span,button'),function(n){
 var t=n.textContent.trim();
 if(t.length<85&&/(?:\bGay Romance\b|\bBoys[’' ]* Love\b|\bBL\b|яой|сёнэн-ай|сенен-ай|\bGirls[’' ]* Love\b|\bGL\b|юри)/i.test(t)&&!n.querySelector('a,span,button'))tags.push(t);
 });
 if(!isBL(tags.join(' ')))return null;
 var t=h.textContent.trim();if(!t)return null;
 var pic=doc.querySelector('meta[property="og:image"]'),desc=doc.querySelector('meta[name="description"]'),p=pic&&url(pic.content,c.url);
 return {title:t,picture:c.picture||(p?p.href:''),url:c.url,description:desc?desc.content:'',source:source.name};
}
function nextPage(doc,base,source){
 var current=url(base,base),p=Number(current.searchParams.get('page')||1),next=null;
 Array.prototype.forEach.call(doc.querySelectorAll('a[href]'),function(a){
 var u=url(a.getAttribute('href'),base);
 if(u&&u.hostname===source.host&&u.pathname===current.pathname&&Number(u.searchParams.get('page'))===p+1)next=u.href;
 });return next;
}
function Screen(){
 var root=$('<div></div>').css({height:'100%',overflow:'auto',padding:'1em 2em'}),dead=false,started=false,back,serial=0,cache={},lastFocus=null;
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
 var im=$('<img>').attr('src',c.picture||'').css({width:'100%',height:'12em',objectFit:'cover',borderRadius:'.35em',display:'block'});
 r.append(im);r.append($('<div></div>').text(c.title).css({fontSize:'1.15em',height:'2.8em',overflow:'hidden',paddingTop:'.45em'}));
 r.on('hover:enter',fn).on('hover:focus',function(){lastFocus=r[0];if(r[0].scrollIntoView)r[0].scrollIntoView(false);});grid.append(r);
 }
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
 function load(src,address){
 var token=++serial;lastFocus=null;root.empty();back=menu;button('← Назад',menu);
 var status=$('<div></div>').text(src.name+' — загрузка и проверка BL');root.append(status);activate();
 function display(found,next,count){
 if(dead||token!==serial)return;
 root.empty();lastFocus=null;button('← Источники и поиск',menu);
 root.append($('<h2></h2>').text(src.name+' — BL ('+found.length+')').css({margin:'.5em 0'}));
 var grid=$('<div></div>');root.append(grid);
 found.forEach(function(c){tile(c,grid,function(){detail(c,src,address);});});
 if(!found.length)root.append($('<p></p>').text('BL не найдено. Проверено карточек: '+count));
 if(next)button('Следующая страница →',function(){load(src,next);});activate();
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
 function detail(c,src,address){
 serial++;lastFocus=null;root.empty();back=function(){load(src,address);};button('← Назад к каталогу',back);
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
 this.create=function(){return root;};this.render=function(){return root;};
 this.start=function(){if(!started){started=true;load(sources[0],sources[0].url);}else activate();};
 this.pause=function(){};this.stop=function(){};this.empty=function(){};
 this.destroy=function(){dead=true;serial++;root.remove();};
}
function init(){
 Lampa.Component.add('bl_test_main_t41',Screen);
 function add(){
 var m=$('.menu .menu__list').eq(0);
 if(!m.length||m.find('[data-sid="bl-test-t41"]').length)return;
 var b=$('<li class="menu__item selector" data-sid="bl-test-t41"><div class="menu__text">BL TEST T4.1</div></li>');
 b.on('hover:enter',function(){Lampa.Activity.push({title:version,component:'bl_test_main_t41',page:1});});m.append(b);
 }
 add();setInterval(add,4000);Lampa.Noty.show(version);
}
if(window.appready)init();else Lampa.Listener.follow('app',function(e){if(e.type==='ready')init();});
})();
