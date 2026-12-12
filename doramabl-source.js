(function(){
'use strict';
if(window.doramabl_source_v12)return;
window.doramabl_source_v12=true;

var sites=[
['MyBLWatch','https://myblwatch.com',true],
['DoramaLand','https://dorama.land',false],
['LakornLand','https://lakorn.land',false]
];
var sources=[],movie={},panel=null,key=null;

function norm(s){
return String(s||'').trim().toLowerCase().replace(/ё/g,'е');
}
function msg(s){Lampa.Noty.show(s);}
function get(url,ok,fail){
var r=new Lampa.Reguest();
r.timeout(15000);
r.silent(url,function(h){ok(String(h||''));},fail,false,{dataType:'text'});
}
function slug(s){
var n=norm(movie.title||movie.name);
var o=norm(movie.original_title||movie.original_name);
if(n==='влюбленный глупец'||o==='fool in love')
return s[2]?'fool-in-love':'vlyublyonnyy-glupec';
if(s[2])return o.replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
var a='абвгдежзийклмнопрстуфхцчшщъыьэюя';
var b='a b v g d e zh z i y k l m n o p r s t u f h c ch sh sch _ y _ e yu ya'.split(' ');
return n.split('').map(function(c){
var i=a.indexOf(c);
return i<0?c:b[i].replace('_','');
}).join('').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
}
function load(s,done){
var name=slug(s);
if(!name)return done();
var base=s[1]+(s[2]?'/series/':'/')+name;
get(base,function(h){
var re=new RegExp('href=["\\\'][^"\\\']*/'+name+
(s[2]?'/([0-9]+)':'-([0-9]+)-seriya')+'[^"\\\']*["\\\']','gi');
var m,used={},eps=[];
while((m=re.exec(h))){
var n=Number(m[1]);
if(!n||used[n])continue;
used[n]=true;
eps.push({title:n+' серия',n:n,url:base+(s[2]?'/'+n:'-'+n+'-seriya')});
}
eps.sort(function(a,b){return b.n-a.n;});
if(eps.length)sources.push({title:s[0],host:s[1],eps:eps});
done();
},done);
}
function clear(){
if(key)document.removeEventListener('keydown',key,true);
key=null;
if(panel&&panel.parentNode)panel.parentNode.removeChild(panel);
panel=null;
}
function backKey(e){
return [8,27,461,10009].indexOf(e.keyCode||e.which)>=0;
}
function menu(title,items,select,back){
clear();
panel=document.createElement('div');
panel.style.cssText='position:fixed;left:36%;right:4%;top:12%;bottom:6%;z-index:90000;background:#181c23;color:white;padding:1em;overflow:auto;border-radius:8px';
document.body.appendChild(panel);
var head=document.createElement('h2');
head.textContent=title;
panel.appendChild(head);
var pos=0,rows=[];
items=items.slice();
items.push({title:'← Назад',back:true});
function draw(){
rows.forEach(function(r,i){
r.style.background=i===pos?'#485568':'#303640';
r.style.border=i===pos?'2px solid white':'2px solid transparent';
});
if(rows[pos])rows[pos].scrollIntoView(false);
}
function enter(i){
if(items[i].back)back();
else select(items[i]);
}
items.forEach(function(item,i){
var r=document.createElement('div');
r.textContent=item.title;
r.style.cssText='padding:.7em;margin:.3em 0;font-size:1.15em;border-radius:6px;cursor:pointer';
r.onclick=function(){enter(i);};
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
pos=Math.max(0,Math.min(items.length-1,pos+((c===38||c===37)?-1:1)));
draw();
};
document.addEventListener('keydown',key,true);
draw();
}
function showSources(){
menu('MyBLWatch',sources.map(function(s){
return {title:s.title+' — '+s.eps.length+' серий',source:s};
}),function(i){showEpisodes(i.source);},clear);
}
function showEpisodes(s){
menu(s.title,s.eps,function(e){play(s,e);},showSources);
}
function play(s,e){
msg(s.title+': '+e.title);
get(e.url,function(h){
var m=h.match(/<iframe[^>]+(?:src|data-src)=["']([^"']+)["']/i)||
h.match(/(?:data-video|data-player|data-url)=["']([^"']+)["']/i);
if(!m)return msg('Встроенный плеер не найден');
var t=document.createElement('textarea');
t.innerHTML=m[1];
var url=t.value;
if(url.indexOf('//')===0)url='https:'+url;
else if(url.charAt(0)==='/')url=s.host+url;
if(!/^https?:\/\//i.test(url))return msg('Неизвестный адрес плеера');
clear();
panel=document.createElement('div');
panel.style.cssText='position:fixed;left:0;right:0;top:0;bottom:0;background:black;z-index:999999';
var f=document.createElement('iframe');
f.src=url;
f.style.cssText='width:100%;height:100%;border:0';
f.setAttribute('allowfullscreen','true');
f.setAttribute('allow','autoplay; fullscreen; picture-in-picture');
var x=document.createElement('div');
x.textContent='✕';
x.style.cssText='position:absolute;right:15px;top:10px;background:#333;color:white;padding:10px 20px;font-size:30px;cursor:pointer';
function back(){showEpisodes(s);}
x.onclick=back;
panel.appendChild(f);
panel.appendChild(x);
document.body.appendChild(panel);
key=function(ev){
if(backKey(ev)){
ev.preventDefault();
ev.stopImmediatePropagation();
back();
}
};
document.addEventListener('keydown',key,true);
try{f.focus();}catch(err){}
},function(){msg('Ошибка загрузки серии');});
}
function open(){
var a=Lampa.Activity.active()||{};
movie=a.card||a.movie||(a.activity&&a.activity.card)||{};
sources=[];
msg('MyBLWatch: ищу источники...');
var count=sites.length;
sites.forEach(function(s){
load(s,function(){
if(--count===0){
if(sources.length)showSources();
else msg('Источники не найдены');
}
});
});
}
function visible(v){
var n=document.querySelectorAll('div,span');
for(var i=0;i<n.length;i++){
if(n[i].offsetParent&&norm(n[i].textContent)===norm(v))return true;
}
return false;
}
function inject(){
if(panel||!visible('Онлайн Мод')||visible('BWA'))return;
var roots=document.querySelectorAll('.selectbox,.selectbox__content,.scroll__body,.settings-param__items');
var names=['kodik','filmix','hdrezka','cdnvideohub'];
for(var j=0;j<roots.length;j++){
var r=roots[j];
if(!r.offsetParent||r.querySelector('.doramabl-v12'))continue;
var text=norm(r.textContent);
if(names.filter(function(n){return text.indexOf(n)>=0;}).length<2)continue;
var rows=r.querySelectorAll('.selector,.selectbox-item,.settings-param__item,div');
var sample=null;
for(var i=0;i<rows.length;i++){
if(names.indexOf(norm(rows[i].textContent))>=0){
sample=rows[i];
if(String(sample.className).indexOf('selector')>=0)break;
}
}
if(!sample||!sample.parentNode)continue;
var row=sample.cloneNode(true);
row.className=String(row.className).replace(/\b(selected|active|focus)\b/g,'')+' doramabl-v12';
row.textContent='MyBLWatch';
function enter(e){
if(e){e.preventDefault();e.stopPropagation();}
setTimeout(open,60);
}
row.addEventListener('click',enter,true);
if(window.jQuery)window.jQuery(row).on('hover:enter',enter);
sample.parentNode.appendChild(row);
return;
}
}
function start(){
if(window.doramabl_v12_started)return;
window.doramabl_v12_started=true;
var timer;
inject();
new MutationObserver(function(){
clearTimeout(timer);
timer=setTimeout(inject,50);
}).observe(document.body,{childList:true,subtree:true});
msg('MyBLWatch V12');
}
if(window.appready)start();
else Lampa.Listener.follow('app',function(e){
if(e.type==='ready')start();
});
})();
