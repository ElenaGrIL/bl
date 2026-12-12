/* BL TEST | T3.5 | 2026-12-12 */
(function () {
'use strict';

if (window.plugin_bl_test_t35) return;
window.plugin_bl_test_t35 = true;

var BL_CONFIG = {
    bl: {
        title: 'BL TEST T3.5',

        icon:
            '<svg viewBox="0 0 24 24" fill="currentColor">' +
            '<path d="M12 21.35l-1.45-1.32C5.4 15.36 ' +
            '2 12.28 2 8.5 2 5.42 4.42 3 7.5 3' +
            'c1.74 0 3.41.81 4.5 2.09' +
            'C13.09 3.81 14.76 3 16.5 3' +
            '19.58 3 22 5.42 22 8.5' +
            'c0 3.78-3.4 6.86-8.55 11.54' +
            'L12 21.35z"/></svg>',

        categories: [
            {
                title: '🔥 Новые BL',
                params: {
                    with_keywords: '289844',
                    sort_by: 'first_air_date.desc',
                    'first_air_date.lte': '{current_date}'
                }
            },

            {
                title: '🆕 BL 2026',
                params: {
                    with_keywords: '289844',
                    'first_air_date.gte': '2026-01-01',
                    'first_air_date.lte': '2026-12-31',
                    sort_by: 'popularity.desc'
                }
            },

            {
                title: '⭐ Популярные BL',
                params: {
                    with_keywords: '289844',
                    sort_by: 'popularity.desc'
                }
            },

            {
                title: '❤️ Все BL',
                params: {
                    with_keywords: '289844',
                    sort_by: 'vote_count.desc'
                }
            }
        ]
    }
};


// Additional media categories; existing four rows are retained.
BL_CONFIG.bl.categories.push(
 {title:'Сериалы BL',params:{with_keywords:'289844',sort_by:'popularity.desc',without_genres:'16'}},
 {title:'Фильмы BL',params:{with_keywords:'289844',sort_by:'popularity.desc',bl_media:'movie'}},
 {title:'Аниме BL',params:{with_keywords:'289844',sort_by:'popularity.desc',with_genres:'16'}},
 {title:'Анимационные фильмы BL',params:{with_keywords:'289844',sort_by:'popularity.desc',with_genres:'16',bl_media:'movie'}}
);

function currentDate() {
    var d = new Date();

    return [
        d.getFullYear(),
        ('0' + (d.getMonth() + 1)).slice(-2),
        ('0' + d.getDate()).slice(-2)
    ].join('-');
}


function makeUrl(params, page) {

    var query = [];

    query.push(
        'api_key=' +
        encodeURIComponent(
            Lampa.TMDB.key()
        )
    );

    query.push(
        'language=ru-RU'
    );

    query.push(
        'include_adult=false'
    );

    query.push(
        'page=' +
        (page || 1)
    );


    for (var key in params) {

        if (key === 'bl_media') continue;
        var value =
            params[key];

        if (
            value ===
            '{current_date}'
        ) {
            value =
                currentDate();
        }

        query.push(
            encodeURIComponent(key) +
            '=' +
            encodeURIComponent(value)
        );
    }


    return Lampa.TMDB.api(
        'discover/' + (params.bl_media === 'movie' ? 'movie' : 'tv') + '?' +
        query.join('&')
    );
}


// One English discovery page only if the Russian page has untranslated titles.
// Match by TMDB ID, never by position or transliteration.
function enrichPage(json,english,params){
 var byId={};
 ((english&&english.results)||[]).forEach(function(item){byId['$'+item.id]=item;});
 (json.results||[]).forEach(function(item){
  var movie=params.bl_media==='movie', field=movie?'title':'name';
  var original=item.original_name||item.original_title||'';
  var local=item[field]||'', en=byId['$'+item.id]||{};
  var englishName=en[field]||'';
  var translated=local&&(/[А-Яа-яЁё]/.test(local)||local!==original);
  // The API may return the original script when no translation exists.
  var display=translated?local:(englishName||local||original);
  item.source='tmdb';
  item.media_type=movie?'movie':'tv';
  item.bl_original_name=original;
  item.bl_display_name=display;
  item.bl_names=[local,englishName,original].filter(function(v,i,arr){return v&&arr.indexOf(v)===i;});
  item[field]=display;
  item.bl_year=String(item.first_air_date||item.release_date||'').slice(0,4);
 });
 return json;
}
// T3.2: metadata by exact TMDB ID; bounded requests and session cache.
var blDetailsCache={},blDetailsPending={},blQueue=[],blActive=0;
function mergeNames(item,detail){
 var movie=item.media_type==='movie',field=movie?'title':'name';
 var names=(item.bl_names||[]).slice(),ru='',en='',ruAlt='',ruOverview='';
 function add(v){if(typeof v==='string'&&v.trim()&&names.indexOf(v.trim())<0)names.push(v.trim());}
 var translations=detail.translations&&detail.translations.translations||[];
 translations.forEach(function(t){
  var d=t.data||{},n=d[field]||d.title||d.name;
  add(n);
  if(t.iso_639_1==='ru'){
   if(n&&(!ru||t.iso_3166_1==='RU'))ru=n;
   if(d.overview&&(!ruOverview||t.iso_3166_1==='RU'))ruOverview=d.overview;
  }
  if(t.iso_639_1==='en'&&n&&(!en||t.iso_3166_1==='US'))en=n;
 });
 var alt=detail.alternative_titles||{};
 (alt.results||alt.titles||[]).forEach(function(t){
  add(t.title);
  if(t.iso_3166_1==='RU'&&t.title&&/[А-Яа-яЁё]/.test(t.title)&&!ruAlt)ruAlt=t.title;
 });
 var old=item[field]||item.bl_display_name||'';
 var original=item.original_name||item.original_title||item.bl_original_name||'';
 add(old);add(original);add(detail[field]);
 var display=ru||(/[А-Яа-яЁё]/.test(old)?old:'')||ruAlt||en||old||original;
 item[field]=display;item.bl_display_name=display;item.bl_names=names;
 if(ruOverview)item.overview=ruOverview;
 if(detail.origin_country)item.origin_country=detail.origin_country;
 if(detail.production_countries)item.production_countries=detail.production_countries;
 return item;
}
function pumpDetails(){
 while(blActive<3&&blQueue.length){
  (function(job){
   blActive++;
   var done=false,timer;
   function finish(data){
    if(done)return;done=true;clearTimeout(timer);
    if(data)blDetailsCache[job.key]=data;
    var callbacks=blDetailsPending[job.key]||[];
    delete blDetailsPending[job.key];blActive--;
    callbacks.forEach(function(cb){try{cb(data);}catch(e){}});
    pumpDetails();
   }
   timer=setTimeout(function(){finish(null);},4500);
   try{
    var r=new Lampa.Reguest();r.timeout(4000);
    r.silent(Lampa.TMDB.api(job.type+'/'+job.id+'?api_key='+encodeURIComponent(Lampa.TMDB.key())+'&language=ru-RU&append_to_response=translations,alternative_titles'),function(d){finish(d&&String(d.id)===String(job.id)?d:null);},function(){finish(null);});
   }catch(e){finish(null);}
  })(blQueue.shift());
 }
}
function lookupDetails(item,cb){
 var type=item.media_type==='movie'?'movie':'tv',id=item.id,key=type+':'+id;
 if(!/^\d+$/.test(String(id)))return cb(null);
 if(blDetailsCache[key])return cb(blDetailsCache[key]);
 if(blDetailsPending[key]){blDetailsPending[key].push(cb);return;}
 if(blQueue.length>=24)return cb(null);
 blDetailsPending[key]=[cb];blQueue.push({key:key,type:type,id:id});pumpDetails();
}
// T3.3: experimental metadata lookup; no guessed card URLs.
var sourceCache={},sourcePending={},sourceQueue=[],sourceActive=0;
function titleKey(v){return String(v||'').toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ').trim();}
function sourceMatch(title,aliases,year,item){
 var known=(item.bl_names||[]).concat([item.name,item.title,item.original_name,item.original_title]).map(titleKey).filter(Boolean);
 if(!/^[^0-9]*[А-Яа-яЁё]/.test(title)||!year||year!==item.bl_year)return false;
 return aliases.some(function(v){return known.indexOf(titleKey(v))>=0;});
}
// DoramaLand: match a title only with an exact alias and a release year.
function landCard(doc,item){
 if(!doc)return null;
 var known=(item.bl_names||[]).concat([item.name,item.original_name]).map(titleKey).filter(Boolean);
 var heads=doc.querySelectorAll('h1,h2');
 var result=null;
 Array.prototype.forEach.call(heads,function(h){
  var text=h.textContent.trim(),m=text.match(/^(?:Веб-дорама\s+)?(.+?)\s+сериал\s+с\s+(\d{4})\s*г\.?$/i)||text.match(/^(.+?)\s+(?:мини-дорама|дорама|сериал)\s*\((\d{4})\).*$/i);
  var name=m?m[1]:text.replace(/^Веб-дорама\s+/i,'');
  var root=h.parentElement;
  if(!root)return;
  var scope=root.textContent||'';
  if(scope.length>3500)return;
  var year=m?m[2]:'';
  if(!year){
   var date=scope.match(/Дата выхода\s*:?\s*\d{1,2}\s+[а-яё]+\s+(\d{4})/i);
   if(date)year=date[1];
  }
  if(year!==item.bl_year||!/[А-Яа-яЁё]/.test(name)||name.length>120)return;
  var nodes=root.querySelectorAll('p,div,span');
  Array.prototype.forEach.call(nodes,function(n){
   var value=n.textContent.trim();
   if(value.length>400||value.indexOf(' / ')<0||n.children.length>2)return;
   var aliases=value.split(/\s+\/\s+/);
   if(aliases.some(function(a){return known.indexOf(titleKey(a))>=0;})){
    if(!result)result={title:name,aliases:aliases,provider:'DoramaLand'};
    else if(titleKey(result.title)!==titleKey(name))result.conflict=true;
   }
  });
 });
 return result&&!result.conflict?result:null;
}
function landLookup(item,cb){
 var q=item.bl_display_name||item.name||'';
 sourceFetch('https://dorama.land/search?q='+encodeURIComponent(q),function(doc,base){
  if(!doc)return cb(null);
  var urls=[];
  Array.prototype.forEach.call(doc.querySelectorAll('a[href]'),function(a){
   try{
    var u=new URL(a.getAttribute('href'),base);
    if(u.hostname!=='dorama.land'||u.protocol!=='https:'||!/^\/[^/]+\/?$/.test(u.pathname)||/-\d+-seriya\/?$/.test(u.pathname))return;
    var label=titleKey(a.textContent+' '+(a.getAttribute('title')||''));
    if(label.indexOf(titleKey(q))<0){
     var im=a.querySelector('img');
     if(!im||titleKey(im.getAttribute('alt')).indexOf(titleKey(q))<0)return;
    }
    u.hash='';u.search='';
    if(urls.indexOf(u.href)<0)urls.push(u.href);
   }catch(e){}
  });
  if(!urls.length||urls.length>5)return cb(null);
  var left=urls.length,matches=[];
  urls.forEach(function(url){sourceFetch(url,function(d){
   var r=null;try{r=landCard(d,item);}catch(e){}
   if(r)matches.push(r);
   if(--left===0)cb(matches.length===1?matches[0]:null);
  });});
 });
}

function sourceFetch(url,cb){
 var x=new XMLHttpRequest(),done=false;
 function finish(doc,base){if(done)return;done=true;cb(doc,base);}
 try{
  x.open('GET',url,true);x.timeout=3500;
  x.onload=function(){
   try{
    var u=new URL(x.responseURL||url);
    if(x.status<200||x.status>=300||u.protocol!=='https:'||u.hostname!==new URL(url).hostname)return finish(null);
    finish(new DOMParser().parseFromString(x.responseText,'text/html'),u.href);
   }catch(e){finish(null);}
  };
  x.onerror=x.ontimeout=function(){finish(null);};x.send();
 }catch(e){finish(null);}
}
function sourceCard(doc,item){
 if(!doc)return null;
 var head=doc.querySelector('h1');
 if(!head)return null;
 var h=head.textContent.trim(),m=h.match(/^(.+?)\s*\((\d{4})\)\s*$/);
 if(!m)return null;
 var title=m[1].trim(),year=m[2],aliases=[];
 // Source presents alternate names as a middle-dot-separated text line.
 Array.prototype.forEach.call(doc.querySelectorAll('p,div,span'),function(node){
  if(node.children.length>2)return;
  var v=node.textContent.trim();
  if(v.length>400||v.indexOf('·')<0)return;
  var parts=v.split('·').map(function(a){return a.trim();}).filter(Boolean);
  if(parts.length<2||parts.length>20||parts.some(function(a){return a.length>100;}))return;
  if(sourceMatch(title,parts,year,item))aliases=aliases.concat(parts);
 });
 if(!aliases.length)return null;
 return {title:title,aliases:aliases};
}
function applySource(item,result){
 if(!result)return;
 var field=item.media_type==='movie'?'title':'name';
 if(/[А-Яа-яЁё]/.test(item[field]||''))return;
 item.bl_names=(item.bl_names||[]).concat(result.aliases,[result.title]).filter(function(v,i,a){return v&&a.indexOf(v)===i;});
 item[field]=result.title;item.bl_display_name=result.title;item.bl_title_source=result.provider||'MyBLWatch';
}
function pumpSource(){
 while(sourceActive<2&&sourceQueue.length){
  (function(job){
   sourceActive++;
   function finish(result){
    if(!result&&!job.landTried){job.landTried=true;return landLookup(job.item,finish);}
    if(result)sourceCache[job.key]=result;
    var c=sourcePending[job.key]||[];delete sourcePending[job.key];sourceActive--;
    c.forEach(function(cb){try{cb(result);}catch(e){}});
    pumpSource();
   }
   var query=job.item.bl_display_name||job.item.name||job.item.title||'';
   sourceFetch('https://myblwatch.com/catalog?q='+encodeURIComponent(query),function(doc,base){
    if(!doc)return finish(null);
    var urls=[];
    Array.prototype.forEach.call(doc.querySelectorAll('a[href]'),function(a){
     try{
      var u=new URL(a.getAttribute('href'),base);
      if(u.protocol==='https:'&&u.hostname==='myblwatch.com'&&/^\/series\/[^/]+\/?$/.test(u.pathname)&&urls.indexOf(u.href)<0)urls.push(u.href);
     }catch(e){}
    });
    // Require one unambiguous match among a small result set.
    if(!urls.length||urls.length>5)return finish(null);
    var matches=[],left=urls.length;
    urls.forEach(function(url){sourceFetch(url,function(d){
     var match=null;try{match=sourceCard(d,job.item);}catch(e){}
     if(match)matches.push(match);
     if(--left===0)finish(matches.length===1?matches[0]:null);
    });});
   });
  })(sourceQueue.shift());
 }
}
function lookupSource(item,cb){
 if(item.media_type!=='tv'||!item.bl_year||/[А-Яа-яЁё]/.test(item.bl_display_name||''))return cb(null);
 var key='tv:'+item.id;
 if(sourceCache[key])return cb(sourceCache[key]);
 if(sourcePending[key]){sourcePending[key].push(cb);return;}
 if(sourceQueue.length>=8)return cb(null);
 sourcePending[key]=[cb];sourceQueue.push({key:key,item:item});pumpSource();
}
function enrichSourcePage(json,success){
 var items=(json.results||[]).filter(function(item){return item.media_type==='tv'&&!/[А-Яа-яЁё]/.test(item.bl_display_name||'');}).slice(0,3);
 if(!items.length)return success(json);
 var left=items.length,done=false,timer=setTimeout(finish,4500);
 function finish(){if(done)return;done=true;clearTimeout(timer);success(json);}
 items.forEach(function(item){lookupSource(item,function(r){
  if(!done)applySource(item,r);
  if(--left===0)finish();
 });});
}

function enrichMissing(json,success){
 var originalSuccess=success;
 success=function(data){enrichSourcePage(data,originalSuccess);};
 var items=(json.results||[]).filter(function(item){return !/[А-Яа-яЁё]/.test(item.bl_display_name||'');});
 // Bound each row to four metadata requests; do not hold catalog indefinitely.
 items=items.slice(0,4);
 if(!items.length)return success(json);
 var left=items.length,done=false,timer=setTimeout(finish,5000);
 function finish(){if(done)return;done=true;clearTimeout(timer);success(json);}
 items.forEach(function(item){
  lookupDetails(item,function(d){
   if(!done&&d)mergeNames(item,d);
   if(--left===0)finish();
  });
 });
}
function openBLCard(item){
 lookupDetails(item,function(d){
  if(d)mergeNames(item,d);
  var opened=false,timer=setTimeout(open,4500);
  function open(){if(opened)return;opened=true;clearTimeout(timer);Lampa.Router.call('full',item);}
  lookupSource(item,function(r){if(!opened)applySource(item,r);open();});
 });
}

function loadPage(params,page,success,error){
 var network=new Lampa.Reguest();
 network.silent(makeUrl(params,page),function(json){
  if(!json||!Array.isArray(json.results)){if(error)error();return;}
  var field=params.bl_media==='movie'?'title':'name';
  var needs=json.results.some(function(item){
   var name=item[field]||'', original=item.original_name||item.original_title||'';
   return !name||(!/[А-Яа-яЁё]/.test(name)&&name===original);
  });
  if(!needs)return enrichMissing(enrichPage(json,null,params),success);
  var second=new Lampa.Reguest(),done=false;
  function finish(english){
   if(done)return;
   done=true;
   enrichMissing(enrichPage(json,english,params),success);
  }
  try{
   second.timeout(6000);
   second.silent(makeUrl(params,page).replace('language=ru-RU','language=en-US'),finish,function(){finish(null);});
  }catch(e){finish(null);}
 },function(){if(error)error();});
}

/* =========================
   ПОЛНЫЙ КАТАЛОГ
   ========================= */

function BLFull(object) {

    var comp =
        new Lampa.InteractionCategory(
            object
        );

    var page = 1;


    comp.create =
        function () {

            var _this = this;

            this.activity
                .loader(true);

            loadPage(
                object.bl_params,
                1,

                function (json) {

                    _this.activity
                        .loader(false);

                    _this.build(
                        json
                    );
                },

                function () {

                    _this.activity
                        .loader(false);

                    _this.empty();
                }
            );

            return this.render();
        };


    comp.nextPageReuest =
        function (
            next,
            resolve,
            reject
        ) {

            page =
                next.page || page + 1;

            loadPage(
                object.bl_params,
                page,
                resolve,
                reject
            );
        };


    return comp;
}


/* =========================
   ГЛАВНЫЙ ЭКРАН BL
   ========================= */

function BLMain(object) {

    var comp =
        Lampa.Maker.make(
            'Main',
            object
        );


    comp.use({

        onCreate: function () {

            var _this = this;

            this.activity
                .loader(true);

            var rows = [];

            var completed = 0;


            BL_CONFIG.bl.categories
                .forEach(
                    function (
                        category,
                        index
                    ) {

                        loadPage(
                            category.params,
                            1,

                            function (json) {

                                var results =
                                    json.results ||
                                    [];


                                rows[index] = {

                                    title:
                                        category.title,

                                    results:
                                        results,

                                    bl_title:
                                        category.title,

                                    bl_params:
                                        category.params,

                                    page:
                                        json.page || 1,

                                    total_pages:
                                        json.total_pages || 1,

                                    total_results:
                                        json.total_results || 0,

                                    params: {
                                        items: {
                                            view: 7
                                        }
                                    }
                                };


                                completed++;

                                if (
                                    completed ===
                                    BL_CONFIG
                                        .bl
                                        .categories
                                        .length
                                ) {

                                    _this.activity
                                        .loader(false);

                                    _this.build(
                                        rows.filter(
                                            Boolean
                                        )
                                    );
                                }
                            },

                            function () {

                                completed++;

                                if (
                                    completed ===
                                    BL_CONFIG
                                        .bl
                                        .categories
                                        .length
                                ) {

                                    _this.activity
                                        .loader(false);

                                    _this.build(
                                        rows.filter(
                                            Boolean
                                        )
                                    );
                                }
                            }
                        );
                    }
                );
        },


        onInstance:
            function (
                line,
                data
            ) {

                line.use({

                    onMore:
                        function () {

                            Lampa.Activity
                                .push({

                                    title:
                                        data.bl_title,

                                    component:
                                        'bl_test_full_t35',

                                    bl_params:
                                        data.bl_params,

                                    page: 1
                                });
                        },


                    onInstance:
                        function (
                            card,
                            cardData
                        ) {

                            card.use({

                                onEnter:
                                    function () {

                                        openBLCard(cardData);
                                    },

                                onFocus:
                                    function () {

                                        if (
                                            Lampa.Background &&
                                            Lampa.Utils
                                                .cardImgBackground
                                        ) {

                                            Lampa.Background
                                                .change(
                                                    Lampa.Utils
                                                        .cardImgBackground(
                                                            cardData
                                                        )
                                                );
                                        }
                                    }
                            });
                        }
                });
            }
    });


    return comp;
}


/* =========================
   КНОПКА BL
   ========================= */

function addMenuButton() {

    var menu =
        $('.menu .menu__list')
            .eq(0);

    if (!menu.length) {

        setTimeout(
            addMenuButton,
            500
        );

        return;
    }


    if (
        menu.find(
            '.menu__item[data-sid="bl-test-t35"]'
        ).length
    ) return;


    var btn = $(

        '<li ' +
        'class="menu__item selector" ' +
        'data-action="bl_test_action_t35" ' +
        'data-sid="bl-test-t35">' +

        '<div class="menu__ico">' +
        BL_CONFIG.bl.icon +
        '</div>' +

        '<div class="menu__text">' +
        'BL TEST T3.5' +
        '</div>' +

        '</li>'
    );


    btn.on(
        'hover:enter',

        function () {

            Lampa.Activity
                .push({

                    title: 'BL TEST T3.5',

                    component:
                        'bl_test_main_t35',

                    page: 1
                });
        }
    );


    menu.append(btn);
}


/* =========================
   ЗАПУСК
   ========================= */

function startPlugin() {
    try { Lampa.Noty.show('BL TEST T3.5'); } catch(e) {}


    Lampa.Component.add(
        'bl_test_main_t35',
        BLMain
    );

    Lampa.Component.add(
        'bl_test_full_t35',
        BLFull
    );


    addMenuButton();


    setInterval(
        function () {

            if (
                window.appready
            ) {

                addMenuButton();
            }
        },

        4000
    );
}


if (window.appready) {

    startPlugin();

} else {

    Lampa.Listener.follow(
        'app',

        function (e) {

            if (
                e.type ===
                'ready'
            ) {

                startPlugin();
            }
        }
    );
}

})();
