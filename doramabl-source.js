(function () {
'use strict';

if (window.doramabl_source_v7) return;
window.doramabl_source_v7 = true;

var MYBL = 'https://myblwatch.com';
var DORAMALAND = 'https://dorama.land';

var KNOWN = {
    'влюбленный глупец': {
        mybl: 'fool-in-love',
        doramaland: 'vlyublyonnyy-glupec'
    },
    'влюблённый глупец': {
        mybl: 'fool-in-love',
        doramaland: 'vlyublyonnyy-glupec'
    }
};

var state = {
    movie: null,
    sources: [],
    sourceIndex: 0,
    episodeIndex: 0,
    source: null
};


/* =========================
   HELPERS
   ========================= */

function text(v) {
    return String(v == null ? '' : v).trim();
}

function norm(v) {
    return text(v)
        .toLowerCase()
        .replace(/ё/g, 'е')
        .replace(/\s+/g, ' ');
}

function notify(v) {
    try {
        Lampa.Noty.show(v);
    }
    catch (e) {}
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
    }
    catch (e) {
        return {};
    }
}

function movieTitle(movie) {
    return (
        movie.title ||
        movie.name ||
        movie.original_title ||
        movie.original_name ||
        ''
    );
}

function getPage(url, success, error) {
    var request = new Lampa.Reguest();

    request.timeout(15000);

    request.silent(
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

function decodeHtml(v) {
    var t = document.createElement('textarea');
    t.innerHTML = v || '';
    return t.value;
}

function absUrl(url, host) {
    url = decodeHtml(url || '');

    if (url.indexOf('//') === 0) {
        return 'https:' + url;
    }

    if (
        url.indexOf('/') === 0 &&
        host
    ) {
        return host + url;
    }

    return url;
}

function uniqueEpisodes(list) {
    var used = {};
    var result = [];

    list.forEach(function (item) {
        if (
            !item ||
            !item.episode ||
            used[item.episode]
        ) {
            return;
        }

        used[item.episode] = true;
        result.push(item);
    });

    result.sort(function (a, b) {
        return b.episode - a.episode;
    });

    return result;
}

function removeNode(id) {
    var el = document.getElementById(id);

    if (
        el &&
        el.parentNode
    ) {
        el.parentNode.removeChild(el);
    }
}


/* =========================
   ONLY ONLINE MOD
   ========================= */

function inOnlineMod() {
    var all = document.querySelectorAll(
        'div,span'
    );

    for (
        var i = 0;
        i < all.length;
        i++
    ) {
        if (
            all[i].offsetParent &&
            norm(all[i].textContent) ===
            'онлайн мод'
        ) {
            return true;
        }
    }

    return false;
}


/* =========================
   SLUGS
   ========================= */

function myblSlug(movie) {
    var key = norm(
        movieTitle(movie)
    );

    if (
        KNOWN[key] &&
        KNOWN[key].mybl
    ) {
        return KNOWN[key].mybl;
    }

    var original =
        movie.original_title ||
        movie.original_name ||
        '';

    if (
        !/[a-z]/i.test(original)
    ) {
        return '';
    }

    return original
        .toLowerCase()
        .replace(/&/g, ' and ')
        .replace(/['’`]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function doramaLandSlug(movie) {
    var key = norm(
        movieTitle(movie)
    );

    return (
        KNOWN[key]
            ? KNOWN[key].doramaland
            : ''
    );
}


/* =========================
   MYBLWATCH
   ========================= */

function loadMyBL(movie, success, error) {
    var slug = myblSlug(movie);

    if (!slug) {
        error();
        return;
    }

    getPage(
        MYBL + '/series/' + slug,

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
                var number =
                    parseInt(m[1], 10);

                if (number) {
                    episodes.push({
                        episode: number,
                        title:
                            number +
                            ' серия',
                        url:
                            MYBL +
                            '/series/' +
                            slug +
                            '/' +
                            number
                    });
                }
            }

            episodes =
                uniqueEpisodes(
                    episodes
                );

            if (!episodes.length) {
                error();
                return;
            }

            success({
                provider: 'mybl',
                title: 'MyBLWatch',
                count: episodes.length,
                episodes: episodes
            });
        },

        error
    );
}


/* =========================
   DORAMALAND
   ========================= */

function loadDoramaLand(
    movie,
    success,
    error
) {
    var slug =
        doramaLandSlug(movie);

    if (!slug) {
        error();
        return;
    }

    getPage(
        DORAMALAND + '/' + slug,

        function (html) {
            var episodes = [];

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
                var number =
                    parseInt(m[1], 10);

                if (number) {
                    episodes.push({
                        episode: number,
                        title:
                            number +
                            ' серия',
                        url:
                            DORAMALAND +
                            '/' +
                            slug +
                            '-' +
                            number +
                            '-seriya'
                    });
                }
            }

            episodes =
                uniqueEpisodes(
                    episodes
                );

            if (!episodes.length) {
                error();
                return;
            }

            success({
                provider: 'doramaland',
                title: 'DoramaLand',
                count: episodes.length,
                episodes: episodes
            });
        },

        error
    );
}


/* =========================
   LOAD SOURCES
   ========================= */

function loadSources(movie, done) {
    var result = [];
    var wait = 2;

    function finish() {
        wait--;

        if (wait <= 0) {
            result.sort(function (a, b) {
                if (
                    a.provider === 'mybl'
                ) return -1;

                if (
                    b.provider === 'mybl'
                ) return 1;

                return 0;
            });

            done(result);
        }
    }

    loadMyBL(
        movie,
        function (source) {
            result.push(source);
            finish();
        },
        finish
    );

    loadDoramaLand(
        movie,
        function (source) {
            result.push(source);
            finish();
        },
        finish
    );
}


/* =========================
   CENTRAL PANEL
   ========================= */

function createPanel(title) {
    removeNode(
        'doramabl-central-v7'
    );

    var panel =
        document.createElement(
            'div'
        );

    panel.id =
        'doramabl-central-v7';

    panel.style.cssText =
        'position:fixed;' +
        'left:34%;' +
        'right:3%;' +
        'top:17%;' +
        'bottom:8%;' +
        'z-index:80000;' +
        'background:rgba(20,24,31,.97);' +
        'border-radius:.5em;' +
        'padding:1.2em 1.3em;' +
        'color:#fff;' +
        'overflow:hidden;' +
        'box-sizing:border-box;';


    var head =
        document.createElement(
            'div'
        );

    head.textContent = title;

    head.style.cssText =
        'font-size:1.4em;' +
        'font-weight:600;' +
        'margin-bottom:.9em;';

    panel.appendChild(head);

    var body =
        document.createElement(
            'div'
        );

    body.className =
        'doramabl-body-v7';

    body.style.cssText =
        'height:calc(100% - 3em);' +
        'overflow:auto;';

    panel.appendChild(body);

    document.body
        .appendChild(panel);

    return {
        panel: panel,
        body: body
    };
}

function rowStyle(active) {
    return (
        'padding:.85em 1em;' +
        'margin:.4em 0;' +
        'border-radius:.45em;' +
        'cursor:pointer;' +
        'background:' +
        (
            active
                ? 'rgba(255,255,255,.18)'
                : 'rgba(255,255,255,.07)'
        ) +
        ';border:' +
        (
            active
                ? '2px solid #fff'
                : '2px solid transparent'
        ) +
        ';box-sizing:border-box;'
    );
}


/* =========================
   SOURCES SCREEN
   ========================= */

function showSourcesCentral() {
    state.movie =
        getMovie();

    state.sourceIndex = 0;

    notify(
        'MyBLWatch: ищу источники...'
    );

    loadSources(
        state.movie,

        function (sources) {
            state.sources =
                sources;

            var ui =
                createPanel(
                    'MyBLWatch'
                );

            function draw() {
                ui.body.innerHTML =
                    '';

                if (
                    !sources.length
                ) {
                    ui.body.innerHTML =
                        '<div style="opacity:.75">Источники не найдены</div>';

                    return;
                }

                sources.forEach(
                    function (
                        source,
                        index
                    ) {
                        var row =
                            document.createElement(
                                'div'
                            );

                        row.style.cssText =
                            rowStyle(
                                index ===
                                state.sourceIndex
                            );

                        row.innerHTML =
                            '<div style="font-size:1.15em;font-weight:600">' +
                            source.title +
                            '</div>' +

                            '<div style="font-size:.82em;opacity:.7;margin-top:.2em">' +
                            source.count +
                            ' серий' +
                            '</div>';

                        row.onclick =
                            function () {
                                state.sourceIndex =
                                    index;

                                showEpisodesCentral(
                                    source
                                );
                            };

                        ui.body
                            .appendChild(
                                row
                            );
                    }
                );
            }

            function key(e) {
                var code =
                    e.keyCode ||
                    e.which;

                if (
                    code === 38
                ) {
                    e.preventDefault();

                    state.sourceIndex =
                        Math.max(
                            0,
                            state.sourceIndex -
                            1
                        );

                    draw();
                }

                else if (
                    code === 40
                ) {
                    e.preventDefault();

                    state.sourceIndex =
                        Math.min(
                            sources.length - 1,
                            state.sourceIndex +
                            1
                        );

                    draw();
                }

                else if (
                    code === 13
                ) {
                    e.preventDefault();

                    showEpisodesCentral(
                        sources[
                            state.sourceIndex
                        ]
                    );
                }

                else if (
                    code === 461 ||
                    code === 10009 ||
                    code === 27 ||
                    code === 8
                ) {
                    e.preventDefault();

                    document
                        .removeEventListener(
                            'keydown',
                            key,
                            true
                        );

                    removeNode(
                        'doramabl-central-v7'
                    );

                    try {
                        Lampa.Controller
                            .toggle(
                                'content'
                            );
                    }
                    catch (x) {}
                }
            }

            ui.panel._key =
                key;

            document
                .addEventListener(
                    'keydown',
                    key,
                    true
                );

            draw();
        }
    );
}


/* =========================
   EPISODES SCREEN
   ========================= */

function showEpisodesCentral(
    source
) {
    var old =
        document.getElementById(
            'doramabl-central-v7'
        );

    if (
        old &&
        old._key
    ) {
        document
            .removeEventListener(
                'keydown',
                old._key,
                true
            );
    }

    state.source =
        source;

    state.episodeIndex =
        0;

    var ui =
        createPanel(
            source.title +
            ' — серии'
        );

    function draw() {
        ui.body.innerHTML =
            '';

        source.episodes.forEach(
            function (
                episode,
                index
            ) {
                var row =
                    document.createElement(
                        'div'
                    );

                row.style.cssText =
                    rowStyle(
                        index ===
                        state.episodeIndex
                    );

                row.innerHTML =
                    '<div style="font-size:1.08em">' +
                    episode.episode +
                    ' серия' +
                    '</div>';

                row.onclick =
                    function () {
                        state.episodeIndex =
                            index;

                        playEpisode(
                            source,
                            episode
                        );
                    };

                ui.body
                    .appendChild(
                        row
                    );
            }
        );

        var active =
            ui.body.children[
                state.episodeIndex
            ];

        if (
            active &&
            active.scrollIntoView
        ) {
            active.scrollIntoView({
                block: 'nearest'
            });
        }
    }

    function key(e) {
        var code =
            e.keyCode ||
            e.which;

        if (
            code === 38
        ) {
            e.preventDefault();

            state.episodeIndex =
                Math.max(
                    0,
                    state.episodeIndex -
                    1
                );

            draw();
        }

        else if (
            code === 40
        ) {
            e.preventDefault();

            state.episodeIndex =
                Math.min(
                    source.episodes.length -
                    1,
                    state.episodeIndex +
                    1
                );

            draw();
        }

        else if (
            code === 13
        ) {
            e.preventDefault();

            playEpisode(
                source,
                source.episodes[
                    state.episodeIndex
                ]
            );
        }

        else if (
            code === 461 ||
            code === 10009 ||
            code === 27 ||
            code === 8
        ) {
            e.preventDefault();

            document
                .removeEventListener(
                    'keydown',
                    key,
                    true
                );

            showSourcesCentral();
        }
    }

    ui.panel._key =
        key;

    document
        .addEventListener(
            'keydown',
            key,
            true
        );

    draw();
}


/* =========================
   DIRECT VIDEO
   ========================= */

function extractIframe(
    html,
    host
) {
    var m =
        html.match(
            /<iframe[^>]+(?:src|data-src)=["']([^"']+)["']/i
        );

    if (
        m &&
        m[1]
    ) {
        return absUrl(
            m[1],
            host
        );
    }

    return '';
}

function extractMedia(html) {
    var m =
        html.match(
            /(https?:\\?\/\\?\/[^"'<> ]+\.(?:m3u8|mp4|mpd)[^"'<> ]*)/i
        );

    if (
        m &&
        m[1]
    ) {
        return m[1]
            .replace(/\\\//g, '/')
            .replace(/&amp;/g, '&');
    }

    return '';
}

function playNative(
    title,
    media,
    referer
) {
    try {
        Lampa.Player.play({
            url: media,
            title: title,
            headers: {
                Referer:
                    referer || ''
            }
        });
    }
    catch (e) {
        notify(
            'Не удалось запустить родной плеер Lampa'
        );
    }
}

function resolveIframePlayer(
    title,
    iframe
) {
    notify(
        'Получаю видеопоток...'
    );

    getPage(
        iframe,

        function (html) {
            var media =
                extractMedia(
                    html
                );

            if (media) {
                playNative(
                    title,
                    media,
                    iframe
                );

                return;
            }

            notify(
                'Прямой поток пока не найден'
            );
        },

        function () {
            notify(
                'Не удалось загрузить внешний плеер'
            );
        }
    );
}


/* =========================
   MYBL INFO / TRANSLATIONS
   ========================= */

function detectMyBLTranslations(
    html
) {
    var list = [];

    function add(
        re,
        title
    ) {
        if (
            re.test(html) &&
            list.indexOf(title) === -1
        ) {
            list.push(title);
        }
    }

    add(
        /Автосабы/i,
        'Автосабы'
    );

    add(
        /Moon\s*Wine/i,
        'Moon Wine'
    );

    add(
        /Pus['’]?ki\s*production/i,
        "Pus'ki production"
    );

    add(
        /Субтитры/i,
        'Субтитры'
    );

    add(
        /Libertas/i,
        'Libertas'
    );

    add(
        /UMISEN/i,
        'UMISEN'
    );

    return list;
}


/* =========================
   PLAY
   ========================= */

function playEpisode(
    source,
    episode
) {
    if (
        source.provider ===
        'mybl'
    ) {
        getPage(
            episode.url,

            function (html) {
                var translations =
                    detectMyBLTranslations(
                        html
                    );

                if (
                    translations.length
                ) {
                    notify(
                        'Есть: ' +
                        translations.join(' • ')
                    );
                }

                var iframe =
                    extractIframe(
                        html,
                        MYBL
                    );

                if (!iframe) {
                    notify(
                        'MyBLWatch: плеер не найден'
                    );

                    return;
                }

                resolveIframePlayer(
                    movieTitle(
                        state.movie
                    ) +
                    ' — ' +
                    episode.episode +
                    ' серия',

                    iframe
                );
            },

            function () {
                notify(
                    'MyBLWatch: ошибка загрузки серии'
                );
            }
        );

        return;
    }


    if (
        source.provider ===
        'doramaland'
    ) {
        getPage(
            episode.url,

            function (html) {
                var iframe =
                    extractIframe(
                        html,
                        DORAMALAND
                    );

                if (!iframe) {
                    notify(
                        'DoramaLand: плеер не найден'
                    );

                    return;
                }

                resolveIframePlayer(
                    movieTitle(
                        state.movie
                    ) +
                    ' — ' +
                    episode.episode +
                    ' серия',

                    iframe
                );
            },

            function () {
                notify(
                    'DoramaLand: ошибка загрузки серии'
                );
            }
        );
    }
}


/* =========================
   BALANCER INJECTION
   ========================= */

function looksLikeBalancer(
    root
) {
    if (
        !root ||
        !root.offsetParent ||
        !inOnlineMod()
    ) {
        return false;
    }

    var s =
        norm(
            root.textContent
        );

    var hits = 0;

    if (
        s.indexOf('kodik') !== -1
    ) hits++;

    if (
        s.indexOf('filmix') !== -1
    ) hits++;

    if (
        s.indexOf('hdrezka') !== -1
    ) hits++;

    if (
        s.indexOf(
            'cdnvideohub'
        ) !== -1
    ) hits++;

    return hits >= 2;
}

function injectBalancer() {
    if (
        !inOnlineMod()
    ) {
        return;
    }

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
        var root =
            roots[r];

        if (
            !looksLikeBalancer(root)
        ) {
            continue;
        }

        if (
            root.querySelector(
                '.doramabl-v7-balancer'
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

        var sample =
            null;

        for (
            var i = 0;
            i < all.length;
            i++
        ) {
            var value =
                norm(
                    all[i]
                        .textContent
                );

            if (
                value === 'kodik' ||
                value === 'filmix' ||
                value === 'hdrezka' ||
                value === 'cdnvideohub'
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

        if (
            !sample ||
            !sample.parentNode
        ) {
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
            ' doramabl-v7-balancer';

        row.textContent =
            'MyBLWatch';

        function open(e) {
            if (e) {
                try {
                    e.preventDefault();
                    e.stopPropagation();
                }
                catch (x) {}
            }

            try {
                Lampa.Select.close();
            }
            catch (x2) {}

            setTimeout(
                showSourcesCentral,
                80
            );
        }

        row.addEventListener(
            'click',
            open,
            true
        );

        if (
            window.jQuery
        ) {
            window.jQuery(row)
                .off('hover:enter')
                .on(
                    'hover:enter',
                    open
                );
        }

        sample.parentNode
            .appendChild(row);
    }
}


/* =========================
   START
   ========================= */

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
                    50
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
                e.type === 'ready'
            ) {
                start();
            }
        }
    );
}

})();
