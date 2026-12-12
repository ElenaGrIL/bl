/* BL TEST | T3.2 | 2026-12-12 */
(function () {
'use strict';

if (window.plugin_bl_test_t32) return;
window.plugin_bl_test_t32 = true;

var BL_CONFIG = {
    bl: {
        title: 'BL TEST',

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
function enrichMissing(json,success){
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
  Lampa.Router.call('full',item);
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
                                        'bl_test_full_t32',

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
            '.menu__item[data-sid="bl-test-t32"]'
        ).length
    ) return;


    var btn = $(

        '<li ' +
        'class="menu__item selector" ' +
        'data-action="bl_test_action_t32" ' +
        'data-sid="bl-test-t32">' +

        '<div class="menu__ico">' +
        BL_CONFIG.bl.icon +
        '</div>' +

        '<div class="menu__text">' +
        'BL TEST' +
        '</div>' +

        '</li>'
    );


    btn.on(
        'hover:enter',

        function () {

            Lampa.Activity
                .push({

                    title: 'BL TEST',

                    component:
                        'bl_test_main_t32',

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

    Lampa.Component.add(
        'bl_test_main_t32',
        BLMain
    );

    Lampa.Component.add(
        'bl_test_full_t32',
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
