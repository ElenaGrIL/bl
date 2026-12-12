(function () {
'use strict';

if (window.doramabl_source_v5) return;
window.doramabl_source_v5 = true;

var MYBL = 'https://myblwatch.com';

var DORAMATV_HOSTS = [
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

var state = {
    movie: null,
    sources: [],
    sourceIndex: 0,
    episodeIndex: 0
};


/* =========================
   ОБЩЕЕ
   ========================= */

function txt(v) {
    return String(
        v == null ? '' : v
    ).trim();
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
    }
    catch (e) {}
}


function getMovie() {
    try {
        var a =
            Lampa.Activity.active();

        return (
            a &&
            (
                a.card ||
                a.movie ||
                (
                    a.activity &&
                    a.activity.card
                )
            )
        ) || {};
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


function movieImage(movie) {
    var path =
        movie.backdrop_path ||
        movie.poster_path ||
        movie.img ||
        movie.image ||
        '';

    if (!path) {
        return '';
    }

    if (
        /^https?:/i.test(path)
    ) {
        return path;
    }

    if (
        path.indexOf('/') === 0
    ) {
        return (
            'https://image.tmdb.org/t/p/w780' +
            path
        );
    }

    return path;
}


function getPage(
    url,
    success,
    error
) {
    var request =
        new Lampa.Reguest();

    request.timeout(
        15000
    );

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
            if (error) {
                error();
            }
        },

        false,

        {
            dataType: 'text'
        }
    );
}


function decodeUrl(
    url,
    host
) {
    var el =
        document.createElement(
            'textarea'
        );

    el.innerHTML =
        url || '';

    url =
        el.value;

    if (
        url.indexOf('//') === 0
    ) {
        return (
            'https:' +
            url
        );
    }

    if (
        url.indexOf('/') === 0 &&
        host
    ) {
        return (
            host +
            url
        );
    }

    return url;
}


function uniqueEpisodes(
    list
) {
    var used = {};
    var out = [];

    for (
        var i = 0;
        i < list.length;
        i++
    ) {
        var n =
            list[i].episode;

        if (!used[n]) {
            used[n] = true;
            out.push(
                list[i]
            );
        }
    }

    out.sort(
        function (a, b) {
            return (
                b.episode -
                a.episode
            );
        }
    );

    return out;
}


/* =========================
   ПРОВЕРКА:
   МЫ ИМЕННО В ONLINE MOD
   ========================= */

function visibleTextExists(
    value
) {
    var nodes =
        document.querySelectorAll(
            'div,span'
        );

    for (
        var i = 0;
        i < nodes.length;
        i++
    ) {
        var node =
            nodes[i];

        if (
            !node.offsetParent
        ) {
            continue;
        }

        if (
            norm(
                node.textContent
            ) ===
            norm(value)
        ) {
            return true;
        }
    }

    return false;
}


function inOnlineMod() {
    return (
        visibleTextExists(
            'Онлайн Мод'
        ) &&
        !visibleTextExists(
            'BWA'
        )
    );
}


/* =========================
   SLUGS
   ========================= */

function slugMyBL(movie) {
    var key =
        norm(
            movieTitle(
                movie
            )
        );

    if (
        KNOWN[key]
    ) {
        return (
            KNOWN[key]
                .mybl
        );
    }

    var original =
        movie.original_title ||
        movie.original_name ||
        '';

    if (
        !/[a-z]/i.test(
            original
        )
    ) {
        return '';
    }

    return original
        .toLowerCase()
        .replace(
            /&/g,
            ' and '
        )
        .replace(
            /['’`]/g,
            ''
        )
        .replace(
            /[^a-z0-9]+/g,
            '-'
        )
        .replace(
            /^-+|-+$/g,
            ''
        );
}


function slugDoramaTV(
    movie
) {
    var key =
        norm(
            movieTitle(
                movie
            )
        );

    return (
        KNOWN[key]
            ? KNOWN[key]
                .doramatv
            : ''
    );
}


function slugDoramaLand(
    movie
) {
    var key =
        norm(
            movieTitle(
                movie
            )
        );

    return (
        KNOWN[key]
            ? KNOWN[key]
                .doramaland
            : ''
    );
}


/* =========================
   MYBLWATCH
   ========================= */

function loadMyBL(
    movie,
    success,
    error
) {
    var slug =
        slugMyBL(
            movie
        );

    if (!slug) {
        error();
        return;
    }

    getPage(
        MYBL +
        '/series/' +
        slug,

        function (html) {
            var episodes = [];

            var re =
                new RegExp(
                    'href=["\\\']' +
                    '[^"\\\']*\\/series\\/' +
                    slug +
                    '\\/(\\d+)' +
                    '[^"\\\']*["\\\']',
                    'gi'
                );

            var match;

            while (
                (
                    match =
                    re.exec(html)
                )
            ) {
                var number =
                    parseInt(
                        match[1],
                        10
                    );

                episodes.push({
                    episode:
                        number,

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

            episodes =
                uniqueEpisodes(
                    episodes
                );

            if (
                !episodes.length
            ) {
                error();
                return;
            }

            success({
                provider:
                    'mybl',

                title:
                    'MyBLWatch',

                count:
                    episodes.length,

                episodes:
                    episodes
            });
        },

        error
    );
}


/* =========================
   DORAMATV
   ========================= */

function loadDoramaTV(
    movie,
    success,
    error
) {
    var slug =
        slugDoramaTV(
            movie
        );

    if (!slug) {
        error();
        return;
    }

    var index = 0;


    function nextHost() {
        if (
            index >=
            DORAMATV_HOSTS.length
        ) {
            error();
            return;
        }

        var host =
            DORAMATV_HOSTS[
                index++
            ];

        getPage(
            host +
            '/' +
            slug,

            function (html) {
                var episodes = [];

                var re =
                    new RegExp(
                        'href=["\\\']' +
                        '\\/' +
                        slug +
                        '\\/series(\\d+)' +
                        '[^"\\\']*["\\\']',
                        'gi'
                    );

                var match;

                while (
                    (
                        match =
                        re.exec(html)
                    )
                ) {
                    var number =
                        parseInt(
                            match[1],
                            10
                        );

                    episodes.push({
                        episode:
                            number,

                        title:
                            number +
                            ' серия',

                        url:
                            host +
                            '/' +
                            slug +
                            '/series' +
                            number,

                        host:
                            host
                    });
                }

                episodes =
                    uniqueEpisodes(
                        episodes
                    );

                if (
                    !episodes.length
                ) {
                    nextHost();
                    return;
                }

                success({
                    provider:
                        'doramatv',

                    title:
                        'DoramaTV',

                    count:
                        episodes.length,

                    episodes:
                        episodes
                });
            },

            nextHost
        );
    }

    nextHost();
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
        slugDoramaLand(
            movie
        );

    if (!slug) {
        error();
        return;
    }

    getPage(
        DORAMALAND +
        '/' +
        slug,

        function (html) {
            var episodes = [];

            var re =
                new RegExp(
                    'href=["\\\']' +
                    '[^"\\\']*\\/' +
                    slug +
                    '-(\\d+)-seriya' +
                    '[^"\\\']*["\\\']',
                    'gi'
                );

            var match;

            while (
                (
                    match =
                    re.exec(html)
                )
            ) {
                var number =
                    parseInt(
                        match[1],
                        10
                    );

                episodes.push({
                    episode:
                        number,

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

            episodes =
                uniqueEpisodes(
                    episodes
                );

            if (
                !episodes.length
            ) {
                error();
                return;
            }

            success({
                provider:
                    'doramaland',

                title:
                    'DoramaLand',

                count:
                    episodes.length,

                episodes:
                    episodes
            });
        },

        error
    );
}


/* =========================
   СОБИРАЕМ ВСЕ ИСТОЧНИКИ
   ========================= */

function loadSources(
    movie,
    done
) {
    var result = [];
    var waiting = 3;

    function finish() {
        waiting--;

        if (
            waiting <= 0
        ) {
            result.sort(
                function (
                    a,
                    b
                ) {
                    var order = {
                        mybl: 1,
                        doramatv: 2,
                        doramaland: 3
                    };

                    return (
                        (
                            order[
                                a.provider
                            ] ||
                            9
                        ) -
                        (
                            order[
                                b.provider
                            ] ||
                            9
                        )
                    );
                }
            );

            done(
                result
            );
        }
    }


    loadMyBL(
        movie,

        function (data) {
            result.push(
                data
            );

            finish();
        },

        finish
    );


    loadDoramaTV(
        movie,

        function (data) {
            result.push(
                data
            );

            finish();
        },

        finish
    );


    loadDoramaLand(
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


/* =========================
   ИЩЕМ ПЛЕЕР
   ========================= */

function findPlayer(
    html,
    host
) {
    var match =
        html.match(
            /<iframe[^>]+(?:src|data-src)=["']([^"']+)["']/i
        );

    if (
        match &&
        match[1]
    ) {
        return decodeUrl(
            match[1],
            host
        );
    }


    match =
        html.match(
            /(?:data-video|data-player|data-url)=["']([^"']+)["']/i
        );

    if (
        match &&
        match[1]
    ) {
        return decodeUrl(
            match[1],
            host
        );
    }


    match =
        html.match(
            /["'](https?:\/\/[^"']*(?:kodikplayer\.com|malsed\.site|doramia\.[^\/"']+)[^"']*)["']/i
        );

    if (
        match &&
        match[1]
    ) {
        return decodeUrl(
            match[1],
            host
        );
    }

    return '';
}


/* =========================
   ПЛЕЕР
   ========================= */

function openPlayer(url) {
    closeOverlay(
        'doramabl-v5-episodes'
    );

    var wrap =
        document.createElement(
            'div'
        );

    wrap.id =
        'doramabl-v5-player';

    wrap.style.cssText =
        'position:fixed;' +
        'left:0;' +
        'top:0;' +
        'right:0;' +
        'bottom:0;' +
        'z-index:999999;' +
        'background:#000;';


    var iframe =
        document.createElement(
            'iframe'
        );

    iframe.src = url;

    iframe.setAttribute(
        'allow',
        'autoplay; fullscreen; picture-in-picture'
    );

    iframe.setAttribute(
        'allowfullscreen',
        'true'
    );

    iframe.style.cssText =
        'width:100%;' +
        'height:100%;' +
        'border:0;' +
        'background:#000;';


    var close =
        document.createElement(
            'div'
        );

    close.textContent =
        '✕';

    close.style.cssText =
        'position:absolute;' +
        'right:.8em;' +
        'top:.5em;' +
        'z-index:20;' +
        'font-size:2em;' +
        'padding:.2em .5em;' +
        'background:rgba(0,0,0,.65);' +
        'border-radius:.35em;' +
        'color:#fff;';


    function destroy() {
        if (
            wrap.parentNode
        ) {
            wrap.parentNode
                .removeChild(
                    wrap
                );
        }

        document
            .removeEventListener(
                'keydown',
                keyHandler,
                true
            );

        showEpisodes(
            state.sources[
                state.sourceIndex
            ]
        );
    }


    function keyHandler(e) {
        var code =
            e.keyCode ||
            e.which;

        if (
            code === 461 ||
            code === 10009 ||
            code === 27 ||
            code === 8 ||
            e.key ===
                'Escape'
        ) {
            e.preventDefault();
            e.stopPropagation();

            destroy();
        }
    }


    close.onclick =
        destroy;

    wrap.appendChild(
        iframe
    );

    wrap.appendChild(
        close
    );

    document.body
        .appendChild(
            wrap
        );

    document
        .addEventListener(
            'keydown',
            keyHandler,
            true
        );

    setTimeout(
        function () {
            try {
                iframe.focus();
            }
            catch (e) {}
        },

        200
    );
}


/* =========================
   ЗАПУСК СЕРИИ
   ========================= */

function playEpisode(
    source,
    episode
) {
    notify(
        source.title +
        ': загружаю ' +
        episode.episode +
        ' серию...'
    );

    getPage(
        episode.url,

        function (html) {
            var host =
                source.provider ===
                    'doramatv'
                    ? episode.host

                    : source.provider ===
                        'doramaland'
                        ? DORAMALAND

                        : MYBL;


            var player =
                findPlayer(
                    html,
                    host
                );


            if (!player) {
                notify(
                    source.title +
                    ': прямой плеер не найден'
                );

                return;
            }


            openPlayer(
                player
            );
        },

        function () {
            notify(
                source.title +
                ': ошибка загрузки'
            );
        }
    );
}


/* =========================
   OVERLAY HELPERS
   ========================= */

function closeOverlay(id) {
    var element =
        document.getElementById(
            id
        );

    if (
        element &&
        element.parentNode
    ) {
        element.parentNode
            .removeChild(
                element
            );
    }
}


function rowStyle(
    selected
) {
    return (
        'background:' +
        (
            selected
                ? 'rgba(255,255,255,.18)'
                : 'rgba(255,255,255,.07)'
        ) +
        ';border:' +
        (
            selected
                ? '2px solid rgba(255,255,255,.95)'
                : '2px solid transparent'
        ) +
        ';border-radius:.5em;' +
        'padding:.8em 1em;' +
        'margin:.45em 0;' +
        'font-size:1.05em;'
    );
}


/* =========================
   ЭКРАН ИСТОЧНИКОВ
   ========================= */

function showSources() {
    closeOverlay(
        'doramabl-v5-sources'
    );

    closeOverlay(
        'doramabl-v5-episodes'
    );


    var wrap =
        document.createElement(
            'div'
        );

    wrap.id =
        'doramabl-v5-sources';

    wrap.style.cssText =
        'position:fixed;' +
        'left:36%;' +
        'top:18%;' +
        'right:4%;' +
        'bottom:10%;' +
        'z-index:90000;' +
        'background:rgba(20,24,30,.96);' +
        'padding:1.2em 1.4em;' +
        'overflow:hidden;' +
        'border-radius:.4em;' +
        'color:#fff;';


    var title =
        document.createElement(
            'div'
        );

    title.textContent =
        'MyBLWatch';

    title.style.cssText =
        'font-size:1.45em;' +
        'margin-bottom:.9em;';

    wrap.appendChild(
        title
    );


    var list =
        document.createElement(
            'div'
        );

    wrap.appendChild(
        list
    );


    function draw() {
        list.innerHTML = '';

        if (
            !state.sources.length
        ) {
            var empty =
                document.createElement(
                    'div'
                );

            empty.textContent =
                'Источники не найдены';

            empty.style.cssText =
                'font-size:1.1em;' +
                'opacity:.8;';

            list.appendChild(
                empty
            );

            return;
        }


        for (
            var i = 0;
            i <
            state.sources.length;
            i++
        ) {
            (function (index) {
                var source =
                    state.sources[
                        index
                    ];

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

                    '<div style="font-size:.82em;opacity:.78;margin-top:.15em">' +
                    'Эпизодов: ' +
                    source.count +
                    '</div>';


                row.onclick =
                    function () {
                        state.sourceIndex =
                            index;

                        showEpisodes(
                            source
                        );
                    };


                list.appendChild(
                    row
                );
            })(i);
        }
    }


    function keyHandler(e) {
        var code =
            e.keyCode ||
            e.which;


        if (
            code === 38
        ) {
            e.preventDefault();

            state.sourceIndex =
                (
                    state.sourceIndex -
                    1 +
                    state.sources.length
                ) %
                state.sources.length;

            draw();
        }


        else if (
            code === 40
        ) {
            e.preventDefault();

            state.sourceIndex =
                (
                    state.sourceIndex +
                    1
                ) %
                state.sources.length;

            draw();
        }


        else if (
            code === 13
        ) {
            e.preventDefault();

            showEpisodes(
                state.sources[
                    state.sourceIndex
                ]
            );
        }


        else if (
            code === 461 ||
            code === 10009 ||
            code === 27 ||
            code === 8 ||
            e.key === 'Escape'
        ) {
            e.preventDefault();
            e.stopPropagation();

            document
                .removeEventListener(
                    'keydown',
                    keyHandler,
                    true
                );

            closeOverlay(
                'doramabl-v5-sources'
            );

            try {
                Lampa.Controller
                    .toggle(
                        'content'
                    );
            }
            catch (e) {}
        }
    }


    draw();

    document.body
        .appendChild(
            wrap
        );

    document
        .addEventListener(
            'keydown',
            keyHandler,
            true
        );

    wrap._doramablKey =
        keyHandler;
}


/* =========================
   ЭКРАН СЕРИЙ С КАРТИНКАМИ
   ========================= */

function showEpisodes(
    source
) {
    var sourceOverlay =
        document.getElementById(
            'doramabl-v5-sources'
        );

    if (
        sourceOverlay &&
        sourceOverlay
            ._doramablKey
    ) {
        document
            .removeEventListener(
                'keydown',
                sourceOverlay
                    ._doramablKey,
                true
            );
    }


    closeOverlay(
        'doramabl-v5-sources'
    );

    closeOverlay(
        'doramabl-v5-episodes'
    );


    state.episodeIndex = 0;


    var wrap =
        document.createElement(
            'div'
        );

    wrap.id =
        'doramabl-v5-episodes';

    wrap.style.cssText =
        'position:fixed;' +
        'left:31%;' +
        'top:12%;' +
        'right:2.5%;' +
        'bottom:5%;' +
        'z-index:90000;' +
        'background:rgba(20,24,30,.97);' +
        'padding:1em 1.1em;' +
        'overflow:hidden;' +
        'border-radius:.4em;' +
        'color:#fff;';


    var header =
        document.createElement(
            'div'
        );

    header.innerHTML =
        '<div style="font-size:1.35em;font-weight:600">' +
        source.title +
        '</div>' +

        '<div style="font-size:.82em;opacity:.72">' +
        source.count +
        ' эпизодов' +
        '</div>';

    header.style.cssText =
        'margin-bottom:.8em;';

    wrap.appendChild(
        header
    );


    var grid =
        document.createElement(
            'div'
        );

    grid.style.cssText =
        'display:grid;' +
        'grid-template-columns:repeat(4,1fr);' +
        'gap:.65em;' +
        'height:calc(100% - 3.6em);' +
        'overflow:hidden;';

    wrap.appendChild(
        grid
    );


    var image =
        movieImage(
            state.movie
        );


    function draw() {
        grid.innerHTML = '';

        var start =
            Math.floor(
                state.episodeIndex /
                12
            ) *
            12;

        var end =
            Math.min(
                start + 12,
                source.episodes.length
            );


        for (
            var i = start;
            i < end;
            i++
        ) {
            (function (index) {
                var episode =
                    source.episodes[
                        index
                    ];


                var card =
                    document.createElement(
                        'div'
                    );


                card.style.cssText =
                    'position:relative;' +
                    'background:' +
                    (
                        index ===
                        state.episodeIndex
                            ? 'rgba(255,255,255,.18)'
                            : 'rgba(255,255,255,.07)'
                    ) +
                    ';border:' +
                    (
                        index ===
                        state.episodeIndex
                            ? '2px solid #fff'
                            : '2px solid transparent'
                    ) +
                    ';border-radius:.45em;' +
                    'overflow:hidden;' +
                    'min-height:8.4em;';


                var picture =
                    image

                        ? '<div style="' +
                            'height:5.6em;' +
                            'background-image:url(\'' +
                            image.replace(
                                /'/g,
                                "\\'"
                            ) +
                            '\');' +
                            'background-size:cover;' +
                            'background-position:center' +
                            '"></div>'

                        : '<div style="' +
                            'height:5.6em;' +
                            'background:rgba(255,255,255,.08)' +
                            '"></div>';


                card.innerHTML =
                    picture +

                    '<div style="padding:.5em .65em">' +

                    '<div style="font-size:1em;font-weight:600">' +
                    'Эпизод ' +
                    episode.episode +
                    '</div>' +

                    '<div style="font-size:.76em;opacity:.7">' +
                    source.title +
                    '</div>' +

                    '</div>';


                card.onclick =
                    function () {
                        state.episodeIndex =
                            index;

                        playEpisode(
                            source,
                            episode
                        );
                    };


                grid.appendChild(
                    card
                );
            })(i);
        }
    }


    function keyHandler(e) {
        var code =
            e.keyCode ||
            e.which;

        var max =
            source.episodes.length -
            1;


        if (
            code === 37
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
            code === 39
        ) {
            e.preventDefault();

            state.episodeIndex =
                Math.min(
                    max,
                    state.episodeIndex +
                    1
                );

            draw();
        }


        else if (
            code === 38
        ) {
            e.preventDefault();

            state.episodeIndex =
                Math.max(
                    0,
                    state.episodeIndex -
                    4
                );

            draw();
        }


        else if (
            code === 40
        ) {
            e.preventDefault();

            state.episodeIndex =
                Math.min(
                    max,
                    state.episodeIndex +
                    4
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
            code === 8 ||
            e.key === 'Escape'
        ) {
            e.preventDefault();
            e.stopPropagation();

            document
                .removeEventListener(
                    'keydown',
                    keyHandler,
                    true
                );

            closeOverlay(
                'doramabl-v5-episodes'
            );

            showSources();
        }
    }


    draw();

    document.body
        .appendChild(
            wrap
        );

    document
        .addEventListener(
            'keydown',
            keyHandler,
            true
        );

    wrap._doramablKey =
        keyHandler;
}


/* =========================
   ПОДПИСЬ БАЛАНСЕРА
   ========================= */

function setCaption() {
    var nodes =
        document.querySelectorAll(
            'div,span'
        );


    for (
        var i = 0;
        i < nodes.length;
        i++
    ) {
        if (
            !nodes[i]
                .offsetParent
        ) {
            continue;
        }


        var parent =
            nodes[i]
                .parentNode;

        if (!parent) {
            continue;
        }


        var value =
            norm(
                nodes[i]
                    .textContent
            );

        var parentText =
            norm(
                parent
                    .textContent
            );


        if (
            (
                value === 'kodik' ||
                value === 'filmix' ||
                value === 'cdnvideohub' ||
                value === 'hdrezka' ||
                value === 'anilibria.top'
            ) &&
            parentText.indexOf(
                'балансер'
            ) !== -1
        ) {
            nodes[i]
                .textContent =
                'MyBLWatch';

            return;
        }
    }
}


/* =========================
   ЗАПУСК НАШЕГО БАЛАНСЕРА
   ========================= */

function openOurBalancer() {
    if (
        !inOnlineMod()
    ) {
        return;
    }


    state.movie =
        getMovie();

    state.sources = [];
    state.sourceIndex = 0;


    setCaption();


    notify(
        'MyBLWatch: ищу источники...'
    );


    loadSources(
        state.movie,

        function (sources) {
            state.sources =
                sources;

            showSources();
        }
    );
}


/* =========================
   ДОБАВЛЯЕМ MYBLWATCH
   ТОЛЬКО В ONLINE MOD
   ========================= */

function isBalancerPanel(
    root
) {
    if (
        !root ||
        !root.offsetParent ||
        !inOnlineMod()
    ) {
        return false;
    }


    var text =
        norm(
            root.textContent
        );

    var hits = 0;

    if (
        text.indexOf(
            'kodik'
        ) !== -1
    ) {
        hits++;
    }

    if (
        text.indexOf(
            'filmix'
        ) !== -1
    ) {
        hits++;
    }

    if (
        text.indexOf(
            'cdnvideohub'
        ) !== -1
    ) {
        hits++;
    }

    if (
        text.indexOf(
            'hdrezka'
        ) !== -1
    ) {
        hits++;
    }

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
            !isBalancerPanel(
                root
            )
        ) {
            continue;
        }


        if (
            root.querySelector(
                '.doramabl-balancer-v5'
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
                value === 'cdnvideohub' ||
                value === 'hdrezka'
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
            )
            .replace(
                /\bselected\b|\bactive\b|\bfocus\b/g,
                ''
            ) +
            ' doramabl-balancer-v5';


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
                60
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


/* =========================
   ЕСЛИ ВЫШЛИ ИЗ ONLINE MOD —
   УБИРАЕМ НАШ ПУНКТ ИЗ BWA/Z01
   ========================= */

function cleanupOutsideOnline() {
    if (
        inOnlineMod()
    ) {
        return;
    }


    var rows =
        document.querySelectorAll(
            '.doramabl-balancer-v5'
        );


    for (
        var i = 0;
        i < rows.length;
        i++
    ) {
        if (
            rows[i]
                .parentNode
        ) {
            rows[i]
                .parentNode
                .removeChild(
                    rows[i]
                );
        }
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
                    function () {
                        cleanupOutsideOnline();
                        injectBalancer();
                    },
                    40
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
                e.type ===
                'ready'
            ) {
                start();
            }
        }
    );
}

})();
