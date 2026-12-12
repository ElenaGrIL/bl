(function () {
'use strict';

if (window.doramabl_source_v3) return;
window.doramabl_source_v3 = true;

var MYBL = 'https://myblwatch.com';

var DORAMA_HOSTS = [
    'https://m.doramatv.one',
    'https://tv1.doramatv.cc'
];

var network = new Lampa.Reguest();

var KNOWN_MYBL = {
    'влюбленный глупец': 'fool-in-love',
    'влюблённый глупец': 'fool-in-love'
};

var KNOWN_DORAMA = {
    'влюбленный глупец': 'vliublennyi_glupec',
    'влюблённый глупец': 'vliublennyi_glupec'
};


function notify(text) {
    try {
        Lampa.Noty.show(text);
    }
    catch (e) {}
}


function clean(v) {
    return String(
        v == null ? '' : v
    ).trim();
}


function norm(v) {
    return clean(v)
        .toLowerCase()
        .replace(/ё/g, 'е')
        .replace(/\s+/g, ' ');
}


function getMovie() {
    try {
        var a =
            Lampa.Activity.active();

        if (!a) return {};

        return (
            a.card ||
            a.movie ||
            (
                a.activity &&
                a.activity.card
            ) ||
            {}
        );
    }
    catch (e) {
        return {};
    }
}


/* ============================
   NETWORK
   ============================ */

function getPage(
    url,
    success,
    error
) {
    var req =
        new Lampa.Reguest();

    req.timeout(15000);

    req.silent(
        url,

        function (data) {
            success(
                typeof data === 'string'
                    ? data
                    : String(data || '')
            );
        },

        function () {
            if (error) error();
        },

        false,

        {
            dataType: 'text'
        }
    );
}


/* ============================
   COMMON
   ============================ */

function decodeUrl(url) {
    var area =
        document.createElement(
            'textarea'
        );

    area.innerHTML =
        url || '';

    url = area.value;

    if (
        url.indexOf('//') === 0
    ) {
        return 'https:' + url;
    }

    return url;
}


function openIframe(url) {
    var old =
        document.getElementById(
            'doramabl-player'
        );

    if (
        old &&
        old.parentNode
    ) {
        old.parentNode
            .removeChild(old);
    }

    var wrap =
        document.createElement(
            'div'
        );

    wrap.id =
        'doramabl-player';

    wrap.style.cssText =
        'position:fixed;' +
        'left:0;' +
        'top:0;' +
        'right:0;' +
        'bottom:0;' +
        'background:#000;' +
        'z-index:999999;';


    var frame =
        document.createElement(
            'iframe'
        );

    frame.src = url;

    frame.style.cssText =
        'width:100%;' +
        'height:100%;' +
        'border:0;' +
        'background:#000;';

    frame.setAttribute(
        'allow',
        'autoplay; fullscreen; picture-in-picture'
    );

    frame.setAttribute(
        'allowfullscreen',
        'true'
    );


    var close =
        document.createElement(
            'div'
        );

    close.innerHTML = '✕';

    close.style.cssText =
        'position:absolute;' +
        'right:1em;' +
        'top:.7em;' +
        'font-size:2em;' +
        'padding:.25em .55em;' +
        'border-radius:.35em;' +
        'background:rgba(0,0,0,.65);' +
        'color:#fff;' +
        'z-index:20;';


    function destroy() {
        document.removeEventListener(
            'keydown',
            keydown,
            true
        );

        if (
            wrap.parentNode
        ) {
            wrap.parentNode
                .removeChild(wrap);
        }

        try {
            Lampa.Controller
                .toggle('content');
        }
        catch (e) {}
    }


    function keydown(e) {
        var c =
            e.keyCode ||
            e.which;

        if (
            c === 461 ||
            c === 10009 ||
            c === 27 ||
            c === 8 ||
            e.key === 'Escape'
        ) {
            e.preventDefault();
            e.stopPropagation();
            destroy();
        }
    }


    close.onclick =
        destroy;

    wrap.appendChild(
        frame
    );

    wrap.appendChild(
        close
    );

    document.body
        .appendChild(wrap);

    document.addEventListener(
        'keydown',
        keydown,
        true
    );

    setTimeout(
        function () {
            try {
                frame.focus();
            }
            catch (e) {}
        },

        300
    );
}


/* ============================
   MYBLWATCH
   ============================ */

function myblSlugify(text) {
    text =
        clean(text)
            .toLowerCase();

    if (
        !/[a-z]/i.test(text)
    ) {
        return '';
    }

    return text
        .replace(/&/g, ' and ')
        .replace(/['’`]/g, '')
        .replace(
            /[^a-z0-9]+/g,
            '-'
        )
        .replace(
            /^-+|-+$/g,
            ''
        )
        .replace(
            /-+/g,
            '-'
        );
}


function myblCandidates(movie) {
    movie = movie || {};

    var arr = [];

    var names = [
        movie.title,
        movie.name,
        movie.original_title,
        movie.original_name
    ];

    for (
        var i = 0;
        i < names.length;
        i++
    ) {
        var n =
            norm(names[i]);

        if (
            KNOWN_MYBL[n]
        ) {
            arr.push(
                KNOWN_MYBL[n]
            );
        }

        var slug =
            myblSlugify(
                names[i]
            );

        if (slug) {
            arr.push(slug);
        }
    }

    var unique = [];

    for (
        var j = 0;
        j < arr.length;
        j++
    ) {
        if (
            unique.indexOf(
                arr[j]
            ) === -1
        ) {
            unique.push(
                arr[j]
            );
        }
    }

    return unique;
}


function parseMyblEpisodes(
    html,
    slug
) {
    var result = [];

    var re =
        /href=["']([^"']*\/series\/([^"'\/]+)\/(\d+)[^"']*)["']/gi;

    var m;

    while (
        (m = re.exec(html))
    ) {
        if (
            m[2] !== slug
        ) {
            continue;
        }

        var n =
            parseInt(
                m[3],
                10
            );

        if (!n) continue;

        var exists = false;

        for (
            var i = 0;
            i < result.length;
            i++
        ) {
            if (
                result[i]
                    .episode === n
            ) {
                exists = true;
                break;
            }
        }

        if (!exists) {
            result.push({
                title:
                    n +
                    ' серия',

                episode:
                    n,

                url:
                    MYBL +
                    '/series/' +
                    slug +
                    '/' +
                    n
            });
        }
    }

    result.sort(
        function (a, b) {
            return (
                b.episode -
                a.episode
            );
        }
    );

    return result;
}


function findMybl(
    movie,
    success,
    fail
) {
    var list =
        myblCandidates(
            movie
        );

    var index = 0;

    function next() {
        if (
            index >=
            list.length
        ) {
            fail();
            return;
        }

        var slug =
            list[index++];

        var url =
            MYBL +
            '/series/' +
            slug;

        getPage(
            url,

            function (html) {
                var eps =
                    parseMyblEpisodes(
                        html,
                        slug
                    );

                if (
                    eps.length
                ) {
                    success({
                        provider:
                            'MyBLWatch',

                        title:
                            'MyBLWatch',

                        count:
                            eps.length,

                        episodes:
                            eps
                    });

                    return;
                }

                next();
            },

            next
        );
    }

    next();
}


function findMyblPlayer(
    html
) {
    var m =
        html.match(
            /<iframe[^>]+src=["']([^"']+)["']/i
        );

    if (
        m &&
        m[1]
    ) {
        return decodeUrl(
            m[1]
        );
    }

    m =
        html.match(
            /["'](https?:\/\/[^"']*(?:malsed\.site|doramia\.[^\/"']+)[^"']*)["']/i
        );

    if (
        m &&
        m[1]
    ) {
        return decodeUrl(
            m[1]
        );
    }

    return '';
}


function playMyblEpisode(
    episode
) {
    notify(
        'MyBLWatch: загружаю ' +
        episode.episode +
        ' серию...'
    );

    getPage(
        episode.url,

        function (html) {
            var player =
                findMyblPlayer(
                    html
                );

            if (!player) {
                notify(
                    'MyBLWatch: плеер не найден'
                );

                return;
            }

            openIframe(
                player
            );
        },

        function () {
            notify(
                'MyBLWatch: ошибка загрузки'
            );
        }
    );
}


/* ============================
   DORAMATV
   ============================ */

function translitRu(text) {
    var map = {
        а: 'a',
        б: 'b',
        в: 'v',
        г: 'g',
        д: 'd',
        е: 'e',
        ё: 'e',
        ж: 'zh',
        з: 'z',
        и: 'i',
        й: 'i',
        к: 'k',
        л: 'l',
        м: 'm',
        н: 'n',
        о: 'o',
        п: 'p',
        р: 'r',
        с: 's',
        т: 't',
        у: 'u',
        ф: 'f',
        х: 'h',
        ц: 'c',
        ч: 'ch',
        ш: 'sh',
        щ: 'sch',
        ъ: '',
        ы: 'y',
        ь: '',
        э: 'e',
        ю: 'yu',
        я: 'ya'
    };

    text =
        norm(text);

    var out = '';

    for (
        var i = 0;
        i < text.length;
        i++
    ) {
        var c =
            text.charAt(i);

        if (
            map.hasOwnProperty(c)
        ) {
            out += map[c];
        }
        else if (
            /[a-z0-9]/.test(c)
        ) {
            out += c;
        }
        else {
            out += '_';
        }
    }

    return out
        .replace(
            /_+/g,
            '_'
        )
        .replace(
            /^_+|_+$/g,
            ''
        );
}


function doramaSlug(
    movie
) {
    movie = movie || {};

    var names = [
        movie.title,
        movie.name
    ];

    for (
        var i = 0;
        i < names.length;
        i++
    ) {
        var n =
            norm(names[i]);

        if (
            KNOWN_DORAMA[n]
        ) {
            return (
                KNOWN_DORAMA[n]
            );
        }
    }

    var title =
        movie.title ||
        movie.name ||
        '';

    return translitRu(
        title
    );
}


function parseDoramaEpisodes(
    html,
    slug,
    host
) {
    var result = [];

    /*
     * Пример:
     * /vliublennyi_glupec/series19
     */

    var re =
        new RegExp(
            'href=["\\\']' +
            '(?:' +
            host.replace(
                /[.*+?^${}()|[\]\\]/g,
                '\\$&'
            ) +
            ')?' +
            '\\/' +
            slug +
            '\\/series(\\\\d+)' +
            '[^"\\\']*' +
            '["\\\']',
            'gi'
        );

    /*
     * Более простой запасной
     * вариант для относительных ссылок.
     */

    var simple =
        new RegExp(
            'href=["\\\']' +
            '\\/' +
            slug +
            '\\/series(\\d+)' +
            '[^"\\\']*' +
            '["\\\']',
            'gi'
        );

    var m;

    while (
        (m = simple.exec(html))
    ) {
        var n =
            parseInt(
                m[1],
                10
            );

        if (!n) continue;

        var exists = false;

        for (
            var i = 0;
            i < result.length;
            i++
        ) {
            if (
                result[i]
                    .episode === n
            ) {
                exists = true;
                break;
            }
        }

        if (!exists) {
            result.push({
                title:
                    n +
                    ' серия',

                episode:
                    n,

                url:
                    host +
                    '/' +
                    slug +
                    '/series' +
                    n
            });
        }
    }

    result.sort(
        function (a, b) {
            return (
                b.episode -
                a.episode
            );
        }
    );

    return result;
}


function findDorama(
    movie,
    success,
    fail
) {
    var slug =
        doramaSlug(
            movie
        );

    if (!slug) {
        fail();
        return;
    }

    var hostIndex = 0;

    function tryHost() {
        if (
            hostIndex >=
            DORAMA_HOSTS.length
        ) {
            fail();
            return;
        }

        var host =
            DORAMA_HOSTS[
                hostIndex++
            ];

        var url =
            host +
            '/' +
            slug;

        getPage(
            url,

            function (html) {
                /*
                 * Проверяем,
                 * что это реально
                 * страница сериала.
                 */

                if (
                    html.indexOf(
                        'Смотреть серии онлайн'
                    ) === -1 &&
                    html.indexOf(
                        '/series'
                    ) === -1
                ) {
                    tryHost();
                    return;
                }

                var eps =
                    parseDoramaEpisodes(
                        html,
                        slug,
                        host
                    );

                if (
                    !eps.length
                ) {
                    tryHost();
                    return;
                }

                success({
                    provider:
                        'DoramaTV',

                    title:
                        'DoramaTV',

                    host:
                        host,

                    slug:
                        slug,

                    count:
                        eps.length,

                    episodes:
                        eps
                });
            },

            tryHost
        );
    }

    tryHost();
}


function playDoramaEpisode(
    episode
) {
    /*
     * Пока открываем страницу
     * самой серии DoramaTV.
     *
     * Это специально:
     * DoramaTV иногда показывает
     * подтверждение 18+ перед видео.
     */

    openIframe(
        episode.url
    );
}


/* ============================
   SOURCES
   ============================ */

function loadSources(
    movie,
    done
) {
    var result = [];

    var waiting = 2;

    function finish() {
        waiting--;

        if (
            waiting <= 0
        ) {
            done(result);
        }
    }


    findMybl(
        movie,

        function (data) {
            result.push(
                data
            );

            finish();
        },

        finish
    );


    findDorama(
        movie,

        function (data) {
            result.push(
                data
            );

            finish();
        },

        finish
    );
}


function showSourceEpisodes(
    source
) {
    var items =
        source.episodes || [];

    if (!items.length) {
        notify(
            source.title +
            ': серии не найдены'
        );

        return;
    }


    Lampa.Select.show({
        title:
            source.title,

        items:
            items,

        onBack:
            function () {
                Lampa.Controller
                    .toggle(
                        'content'
                    );
            },

        onSelect:
            function (item) {
                try {
                    Lampa.Select
                        .close();
                }
                catch (e) {}


                if (
                    source.provider ===
                    'MyBLWatch'
                ) {
                    playMyblEpisode(
                        item
                    );
                }
                else if (
                    source.provider ===
                    'DoramaTV'
                ) {
                    playDoramaEpisode(
                        item
                    );
                }
            }
    });
}


function showSources(
    sources
) {
    if (
        !sources ||
        !sources.length
    ) {
        notify(
            'MyBLWatch: источники не найдены'
        );

        return;
    }


    var items = [];

    for (
        var i = 0;
        i < sources.length;
        i++
    ) {
        items.push({
            title:
                sources[i].title +
                ' — ' +
                sources[i].count +
                ' эпизодов',

            source:
                sources[i]
        });
    }


    Lampa.Select.show({
        title:
            'MyBLWatch',

        items:
            items,

        onBack:
            function () {
                Lampa.Controller
                    .toggle(
                        'content'
                    );
            },

        onSelect:
            function (item) {
                try {
                    Lampa.Select
                        .close();
                }
                catch (e) {}

                showSourceEpisodes(
                    item.source
                );
            }
    });
}


function openAggregator() {
    var movie =
        getMovie();

    notify(
        'MyBLWatch: ищу источники...'
    );

    loadSources(
        movie,

        function (sources) {
            showSources(
                sources
            );
        }
    );
}


/* ============================
   ONLINE MOD BALANCER
   ============================ */

function isBalancerPanel(
    root
) {
    if (!root) return false;

    var s =
        norm(
            root.textContent
        );

    var hits = 0;

    if (
        s.indexOf(
            'kodik'
        ) !== -1
    ) hits++;

    if (
        s.indexOf(
            'filmix'
        ) !== -1
    ) hits++;

    if (
        s.indexOf(
            'hdrezka'
        ) !== -1
    ) hits++;

    if (
        s.indexOf(
            'cdnvideohub'
        ) !== -1
    ) hits++;

    return hits >= 2;
}


function injectBalancer() {
    var roots =
        document.querySelectorAll(
            '.selectbox,' +
            '.selectbox__content,' +
            '.scroll__body,' +
            '.items-line,' +
            '.settings-param__items'
        );

    for (
        var r = 0;
        r < roots.length;
        r++
    ) {
        var root =
            roots[r];

        if (
            !isBalancerPanel(root)
        ) {
            continue;
        }

        if (
            root.querySelector(
                '.doramabl-mybl'
            )
        ) {
            continue;
        }


        var all =
            root.querySelectorAll(
                '.selector,' +
                '.selectbox-item,' +
                '.settings-param__item,' +
                'div'
            );

        var sample = null;

        for (
            var i = 0;
            i < all.length;
            i++
        ) {
            var t =
                norm(
                    all[i]
                        .textContent
                );

            if (
                t === 'kodik' ||
                t === 'filmix' ||
                t === 'hdrezka' ||
                t === 'cdnvideohub'
            ) {
                sample =
                    all[i];

                if (
                    String(
                        sample.className ||
                        ''
                    ).indexOf(
                        'selector'
                    ) !== -1
                ) {
                    break;
                }
            }
        }


        if (!sample) {
            continue;
        }


        var row =
            sample.cloneNode(
                true
            );

        row.className =
            String(
                row.className ||
                ''
            ) +
            ' doramabl-mybl';

        row.className =
            row.className.replace(
                /\bselected\b|\bactive\b|\bfocus\b/g,
                ''
            );

        row.textContent =
            'MyBLWatch';


        function enter(e) {
            if (e) {
                try {
                    e.preventDefault();
                    e.stopPropagation();
                }
                catch (x) {}
            }

            openAggregator();
        }


        row.addEventListener(
            'click',
            enter,
            true
        );


        if (
            window.jQuery
        ) {
            window.jQuery(
                row
            )
                .off(
                    'hover:enter'
                )
                .on(
                    'hover:enter',
                    enter
                );
        }


        sample.parentNode
            .appendChild(
                row
            );
    }
}


/* ============================
   START
   ============================ */

function start() {
    if (
        !document.body
    ) {
        setTimeout(
            start,
            100
        );

        return;
    }


    injectBalancer();


    var observer =
        new MutationObserver(
            function () {
                setTimeout(
                    injectBalancer,
                    30
                );
            }
        );


    observer.observe(
        document.body,

        {
            childList:
                true,

            subtree:
                true
        }
    );


    notify(
        'MyBLWatch: балансер подключён'
    );
}


if (
    window.appready
) {
    start();
}
else {
    Lampa.Listener.follow(
        'app',

        function (e) {
            if (
                e.type ===
                'ready'
            ) {
                start();
            }
        }
    );
}

})();
