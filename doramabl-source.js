(function () {
'use strict';

if (window.doramabl_source_v4) return;
window.doramabl_source_v4 = true;

var MYBL = 'https://myblwatch.com';
var DORAMA_TV = [
    'https://m.doramatv.one',
    'https://tv1.doramatv.cc'
];
var DORAMALAND = 'https://dorama.land';

var KNOWN = {
    'влюбленный глупец': {
        mybl: 'fool-in-love',
        doramatv: 'vliublennyi_glupec',
        doramaland: 'vlyublyonnyy-glupec'
    },
    'влюблённый глупец': {
        mybl: 'fool-in-love',
        doramatv: 'vliublennyi_glupec',
        doramaland: 'vlyublyonnyy-glupec'
    }
};


/* =========================
   ОБЩЕЕ
   ========================= */

function txt(v) {
    return String(v == null ? '' : v).trim();
}

function norm(v) {
    return txt(v)
        .toLowerCase()
        .replace(/ё/g, 'е')
        .replace(/\s+/g, ' ');
}

function notify(v) {
    try {
        Lampa.Noty.show(v);
    } catch (e) {}
}

function getMovie() {
    try {
        var a = Lampa.Activity.active();

        return (
            a.card ||
            a.movie ||
            (a.activity && a.activity.card) ||
            {}
        );
    } catch (e) {
        return {};
    }
}

function titleOf(movie) {
    return (
        movie.title ||
        movie.name ||
        movie.original_title ||
        movie.original_name ||
        ''
    );
}

function getPage(url, ok, fail) {
    var request = new Lampa.Reguest();

    request.timeout(15000);

    request.silent(
        url,
        function (data) {
            ok(
                typeof data === 'string'
                    ? data
                    : String(data || '')
            );
        },
        function () {
            if (fail) fail();
        },
        false,
        {
            dataType: 'text'
        }
    );
}

function decodeUrl(url, host) {
    var el = document.createElement('textarea');

    el.innerHTML = url || '';
    url = el.value;

    if (url.indexOf('//') === 0) {
        return 'https:' + url;
    }

    if (url.indexOf('/') === 0 && host) {
        return host + url;
    }

    return url;
}

function uniqueEpisodes(list) {
    var out = [];
    var used = {};

    for (var i = 0; i < list.length; i++) {
        var n = list[i].episode;

        if (!used[n]) {
            used[n] = true;
            out.push(list[i]);
        }
    }

    out.sort(function (a, b) {
        return b.episode - a.episode;
    });

    return out;
}


/* =========================
   ПЛЕЕР
   ========================= */

function openPlayer(url, zoomed) {
    var old = document.getElementById(
        'doramabl-player-v4'
    );

    if (old && old.parentNode) {
        old.parentNode.removeChild(old);
    }

    var wrap = document.createElement('div');

    wrap.id = 'doramabl-player-v4';

    wrap.style.cssText =
        'position:fixed;' +
        'left:0;top:0;right:0;bottom:0;' +
        'z-index:999999;' +
        'background:#000;' +
        'overflow:hidden;';

    var frame = document.createElement('iframe');

    frame.src = url;

    frame.setAttribute(
        'allow',
        'autoplay; fullscreen; picture-in-picture'
    );

    frame.setAttribute(
        'allowfullscreen',
        'true'
    );

    if (zoomed) {
        /*
         * Немного увеличиваем внешний плеер.
         * На LG мелкое меню переводов
         * становится заметно крупнее.
         */
        frame.style.cssText =
            'width:84.75%;' +
            'height:84.75%;' +
            'border:0;' +
            'background:#000;' +
            'transform:scale(1.18);' +
            'transform-origin:0 0;';
    } else {
        frame.style.cssText =
            'width:100%;' +
            'height:100%;' +
            'border:0;' +
            'background:#000;';
    }

    var close = document.createElement('div');

    close.innerHTML = '✕';

    close.style.cssText =
        'position:absolute;' +
        'right:.7em;' +
        'top:.5em;' +
        'z-index:50;' +
        'font-size:2em;' +
        'padding:.25em .55em;' +
        'background:rgba(0,0,0,.75);' +
        'border-radius:.35em;' +
        'color:#fff;';

    function destroy() {
        document.removeEventListener(
            'keydown',
            keydown,
            true
        );

        if (wrap.parentNode) {
            wrap.parentNode.removeChild(wrap);
        }

        try {
            Lampa.Controller.toggle('content');
        } catch (e) {}
    }

    function keydown(e) {
        var c = e.keyCode || e.which;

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

    close.onclick = destroy;

    wrap.appendChild(frame);
    wrap.appendChild(close);

    document.body.appendChild(wrap);

    document.addEventListener(
        'keydown',
        keydown,
        true
    );

    setTimeout(function () {
        try {
            frame.focus();
        } catch (e) {}
    }, 300);
}


/* =========================
   MYBLWATCH
   ========================= */

function myblSlug(movie) {
    var key = norm(titleOf(movie));

    if (KNOWN[key]) {
        return KNOWN[key].mybl;
    }

    var original =
        movie.original_title ||
        movie.original_name ||
        '';

    if (!/[a-z]/i.test(original)) {
        return '';
    }

    return original
        .toLowerCase()
        .replace(/&/g, ' and ')
        .replace(/['’`]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function loadMyBL(movie, ok, fail) {
    var slug = myblSlug(movie);

    if (!slug) {
        fail();
        return;
    }

    var url =
        MYBL +
        '/series/' +
        slug;

    getPage(
        url,
        function (html) {
            var episodes = [];

            var re = new RegExp(
                'href=["\\\']' +
                '[^"\\\']*\\/series\\/' +
                slug +
                '\\/(\\d+)' +
                '[^"\\\']*["\\\']',
                'gi'
            );

            var m;

            while ((m = re.exec(html))) {
                var n = parseInt(m[1], 10);

                if (n) {
                    episodes.push({
                        episode: n,
                        title: n + ' серия',
                        url:
                            MYBL +
                            '/series/' +
                            slug +
                            '/' +
                            n
                    });
                }
            }

            episodes = uniqueEpisodes(episodes);

            if (!episodes.length) {
                fail();
                return;
            }

            ok({
                provider: 'mybl',
                title: 'MyBLWatch',
                count: episodes.length,
                episodes: episodes
            });
        },
        fail
    );
}

function findMyBLPlayer(html) {
    var m;

    m = html.match(
        /<iframe[^>]+src=["']([^"']+)["']/i
    );

    if (m && m[1]) {
        return decodeUrl(m[1], MYBL);
    }

    /*
     * Сейчас MyBLWatch часто отдаёт
     * внешний Kodik player.
     */
    m = html.match(
        /https?:\/\/[^"' ]*kodikplayer\.com[^"' <]*/i
    );

    if (m && m[0]) {
        return decodeUrl(m[0]);
    }

    m = html.match(
        /["'](https?:\/\/[^"']*(?:malsed\.site|doramia\.[^\/"']+)[^"']*)["']/i
    );

    if (m && m[1]) {
        return decodeUrl(m[1]);
    }

    return '';
}

function playMyBL(ep) {
    notify(
        'MyBLWatch: загружаю ' +
        ep.episode +
        ' серию...'
    );

    getPage(
        ep.url,
        function (html) {
            /*
             * Показываем, какие варианты
             * реально указаны на странице.
             */
            var available = [];

            if (/Libertas/i.test(html)) {
                available.push('Libertas');
            }

            if (/UMISEN/i.test(html)) {
                available.push('UMISEN');
            }

            if (/Moon Wine/i.test(html)) {
                available.push('Moon Wine');
            }

            if (/Pus['’]?ki/i.test(html)) {
                available.push("Pus'ki");
            }

            if (/Автосабы/i.test(html)) {
                available.push('Автосабы');
            }

            var player = findMyBLPlayer(html);

            if (!player) {
                notify(
                    'MyBLWatch: плеер не найден'
                );
                return;
            }

            if (available.length) {
                notify(
                    'Доступно: ' +
                    available.join(' • ')
                );
            }

            openPlayer(
                player,
                true
            );
        },
        function () {
            notify(
                'MyBLWatch: ошибка загрузки'
            );
        }
    );
}


/* =========================
   DORAMATV
   ========================= */

function doramaTVSlug(movie) {
    var key = norm(titleOf(movie));

    if (KNOWN[key]) {
        return KNOWN[key].doramatv;
    }

    return '';
}

function loadDoramaTV(movie, ok, fail) {
    var slug = doramaTVSlug(movie);

    if (!slug) {
        fail();
        return;
    }

    var index = 0;

    function nextHost() {
        if (index >= DORAMA_TV.length) {
            fail();
            return;
        }

        var host = DORAMA_TV[index++];
        var url = host + '/' + slug;

        getPage(
            url,
            function (html) {
                var episodes = [];

                var re = new RegExp(
                    'href=["\\\']' +
                    '\\/' +
                    slug +
                    '\\/series(\\d+)' +
                    '[^"\\\']*["\\\']',
                    'gi'
                );

                var m;

                while ((m = re.exec(html))) {
                    var n = parseInt(
                        m[1],
                        10
                    );

                    if (n) {
                        episodes.push({
                            episode: n,
                            title: n + ' серия',
                            url:
                                host +
                                '/' +
                                slug +
                                '/series' +
                                n,
                            host: host
                        });
                    }
                }

                episodes =
                    uniqueEpisodes(episodes);

                if (!episodes.length) {
                    nextHost();
                    return;
                }

                ok({
                    provider: 'doramatv',
                    title: 'DoramaTV',
                    count: episodes.length,
                    episodes: episodes
                });
            },
            nextHost
        );
    }

    nextHost();
}

function playDoramaTV(ep) {
    notify(
        'DoramaTV: ищу прямой плеер...'
    );

    getPage(
        ep.url,
        function (html) {
            var m;
            var player = '';

            /*
             * Не открываем всю страницу
             * DoramaTV — именно это давало
             * webOS ошибку -27.
             */

            m = html.match(
                /<iframe[^>]+(?:src|data-src)=["']([^"']+)["']/i
            );

            if (m && m[1]) {
                player = decodeUrl(
                    m[1],
                    ep.host
                );
            }

            if (!player) {
                m = html.match(
                    /(?:data-video|data-player|data-url)=["']([^"']+)["']/i
                );

                if (m && m[1]) {
                    player = decodeUrl(
                        m[1],
                        ep.host
                    );
                }
            }

            if (!player) {
                notify(
                    'DoramaTV: прямой плеер пока не найден'
                );
                return;
            }

            openPlayer(
                player,
                false
            );
        },
        function () {
            notify(
                'DoramaTV: страница серии не загрузилась'
            );
        }
    );
}


/* =========================
   DORAMALAND
   ========================= */

function doramaLandSlug(movie) {
    var key = norm(titleOf(movie));

    if (KNOWN[key]) {
        return KNOWN[key].doramaland;
    }

    return '';
}

function loadDoramaLand(movie, ok, fail) {
    var slug = doramaLandSlug(movie);

    if (!slug) {
        fail();
        return;
    }

    var url =
        DORAMALAND +
        '/' +
        slug;

    getPage(
        url,
        function (html) {
            var episodes = [];

            /*
             * Пример:
             * /vlyublyonnyy-glupec-19-seriya
             */

            var re = new RegExp(
                'href=["\\\']' +
                '[^"\\\']*\\/' +
                slug +
                '-(\\d+)-seriya' +
                '[^"\\\']*["\\\']',
                'gi'
            );

            var m;

            while ((m = re.exec(html))) {
                var n = parseInt(
                    m[1],
                    10
                );

                if (n) {
                    episodes.push({
                        episode: n,
                        title: n + ' серия',
                        url:
                            DORAMALAND +
                            '/' +
                            slug +
                            '-' +
                            n +
                            '-seriya'
                    });
                }
            }

            episodes =
                uniqueEpisodes(episodes);

            if (!episodes.length) {
                fail();
                return;
            }

            ok({
                provider: 'doramaland',
                title: 'DoramaLand',
                count: episodes.length,
                episodes: episodes
            });
        },
        fail
    );
}

function playDoramaLand(ep) {
    notify(
        'DoramaLand: загружаю серию...'
    );

    getPage(
        ep.url,
        function (html) {
            var m;
            var player = '';

            m = html.match(
                /<iframe[^>]+(?:src|data-src)=["']([^"']+)["']/i
            );

            if (m && m[1]) {
                player = decodeUrl(
                    m[1],
                    DORAMALAND
                );
            }

            if (!player) {
                m = html.match(
                    /(?:data-video|data-player|data-url)=["']([^"']+)["']/i
                );

                if (m && m[1]) {
                    player = decodeUrl(
                        m[1],
                        DORAMALAND
                    );
                }
            }

            if (!player) {
                notify(
                    'DoramaLand: прямой плеер пока не найден'
                );
                return;
            }

            openPlayer(
                player,
                false
            );
        },
        function () {
            notify(
                'DoramaLand: ошибка загрузки'
            );
        }
    );
}


/* =========================
   ЗАГРУЗКА ВСЕХ ИСТОЧНИКОВ
   ========================= */

function loadSources(movie, done) {
    var result = [];
    var waiting = 3;

    function finish() {
        waiting--;

        if (waiting <= 0) {
            done(result);
        }
    }

    loadMyBL(
        movie,
        function (data) {
            result.push(data);
            finish();
        },
        finish
    );

    loadDoramaTV(
        movie,
        function (data) {
            result.push(data);
            finish();
        },
        finish
    );

    loadDoramaLand(
        movie,
        function (data) {
            result.push(data);
            finish();
        },
        finish
    );
}


/* =========================
   СЕРИИ
   ========================= */

function openEpisodes(source) {
    Lampa.Select.show({
        title:
            source.title +
            ' — ' +
            source.count +
            ' эпизодов',

        items: source.episodes,

        onBack: function () {
            Lampa.Controller.toggle(
                'content'
            );
        },

        onSelect: function (item) {
            try {
                Lampa.Select.close();
            } catch (e) {}

            if (
                source.provider ===
                'mybl'
            ) {
                playMyBL(item);
            }

            if (
                source.provider ===
                'doramatv'
            ) {
                playDoramaTV(item);
            }

            if (
                source.provider ===
                'doramaland'
            ) {
                playDoramaLand(item);
            }
        }
    });
}


/* =========================
   ЦЕНТРАЛЬНЫЕ СТРОКИ ONLINE MOD
   ========================= */

function resultRows() {
    var all =
        document.querySelectorAll(
            '.selector'
        );

    var result = [];

    for (
        var i = 0;
        i < all.length;
        i++
    ) {
        var t =
            norm(
                all[i].textContent
            );

        if (
            t.indexOf('эпизод') !== -1 &&
            !all[i].closest('.selectbox')
        ) {
            result.push(all[i]);
        }
    }

    return result;
}

function setBalancerCaption() {
    var nodes =
        document.querySelectorAll(
            'div,span'
        );

    for (
        var i = 0;
        i < nodes.length;
        i++
    ) {
        var t =
            norm(
                nodes[i].textContent
            );

        if (
            (
                t === 'kodik' ||
                t === 'filmix' ||
                t === 'cdnvideohub' ||
                t === 'hdrezka'
            ) &&
            nodes[i].parentNode &&
            norm(
                nodes[i]
                    .parentNode
                    .textContent
            ).indexOf(
                'балансер'
            ) !== -1
        ) {
            nodes[i].textContent =
                'MyBLWatch';

            return;
        }
    }
}

function addStyle() {
    if (
        document.getElementById(
            'doramabl-style-v4'
        )
    ) {
        return;
    }

    var style =
        document.createElement(
            'style'
        );

    style.id =
        'doramabl-style-v4';

    style.innerHTML =
        '.doramabl-source-title{' +
        'font-size:1.05em;' +
        'font-weight:500;' +
        'margin-bottom:.25em;' +
        '}' +

        '.doramabl-source-info{' +
        'font-size:.78em;' +
        'opacity:.75;' +
        '}';

    document.head
        .appendChild(style);
}

function renderSourcesInCenter(
    sources
) {
    var rows =
        resultRows();

    if (!rows.length) {
        notify(
            'MyBLWatch: не нашла область результатов Online Mod'
        );

        return;
    }

    var template =
        rows[0].cloneNode(true);

    var parent =
        rows[0].parentNode;

    /*
     * Удаляем старые результаты Kodik.
     */
    for (
        var i = 0;
        i < rows.length;
        i++
    ) {
        if (
            rows[i].parentNode
        ) {
            rows[i]
                .parentNode
                .removeChild(
                    rows[i]
                );
        }
    }

    if (!sources.length) {
        notify(
            'MyBLWatch: источники не найдены'
        );

        return;
    }

    for (
        var j = 0;
        j < sources.length;
        j++
    ) {
        (function (
            source
        ) {
            var row =
                template.cloneNode(
                    true
                );

            row.className =
                String(
                    row.className ||
                    ''
                )
                .replace(
                    /\bselected\b|\bactive\b|\bfocus\b/g,
                    ''
                ) +
                ' doramabl-result-v4';

            row.innerHTML =
                '<div class="doramabl-source-title">' +
                source.title +
                '</div>' +

                '<div class="doramabl-source-info">' +
                'Источник: ' +
                source.title +
                ' / Эпизодов: ' +
                source.count +
                '</div>';

            function enter(e) {
                if (e) {
                    try {
                        e.preventDefault();
                        e.stopPropagation();
                    }
                    catch (x) {}
                }

                openEpisodes(
                    source
                );
            }

            row.addEventListener(
                'click',
                enter,
                true
            );

            if (
                window.jQuery
            ) {
                window.jQuery(row)
                    .off(
                        'hover:enter'
                    )
                    .on(
                        'hover:enter',
                        enter
                    );
            }

            parent.appendChild(
                row
            );
        })(
            sources[j]
        );
    }

    try {
        if (
            Lampa.Controller &&
            Lampa.Controller
                .collectionSet &&
            window.jQuery
        ) {
            Lampa.Controller
                .collectionSet(
                    window.jQuery(
                        parent
                    )
                );
        }
    }
    catch (e) {}
}


/* =========================
   НАШ БАЛАНСЕР
   ========================= */

function openOurBalancer() {
    var movie =
        getMovie();

    /*
     * Закрываем правое меню
     * выбора балансера.
     */
    try {
        Lampa.Select.close();
    }
    catch (e) {}

    setBalancerCaption();

    notify(
        'MyBLWatch: ищу источники...'
    );

    loadSources(
        movie,
        function (sources) {
            renderSourcesInCenter(
                sources
            );
        }
    );
}


/* =========================
   ДОБАВЛЯЕМ MYBLWATCH
   В СПИСОК БАЛАНСЕРОВ
   ========================= */

function isBalancerPanel(root) {
    if (!root) return false;

    var t =
        norm(
            root.textContent
        );

    var hits = 0;

    if (
        t.indexOf('kodik') !== -1
    ) hits++;

    if (
        t.indexOf('filmix') !== -1
    ) hits++;

    if (
        t.indexOf(
            'cdnvideohub'
        ) !== -1
    ) hits++;

    if (
        t.indexOf('hdrezka') !== -1
    ) hits++;

    return hits >= 2;
}

function injectBalancer() {
    var roots =
        document.querySelectorAll(
            '.selectbox,' +
            '.selectbox__content,' +
            '.scroll__body,' +
            '.settings-param__items'
        );

    for (
        var r = 0;
        r < roots.length;
        r++
    ) {
        var root = roots[r];

        if (
            !isBalancerPanel(root)
        ) {
            continue;
        }

        if (
            root.querySelector(
                '.doramabl-balancer-v4'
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
                t === 'cdnvideohub' ||
                t === 'hdrezka'
            ) {
                sample = all[i];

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
            )
            .replace(
                /\bselected\b|\bactive\b|\bfocus\b/g,
                ''
            ) +
            ' doramabl-balancer-v4';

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

            setTimeout(
                openOurBalancer,
                50
            );
        }

        row.addEventListener(
            'click',
            enter,
            true
        );

        if (
            window.jQuery
        ) {
            window.jQuery(row)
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


/* =========================
   START
   ========================= */

function start() {
    if (!document.body) {
        setTimeout(
            start,
            100
        );

        return;
    }

    addStyle();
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
            childList: true,
            subtree: true
        }
    );

    notify(
        'MyBLWatch: новый балансер подключён'
    );
}

if (window.appready) {
    start();
}
else {
    Lampa.Listener.follow(
        'app',
        function (e) {
            if (
                e.type === 'ready'
            ) {
                start();
            }
        }
    );
}

})();
