/* BL TEST T6.0 | 2026-12-12 | independent catalog */
(function(){
'use strict';
if(window.plugin_bl_test_t60)return;
window.plugin_bl_test_t60=true;
var version='BL TEST T6.0';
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

function Catalog(object){
 var root=$('<div class="bl60"></div>').css({height:'100%',overflowY:'auto',padding:'1em 2em',boxSizing:'border-box',background:'#171520',color:'#fff'}),head=$('<div></div>'),grid=$('<div></div>'),status=$('<div></div>'),detail=$('<div></div>');
 var dead=false,started=false,token=0,mode='new',src=sources[0],next=null,busy=false,seen={},pages={},count=0,focus=null,inDetail=false,query='',failed=false,scrollPos=0;
 root.append(head,grid,status,detail);detail.hide();
 function control(){
 if(dead)return;
 Lampa.Controller.add('content',{toggle:function(){Lampa.Controller.collectionSet(root);Lampa.Controller.collectionFocus(focus||false,root);},up:function(){Navigator.move('up');},down:function(){Navigator.move('down');},left:function(){Navigator.move('left');},right:function(){Navigator.move('right');},back:back});
 Lampa.Controller.toggle('content');
 }
 function refresh(){if(dead)return;Lampa.Controller.collectionSet(root);if(!focus){var el=root.find('.selector:visible').first();if(el.length)Lampa.Controller.collectionFocus(el[0],root);}}
 function action(label,fn,parent){
 var b=$('<div class="selector"></div>').text(label).css({display:'inline-block',padding:'.65em 1em',margin:'.25em',borderRadius:'.65em',background:'#39304d',cursor:'pointer'});
 b.on('hover:enter',function(e){if(e&&e.stopImmediatePropagation)e.stopImmediatePropagation();fn();}).on('hover:focus',function(){focus=b[0];});parent.append(b);return b;
 }
 function back(){if(inDetail){inDetail=false;detail.hide().empty();head.show();grid.show();status.show();root.scrollTop(scrollPos);focus=lastCard;control();}else Lampa.Activity.backward();}
 var lastCard=null;
 function open(c,el){
 if(dead||inDetail)return;inDetail=true;lastCard=el;scrollPos=root.scrollTop();head.hide();grid.hide();status.hide();detail.empty().show();root.scrollTop(0);focus=null;
 var layout=$('<div></div>').css({display:'flex',alignItems:'flex-start',padding:'1.2em 0'});
 if(c.picture)layout.append($('<img>').attr('src',c.picture).css({width:'26%',maxHeight:'25em',objectFit:'contain',marginRight:'2em',borderRadius:'.8em'}));
 var info=$('<div></div>').css({flex:'1',fontSize:'1.25em'});
 info.append($('<h1></h1>').text(c.title).css({fontSize:'1.8em',marginBottom:'.6em'}));
 info.append($('<p></p>').text((c.year||'Год неизвестен')+'  ·  '+c.source).css({color:'#c5b3e8',marginBottom:'1em'}));
 info.append($('<p></p>').text(c.description||'Описание отсутствует').css({lineHeight:'1.5'}));
 layout.append(info);detail.append(layout);
 var play=action('▶ Смотреть онлайн',function(){if(typeof window.doramablOpenSourceTest==='function')window.doramablOpenSourceTest(c);else Lampa.Noty.show('Требуется Dorama BL TEST T4.5');},detail);
 action('← К каталогу',back,detail);focus=play[0];control();
 }
 function tile(c){
 var b=$('<div class="selector"></div>').css({display:'inline-block',verticalAlign:'top',width:'18.5%',margin:'.75%',padding:'.4em',boxSizing:'border-box',borderRadius:'.65em',background:'#292334'});
 var im=$('<img>').css({width:'100%',height:'17em',objectFit:'contain',display:'block',borderRadius:'.45em',background:'#211c2b'});
 if(c.picture)im.attr('src',c.picture);b.append(im);
 b.append($('<div></div>').text(c.title).css({fontSize:'1.05em',height:'2.8em',overflow:'hidden',marginTop:'.45em'}));
 b.append($('<div></div>').text(c.year||'').css({color:'#c5b3e8',fontSize:'.85em'}));
 var index=count; b.on('hover:enter',function(e){if(e&&e.stopImmediatePropagation)e.stopImmediatePropagation();open(c,b[0]);});
 b.on('hover:focus',function(){focus=b[0];if(b[0].scrollIntoView)b[0].scrollIntoView(false);if(count-index<=10)load();});
 grid.append(b);
 }
 function message(t){status.empty().append($('<span></span>').text(t));}
 function load(){
 if(dead||busy||inDetail||!next)return;
 var t=token,address=next;if(pages[address]){next=null;message('Показано: '+count);return;}busy=true;message('Загрузка и проверка BL…  '+count);
 getPage(src,address,function(page){
 if(dead||t!==token)return;busy=false;
 if(!page){failed=true;message('Не удалось загрузить страницу. Показано: '+count);action('Повторить',load,status);refresh();return;}
 pages[address]=true;next=page.next;failed=failed||!!page.failed;
 var before=count;
 page.found.forEach(function(c){if(seen[c.url]||(mode==='year'&&c.year!==2026))return;seen[c.url]=true;count++;tile(c);});
 message('Показано: '+count+(next?' · прокрути вниз':failed?' · часть карточек недоступна':' · конец каталога'));
 if(next)action('Загрузить ещё',load,status);
 if(!inDetail)refresh();
 if(next&&count-before<10&&!inDetail)setTimeout(function(){if(t===token)load();},0);
 });
 }
 function choose(m,q,source){
 token++;mode=m;query=q||'';src=source||sources[0];busy=false;seen={};pages={};count=0;failed=false;focus=null;grid.empty();status.empty();root.scrollTop(0);head.empty();
 head.append($('<h1></h1>').text('BL COLLECTION').css({fontSize:'1.8em',color:'#dec9ff',marginBottom:'.35em'}));
 [['Новинки','new'],['BL 2026','year'],['Все BL','all']].forEach(function(v){var b=action(v[0],function(){choose(v[1]);},head);if(mode===v[1])b.css({background:'#7950a0'});});
 action('Поиск',function(){Lampa.Input.edit({value:query,free:true},function(q){if(q)choose('search',q,src);else control();});},head);
 action(src.name,function(){Lampa.Select.show({title:'Источник',items:sources.map(function(x){return {title:x.name,source:x};}),onSelect:function(x){choose(mode,query,x.source);},onBack:control});},head);
 next=query?(src.host==='myblwatch.com'?'https://myblwatch.com/catalog?q='+encodeURIComponent(query):'https://dorama.land/search?q='+encodeURIComponent(query)):src.url;
 control();load();
 }
 root.on('scroll',function(){if(!inDetail&&root[0].scrollHeight-root[0].scrollTop-root[0].clientHeight<500)load();});
 this.create=function(){if(this.activity)this.activity.loader(false);return root;};
 this.render=function(js){return js?root[0]:root;};
 this.start=function(){if(this.activity)this.activity.loader(false);if(!started){started=true;choose('new');}else control();};
 this.pause=function(){};this.stop=function(){};this.destroy=function(){dead=true;token++;root.remove();};
}
function init(){
 Lampa.Component.add('bl_independent_t60',Catalog);
 function add(){var m=$('.menu .menu__list').eq(0);if(!m.length||m.find('[data-sid="bl-test-t60"]').length)return;var b=$('<li class="menu__item selector" data-sid="bl-test-t60"><div class="menu__text">BL TEST T6.0</div></li>');b.on('hover:enter',function(){Lampa.Activity.push({title:'BL COLLECTION',component:'bl_independent_t60',page:1});});m.append(b);}
 add();setInterval(add,4000);Lampa.Noty.show(version);
}
if(window.appready)init();else Lampa.Listener.follow('app',function(e){if(e.type==='ready')init();});
})();
