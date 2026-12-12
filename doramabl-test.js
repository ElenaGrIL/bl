/* Dorama BL TEST | T2.0 | 2026-12-12 */
(function () {
    'use strict';
    var version = 'T2.0';
    var component = 'doramabl_test';

    var sources = [
        {
            name: 'MyBLWatch',
            search: 'https://myblwatch.com/catalog?q=',
            host: /^myblwatch\.com$/i
        },
        {
            name: 'DoramaLand',
            search: 'https://dorama.land/search?q=',
            host: /^dorama\.land$/i
        },
        {
            name: 'LakornLand',
            search: 'https://m.lakornland.top/search?text=',
            host: /^(m\.lakornland\.top|lakorn\.land)$/i
        }
    ];

    var busy = false;

    function clean(s) {
        return String(s || '').replace(/\s+/g,' ').trim();
    }

    function norm(s) {
        return clean(s).toLowerCase().replace(/ё/g,'е');
    }

    function parse(s) {
        return new DOMParser().parseFromString(s,'text/html');
    }

    function url(href, base, source) {
        try {
            if (!href || /^#/.test(href)) return null;

            var u = new URL(href,base);

            if (u.protocol !== 'https:' ||
                !source.host.test(u.hostname)) return null;

            u.hash = '';
            return u;

        } catch(e) {
            return null;
        }
    }

    function path(u) {
        return u.pathname.replace(/\/$/,'');
    }

    function labels(a) {
        var img = a.querySelector('img');

        return [
            a.textContent,
            a.getAttribute('title'),
            a.getAttribute('aria-label'),
            img && img.getAttribute('alt')
        ];
    }

    function episodeNumber(p, parent) {
        if (p.indexOf(parent + '/') !== 0 &&
            p.indexOf(parent + '-') !== 0) return 0;

        var tail = p.slice(parent.length);

        var m = tail.match(
            /^(?:\/|-)(\d+)(?:-seriya)?$/i
        ) || tail.match(
            /^\/(?:episode|episodes|seriya)[\/-](\d+)$/i
        );

        return m ? Number(m[1]) : 0;
    }

    function searchCards(doc, query, base, source, index) {
        var links = doc.querySelectorAll('a[href]');
        var seen = {}, out = [];

        for (var i=0;i<links.length;i++) {
            var a=links[i], names=labels(a), name='';

            for(var j=0;j<names.length;j++) {
                if(norm(names[j]).indexOf(norm(query)) >= 0) {
                    name=clean(names[j]);
                    break;
                }
            }

            if(!name) continue;

            var u=url(a.getAttribute('href'),base,source);

            if(!u) continue;

            var p=path(u);

            if (/-\d+-seriya$/i.test(p) ||
                /\/(episode|episodes)\//i.test(p)) continue;

            if (!(index===0
                ? /^\/series\/[^/]+$/.test(p)
                : /^\/[^/]+$/.test(p) &&
                  !/^\/(search|catalog|schedule)$/i.test(p))) continue;

            if(seen['$'+p]) continue;

            seen['$'+p]=true;

            out.push({
                title:name.slice(0,100),
                subtitle:p,
                url:u.href,
                path:p
            });
        }

        return out;
    }

    function collect(doc,base,card,source,out) {
        var links=doc.querySelectorAll('a[href]');

        for(var i=0;i<links.length;i++) {
            var u=url(
                links[i].getAttribute('href'),
                base,
                source
            );

            if(!u) continue;

            var n=episodeNumber(path(u),card.path);

            if(n>0 && !out['n'+n]) {
                out['n'+n]={
                    title:'Серия '+n,
                    n:n,
                    url:u.href
                };
            }
        }
    }

    function get(address,source,cb) {
        var done=false;

        function finish(err,html,base) {
            if(done)return;
            done=true;
            cb(err,html,base);
        }

        try {
            var x=new XMLHttpRequest();

            x.open('GET',address,true);
            x.timeout=12000;

            x.onload=function(){
                if(x.status<200 || x.status>=300) {
                    return finish('HTTP '+x.status);
                }

                var base=x.responseURL || address;

                if(!url(base,address,source)) {
                    return finish('Неожиданный домен');
                }

                finish(null,x.responseText || '',base);
            };

            x.onerror=function(){
                finish('Сетевая ошибка');
            };

            x.ontimeout=function(){
                finish('Тайм-аут');
            };

            x.onabort=function(){
                finish('Отмена');
            };

            x.send();

        } catch(e){
            finish(e.message);
        }
    }

    function select(title,items,back,action) {
        Lampa.Select.show({
            title:title,
            items:items,
            onBack:back,
            onSelect:action
        });
    }

    function notify(s){
        Lampa.Noty.show(s);
    }

    function load(address,source,back,cb) {
        if(busy)return;

        busy=true;
        notify('Загрузка: '+source.name);

        get(address,source,function(err,html,base){
            busy=false;

            if(err){
                notify(err);
                back();
                return;
            }

            var doc;

            try {
                doc=parse(html);
            } catch(e){
                notify('Ошибка HTML');
                back();
                return;
            }

            cb(doc,base);
        });
    }

    function openEpisodes(card,source,searchDoc,searchBase,back) {
        load(card.url,source,back,function(doc,base){
            var out={};

            collect(doc,base,card,source,out);
            collect(searchDoc,searchBase,card,source,out);

            var episodes=Object.keys(out).map(function(k){
                return out[k];
            }).sort(function(a,b){
                return a.n-b.n;
            });

            if(!episodes.length) {
                notify('Серии пока не распознаны');
                back();
                return;
            }

            function show(){
                select(
                    source.name+' — '+episodes.length+' серий',
                    episodes,
                    back,
                    function(ep){
                        select(
                            ep.title,
                            [{
                                title:'Воспроизведение — следующий этап'
                            }],
                            show,
                            function(){
                                show();
                            }
                        );
                    }
                );
            }

            show();
        });
    }

    function openSource(query,index,back) {
        var source=sources[index];

        load(
            source.search+encodeURIComponent(query),
            source,
            back,
            function(doc,base){
                var cards=searchCards(
                    doc,query,base,source,index
                );

                if(!cards.length){
                    notify('Карточки не найдены');
                    back();
                    return;
                }

                function show(){
                    select(
                        source.name+' — результаты',
                        cards,
                        back,
                        function(card){
                            openEpisodes(
                                card,
                                source,
                                doc,
                                base,
                                show
                            );
                        }
                    );
                }

                show();
            }
        );
    }

    function start(query,back) {
        query=clean(query);

        if(!query)return;

        function show(){
            select(
                query,
                sources.map(function(s,i){
                    return {
                        title:s.name,
                        index:i
                    };
                }),
                back,
                function(item){
                    openSource(query,item.index,show);
                }
            );
        }

        show();
    }

    function custom(){
        if(busy)return;

        var previous=Lampa.Controller.enabled();

        var name=previous && previous.name ||
            'settings_component';

        function back(){
            Lampa.Controller.toggle(name);
        }

        Lampa.Input.edit({
            value:'',
            free:true
        },function(query){
            back();

            if(clean(query))start(query,back);
        });
    }

    function init(){
        if(window.doramabl_test_t20)return;

        Lampa.SettingsApi.addComponent({
            component:component,
            name:'Dorama BL TEST',
            icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></svg>'
        });

        Lampa.SettingsApi.addParam({
            component:component,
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

        window.doramabl_test_t20=true;
    }

    if(window.Lampa){
        if(window.appready)init();
        else Lampa.Listener.follow('app',function(e){
            if(e.type==='ready')init();
        });
    }
})();