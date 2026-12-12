(function () {
'use strict';

if (window.doramabl_source_v6) return;
window.doramabl_source_v6 = true;

var MYBL = 'https://myblwatch.com';
var DORAMALAND = 'https://dorama.land';

var KODIK_TOKENS = [
    'b7cc4293ed475c4ad1fd599d114f4435',
    '41dd95f8dfc8217a1b8609c2b21c5e9a',
    'a045964f362c0b7a3b4502237d2b5780'
];

var KNOWN = {
    'влюбленный глупец': {
        mybl: 'fool-in-love',
        doramaland: 'vlyublyonnyy-glupec',
        original: 'Fool in Love'
    },
    'влюблённый глупец': {
        mybl: 'fool-in-love',
        doramaland: 'vlyublyonnyy-glupec',
        original: 'Fool in Love'
    }
};

var state = {
    movie: null,
    source: null,
    episode: null
};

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
    }
    catch (e) {}
}

function getMovie() {
    try {
        var a = Lampa.Activity.active();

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

function originalTitle(movie) {
    var key =
        norm(
            movieTitle(movie)
        );

    if (
        KNOWN[key] &&
        KNOWN[key].original
    ) {
        return (
            KNOWN[key].original
        );
    }

    return (
        movie.original_name ||
        movie.original_title ||
        movie.name ||
        movie.title ||
        ''
    );
}

function getPage(
    url,
    ok,
    fail
) {
    var request =
        new Lampa.Reguest();

    request.timeout(12000);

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

function getJson(
    url,
    ok,
    fail
) {
    getPage(
        url,

        function (raw) {
            try {
                ok(
                    JSON.parse(raw)
                );
            }
            catch (e) {
                if (fail) fail();
            }
        },

        fail
    );
}

function decodeHtml(v) {
    var t =
        document.createElement(
            'textarea'
        );

    t.innerHTML =
        v || '';

    return t.value;
}

function absUrl(
    url,
    host
) {
    url =
        decodeHtml(
            url || ''
        );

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

    list.forEach(
        function (item) {
            if (
                !item ||
                !item.episode ||
                used[item.episode]
            ) {
                return;
            }

            used[item.episode] =
                true;

            out.push(item);
        }
    );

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
   MYBLWATCH EPISODES
   ========================= */

function myblSlug(movie) {
    var key =
        norm(
            movieTitle(movie)
        );

    if (
        KNOWN[key]
    ) {
        return (
            KNOWN[key].mybl
        );
    }

    var title =
        originalTitle(movie);

    if (
        !/[a-z]/i.test(title)
    ) {
        return '';
    }

    return title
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

function doramaLandSlug(
    movie
) {
    var key =
        norm(
            movieTitle(movie)
        );

    return (
        KNOWN[key]
            ? KNOWN[key]
                .doramaland
            : ''
    );
}

function loadMyBLEpisodes(
    movie,
    ok,
    fail
) {
    var slug =
        myblSlug(movie);

    if (!slug) {
        fail();
        return;
    }

    getPage(
        MYBL +
        '/series/' +
        slug,

        function (html) {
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
            var eps = [];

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

                if (number) {
                    eps.push({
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
            }

            eps =
                uniqueEpisodes(
                    eps
                );

            if (!eps.length) {
                fail();
                return;
            }

            ok({
                provider:
                    'mybl',

                title:
                    'MyBLWatch',

                episodes:
                    eps,

                count:
                    eps.length
            });
        },

        fail
    );
}


/* =========================
   DORAMALAND EPISODES
   ========================= */

function loadDoramaLandEpisodes(
    movie,
    ok,
    fail
) {
    var slug =
        doramaLandSlug(movie);

    if (!slug) {
        fail();
        return;
    }

    getPage(
        DORAMALAND +
        '/' +
        slug,

        function (html) {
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
            var eps = [];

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

                if (number) {
                    eps.push({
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
            }

            eps =
                uniqueEpisodes(
                    eps
                );

            if (!eps.length) {
                fail();
                return;
            }

            ok({
                provider:
                    'doramaland',

                title:
                    'DoramaLand',

                episodes:
                    eps,

                count:
                    eps.length
            });
        },

        fail
    );
}


/* =========================
   SOURCES
   ========================= */

function showSources() {
    var movie =
        state.movie =
        getMovie();

    notify(
        'Ищу источники...'
    );

    var sources = [];
    var waiting = 2;

    function finish() {
        waiting--;

        if (
            waiting > 0
        ) {
            return;
        }

        if (
            !sources.length
        ) {
            notify(
                'Источники не найдены'
            );

            return;
        }

        var items =
            sources.map(
                function (source) {
                    return {
                        title:
                            source.title +
                            ' — ' +
                            source.count +
                            ' эпизодов',

                        source:
                            source
                    };
                }
            );

        Lampa.Select.show({
            title:
                'MyBLWatch',

            items:
                items,

            onSelect:
                function (item) {
                    try {
                        Lampa.Select.close();
                    }
                    catch (e) {}

                    showEpisodes(
                        item.source
                    );
                },

            onBack:
                function () {
                    Lampa.Controller
                        .toggle(
                            'content'
                        );
                }
        });
    }

    loadMyBLEpisodes(
        movie,

        function (source) {
            sources.push(
                source
            );

            finish();
        },

        finish
    );

    loadDoramaLandEpisodes(
        movie,

        function (source) {
            sources.push(
                source
            );

            finish();
        },

        finish
    );
}

function showEpisodes(
    source
) {
    state.source =
        source;

    Lampa.Select.show({
        title:
            source.title +
            ' — серии',

        items:
            source.episodes,

        onSelect:
            function (episode) {
                state.episode =
                    episode;

                try {
                    Lampa.Select.close();
                }
                catch (e) {}

                if (
                    source.provider ===
                    'mybl'
                ) {
                    openMyBLTranslationMenu(
                        episode
                    );
                }
                else {
                    playDoramaLand(
                        episode
                    );
                }
            },

        onBack:
            showSources
    });
}


/* =========================
   KODIK TRANSLATIONS
   ========================= */

function searchKodikTranslations(
    title,
    episodeNumber,
    ok,
    fail
) {
    var tokenIndex = 0;

    function tryToken() {
        if (
            tokenIndex >=
            KODIK_TOKENS.length
        ) {
            fail();
            return;
        }

        var token =
            KODIK_TOKENS[
                tokenIndex++
            ];

        var url =
            'https://kodikapi.com/search' +
            '?token=' +
            encodeURIComponent(
                token
            ) +
            '&with_episodes=true' +
            '&title=' +
            encodeURIComponent(
                title
            );

        getJson(
            url,

            function (data) {
                var results =
                    data &&
                    Array.isArray(
                        data.results
                    )
                        ? data.results
                        : [];

                var voices = [];

                results.forEach(
                    function (result) {
                        if (
                            !result ||
                            !result.link
                        ) {
                            return;
                        }

                        var translation =
                            result.translation ||
                            {};

                        var type =
                            translation.type ===
                            'subtitles'
                                ? 'SUB'
                                : 'озвучка';

                        var name =
                            translation.title ||
                            'Неизвестный перевод';

                        var episodeLink =
                            findEpisodeLink(
                                result,
                                episodeNumber
                            );

                        if (
                            !episodeLink
                        ) {
                            return;
                        }

                        voices.push({
                            title:
                                name +
                                ' — ' +
                                type,

                            voice:
                                name,

                            kind:
                                type,

                            link:
                                episodeLink,

                            quality:
                                result.quality ||
                                ''
                        });
                    }
                );

                if (
                    voices.length
                ) {
                    ok(
                        dedupeVoices(
                            voices
                        )
                    );
                }
                else {
                    tryToken();
                }
            },

            tryToken
        );
    }

    tryToken();
}

function findEpisodeLink(
    result,
    episodeNumber
) {
    if (
        result.seasons
    ) {
        var seasons =
            Object.keys(
                result.seasons
            );

        for (
            var i = 0;
            i < seasons.length;
            i++
        ) {
            var season =
                result.seasons[
                    seasons[i]
                ];

            var episodes =
                season &&
                season.episodes
                    ? season.episodes
                    : {};

            var raw =
                episodes[
                    String(
                        episodeNumber
                    )
                ] ||
                episodes[
                    episodeNumber
                ];

            if (raw) {
                if (
                    typeof raw ===
                        'object' &&
                    raw.link
                ) {
                    return raw.link;
                }

                if (
                    typeof raw ===
                    'string'
                ) {
                    return raw;
                }
            }
        }
    }

    return (
        result.link ||
        ''
    );
}

function dedupeVoices(
    list
) {
    var used = {};

    return list.filter(
        function (voice) {
            var key =
                norm(
                    voice.title +
                    '|' +
                    voice.link
                );

            if (
                used[key]
            ) {
                return false;
            }

            used[key] =
                true;

            return true;
        }
    );
}


/* =========================
   TRANSLATION MENU
   ========================= */

function openMyBLTranslationMenu(
    episode
) {
    var title =
        originalTitle(
            state.movie
        );

    notify(
        'MyBLWatch: загружаю переводы...'
    );

    searchKodikTranslations(
        title,
        episode.episode,

        function (voices) {
            Lampa.Select.show({
                title:
                    episode.episode +
                    ' серия — перевод',

                items:
                    voices,

                onSelect:
                    function (voice) {
                        try {
                            Lampa.Select.close();
                        }
                        catch (e) {}

                        playKodikNative(
                            movieTitle(
                                state.movie
                            ) +
                            ' — ' +
                            episode.episode +
                            ' серия [' +
                            voice.voice +
                            ']',

                            voice.link
                        );
                    },

                onBack:
                    function () {
                        showEpisodes(
                            state.source
                        );
                    }
            });
        },

        function () {
            notify(
                'MyBLWatch: список переводов Kodik не получен'
            );

            showEpisodes(
                state.source
            );
        }
    );
}


/* =========================
   KODIK DECODE
   ========================= */

function decodeKodikSrc(
    encoded
) {
    if (!encoded) {
        return '';
    }

    if (
        encoded.indexOf('//') ===
        0
    ) {
        return (
            'https:' +
            encoded
        );
    }

    if (
        /^https?:/i.test(
            encoded
        )
    ) {
        return encoded;
    }

    function tryShift(
        shift
    ) {
        try {
            var rotated =
                String(
                    encoded
                ).replace(
                    /[a-zA-Z]/g,

                    function (c) {
                        var base =
                            c <= 'Z'
                                ? 65
                                : 97;

                        return String
                            .fromCharCode(
                                (
                                    (
                                        c.charCodeAt(
                                            0
                                        ) -
                                        base +
                                        shift
                                    ) %
                                    26
                                ) +
                                base
                            );
                    }
                );

            while (
                rotated.length %
                4 !==
                0
            ) {
                rotated += '=';
            }

            var decoded =
                atob(
                    rotated
                );

            if (
                decoded.indexOf(
                    '//'
                ) === 0
            ) {
                return (
                    'https:' +
                    decoded
                );
            }

            if (
                /^https?:/i.test(
                    decoded
                )
            ) {
                return decoded;
            }
        }
        catch (e) {}

        return '';
    }

    var out =
        tryShift(18) ||
        tryShift(13);

    if (out) {
        return out;
    }

    for (
        var shift = 1;
        shift < 26;
        shift++
    ) {
        out =
            tryShift(
                shift
            );

        if (out) {
            return out;
        }
    }

    return '';
}


/* =========================
   DIRECT MEDIA
   ========================= */

function extractDirectMedia(
    html
) {
    if (!html) {
        return '';
    }

    var direct =
        html.match(
            /(https?:\\?\/\\?\/[^\s"'<>]+\.(?:m3u8|mp4|mpd)[^\s"'<>]*)/i
        );

    if (
        direct &&
        direct[1]
    ) {
        return direct[1]
            .replace(
                /\\\//g,
                '/'
            )
            .replace(
                /&amp;/g,
                '&'
            );
    }

    var srcMatch =
        html.match(
            /src\s*:\s*['"]([a-zA-Z0-9=+\/]+)['"]/i
        );

    var hashMatch =
        html.match(
            /videoInfo\.hash\s*=\s*['"]([^'"]+)['"]/i
        );

    if (
        srcMatch &&
        srcMatch[1] &&
        !hashMatch
    ) {
        var decoded =
            decodeKodikSrc(
                srcMatch[1]
            );

        if (
            /\.(m3u8|mp4|mpd)(\?|$)/i
                .test(
                    decoded
                )
        ) {
            return decoded;
        }
    }

    return '';
}


/* =========================
   NATIVE LAMPA PLAYER
   ========================= */

function playKodikNative(
    title,
    rawLink
) {
    var embed =
        absUrl(
            rawLink,
            'https://kodikplayer.com'
        );

    notify(
        'Получаю прямой видеопоток...'
    );

    getPage(
        embed,

        function (html) {
            var media =
                extractDirectMedia(
                    html
                );

            if (!media) {
                notify(
                    'Для этого перевода Kodik не отдал прямой поток. Попробуй другой перевод.'
                );

                openMyBLTranslationMenu(
                    state.episode
                );

                return;
            }

            try {
                Lampa.Player.play({
                    url:
                        media,

                    title:
                        title,

                    quality:
                        'auto',

                    headers: {
                        Referer:
                            embed,

                        Origin:
                            'https://kodikplayer.com'
                    }
                });
            }
            catch (e) {
                notify(
                    'Lampa.Player не смог запустить поток'
                );
            }
        },

        function () {
            notify(
                'Не удалось загрузить Kodik player'
            );

            openMyBLTranslationMenu(
                state.episode
            );
        }
    );
}


/* =========================
   DORAMALAND
   Пока оставляем рабочий вариант
   ========================= */

function playDoramaLand(
    episode
) {
    notify(
        'DoramaLand: загружаю серию...'
    );

    getPage(
        episode.url,

        function (html) {
            var match =
                html.match(
                    /<iframe[^>]+(?:src|data-src)=["']([^"']+)["']/i
                );

            if (
                !match ||
                !match[1]
            ) {
                notify(
                    'DoramaLand: плеер не найден'
                );

                return;
            }

            openIframe(
                absUrl(
                    match[1],
                    DORAMALAND
                )
            );
        },

        function () {
            notify(
                'DoramaLand: ошибка загрузки'
            );
        }
    );
}

function openIframe(
    url
) {
    var old =
        document.getElementById(
            'doramabl-v6-iframe'
        );

    if (
        old &&
        old.parentNode
    ) {
        old.parentNode
            .removeChild(
                old
            );
    }

    var wrap =
        document.createElement(
            'div'
        );

    wrap.id =
        'doramabl-v6-iframe';

    wrap.style.cssText =
        'position:fixed;' +
        'left:0;' +
        'top:0;' +
        'right:0;' +
        'bottom:0;' +
        'z-index:999999;' +
        'background:#000';

    var frame =
        document.createElement(
            'iframe'
        );

    frame.src =
        url;

    frame.setAttribute(
        'allow',
        'autoplay; fullscreen; picture-in-picture'
    );

    frame.setAttribute(
        'allowfullscreen',
        'true'
    );

    frame.style.cssText =
        'width:100%;' +
        'height:100%;' +
        'border:0;' +
        'background:#000';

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
        'z-index:10;' +
        'font-size:2em;' +
        'padding:.25em .55em;' +
        'background:rgba(0,0,0,.7);' +
        'border-radius:.35em;' +
        'color:#fff';

    function destroy() {
        document.removeEventListener(
            'keydown',
            key,
            true
        );

        if (
            wrap.parentNode
        ) {
            wrap.parentNode
                .removeChild(
                    wrap
                );
        }

        showEpisodes(
            state.source
        );
    }

    function key(e) {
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
        .appendChild(
            wrap
        );

    document.addEventListener(
        'keydown',
        key,
        true
    );

    setTimeout(
        function () {
            try {
                frame.focus();
            }
            catch (e) {}
        },

        250
    );
}


/* =========================
   BALANCER INJECTION
   ========================= */

function looksLikeBalancerPanel(
    root
) {
    if (
        !root ||
        !root.offsetParent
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
            !looksLikeBalancerPanel(
                root
            )
        ) {
            continue;
        }

        if (
            root.querySelector(
                '.doramabl-v6-balancer'
            )
        ) {
            continue;
        }

        var candidates =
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
            i < candidates.length;
            i++
        ) {
            var t =
                norm(
                    candidates[i]
                        .textContent
                );

            if (
                t === 'kodik' ||
                t === 'filmix' ||
                t === 'hdrezka' ||
                t === 'cdnvideohub'
            ) {
                sample =
                    candidates[i];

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
            ' doramabl-v6-balancer';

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

            try {
                Lampa.Select.close();
            }
            catch (x2) {}

            setTimeout(
                showSources,
                80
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
            childList:
                true,

            subtree:
                true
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
