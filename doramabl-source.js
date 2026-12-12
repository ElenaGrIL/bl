(function () {
'use strict';

if (window.doramabl_source_v2) return;
window.doramabl_source_v2 = true;

var HOST = 'https://myblwatch.com';
var NAME = 'MyBLWatch';
var network = new Lampa.Reguest();
var cache = {};

var KNOWN = {
    'влюблённый глупец': 'fool-in-love',
    'влюбленный глупец': 'fool-in-love'
};

function text(v) {
    return String(v == null ? '' : v).trim();
}

function norm(v) {
    return text(v)
        .toLowerCase()
        .replace(/ё/g, 'е')
        .replace(/\s+/g, ' ');
}

function slugify(v) {
    v = text(v).toLowerCase();

    if (!/[a-z]/i.test(v)) return '';

    return v
        .replace(/&/g, ' and ')
        .replace(/['’`]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .replace(/-+/g, '-');
}

function unique(arr) {
    var out = [];

    for (var i = 0; i < arr.length; i++) {
        if (arr[i] && out.indexOf(arr[i]) === -1) {
            out.push(arr[i]);
        }
    }

    return out;
}

function notify(msg) {
    try {
        Lampa.Noty.show(NAME + ': ' + msg);
    } catch (e) {}
}

function getPage(url, ok, fail) {
    network.clear();
    network.timeout(15000);

    network.silent(
        url,

        function (r) {
            ok(
                typeof r === 'string'
                    ? r
                    : String(r || '')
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

function currentMovie() {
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

function candidates(movie) {
    movie = movie || {};

    var out = [];

    var names = [
        movie.original_name,
        movie.original_title,
        movie.name,
        movie.title
    ];

    for (var i = 0; i < names.length; i++) {
        var n = norm(names[i]);

        if (KNOWN[n]) {
            out.push(KNOWN[n]);
        }

        var s = slugify(names[i]);

        if (s) {
            out.push(s);
        }
    }

    return unique(out);
}

function parseEpisodes(html, slug) {
    var eps = [];

    var re =
        /href=["']([^"']*\/series\/([^"'\/]+)\/(\d+)[^"']*)["']/gi;

    var m;

    while ((m = re.exec(html))) {
        if (m[2] !== slug) continue;

        var n = parseInt(m[3], 10);

        if (!n) continue;

        var exists = false;

        for (var i = 0; i < eps.length; i++) {
            if (eps[i].episode === n) {
                exists = true;
            }
        }

        if (!exists) {
            eps.push({
                title: n + ' серия',
                episode: n,
                url:
                    HOST +
                    '/series/' +
                    slug +
                    '/' +
                    n
            });
        }
    }

    eps.sort(function (a, b) {
        return b.episode - a.episode;
    });

    return eps;
}

function validateSlug(slug, ok, fail) {
    if (cache[slug]) {
        ok(cache[slug]);
        return;
    }

    var url =
        HOST +
        '/series/' +
        slug;

    getPage(
        url,

        function (html) {
            var eps =
                parseEpisodes(
                    html,
                    slug
                );

            if (
                eps.length ||
                html.indexOf(
                    '/series/' +
                    slug +
                    '/'
                ) !== -1
            ) {
                cache[slug] = {
                    slug: slug,
                    url: url,
                    episodes: eps
                };

                ok(cache[slug]);
            }
            else {
                fail();
            }
        },

        fail
    );
}

function scanCatalogForRussian(
    movie,
    ok,
    fail
) {
    var wanted =
        norm(
            movie.title ||
            movie.name ||
            ''
        );

    if (!wanted) {
        fail();
        return;
    }

    var page = 1;
    var max = 32;

    function next() {
        if (page > max) {
            fail();
            return;
        }

        var url =
            HOST +
            '/catalog' +
            (
                page > 1
                    ? '?page=' + page
                    : ''
            );

        getPage(
            url,

            function (html) {
                var re =
                    /href=["']\/series\/([^"'\/]+)["'][^>]*>([\s\S]{0,600}?)<\/a>/gi;

                var m;

                while (
                    (m = re.exec(html))
                ) {
                    var label =
                        norm(
                            m[2]
                                .replace(
                                    /<[^>]+>/g,
                                    ' '
                                )
                        );

                    if (
                        label &&
                        (
                            label.indexOf(
                                wanted
                            ) !== -1 ||
                            wanted.indexOf(
                                label
                            ) !== -1
                        )
                    ) {
                        validateSlug(
                            m[1],
                            ok,
                            nextPage
                        );

                        return;
                    }
                }

                nextPage();
            },

            nextPage
        );
    }

    function nextPage() {
        page++;
        next();
    }

    next();
}

function findSeries(
    movie,
    ok,
    fail
) {
    var list =
        candidates(movie);

    var i = 0;

    function tryNext() {
        if (i >= list.length) {
            scanCatalogForRussian(
                movie,
                ok,
                fail
            );

            return;
        }

        validateSlug(
            list[i++],
            ok,
            tryNext
        );
    }

    tryNext();
}

function decodeUrl(v) {
    var t =
        document.createElement(
            'textarea'
        );

    t.innerHTML =
        v || '';

    v = t.value;

    if (
        v.indexOf('//') === 0
    ) {
        v =
            'https:' +
            v;
    }

    if (
        v.indexOf('/') === 0
    ) {
        v =
            HOST +
            v;
    }

    return v;
}

function findPlayer(html) {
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

    return (
        m &&
        m[1]
    )
        ? decodeUrl(m[1])
        : '';
}

function openIframe(url) {
    var old =
        document.getElementById(
            'doramabl-myblwatch-overlay'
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
        'doramabl-myblwatch-overlay';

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

    frame.src = url;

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

    close.innerHTML = '✕';

    close.style.cssText =
        'position:absolute;' +
        'right:1em;' +
        'top:.7em;' +
        'z-index:10;' +
        'font-size:2em;' +
        'padding:.25em .55em;' +
        'background:rgba(0,0,0,.65);' +
        'border-radius:.35em;' +
        'color:#fff';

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

function playEpisode(ep) {
    notify(
        'загружаю ' +
        ep.episode +
        ' серию...'
    );

    getPage(
        ep.url,

        function (html) {
            var player =
                findPlayer(html);

            if (!player) {
                notify(
                    'плеер на странице серии не найден'
                );

                return;
            }

            openIframe(
                player
            );
        },

        function () {
            notify(
                'не удалось загрузить страницу серии'
            );
        }
    );
}

function showEpisodes(data) {
    if (
        !data.episodes ||
        !data.episodes.length
    ) {
        notify(
            'серии не найдены'
        );

        return;
    }

    Lampa.Select.show({
        title: NAME,

        items:
            data.episodes,

        onBack:
            function () {
                Lampa.Controller
                    .toggle('content');
            },

        onSelect:
            function (item) {
                try {
                    Lampa.Select.close();
                }
                catch (e) {}

                playEpisode(item);
            }
    });
}

function openMyBLWatch() {
    var movie =
        currentMovie();

    notify(
        'ищу сериал...'
    );

    findSeries(
        movie,

        showEpisodes,

        function () {
            notify(
                'сериал не найден'
            );
        }
    );
}

function isBalancerPanel(root) {
    var s =
        norm(
            root &&
            root.textContent
        );

    if (!s) return false;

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

function injectIntoBalancerPanel() {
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
                '.doramabl-myblwatch'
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
            var tx =
                norm(
                    all[i]
                        .textContent
                );

            if (
                tx === 'kodik' ||
                tx === 'filmix' ||
                tx === 'hdrezka' ||
                tx === 'cdnvideohub'
            ) {
                sample =
                    all[i];

                if (
                    sample.className &&
                    String(
                        sample.className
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
            sample.cloneNode(true);

        row.className =
            String(
                row.className ||
                ''
            ) +
            ' doramabl-myblwatch';

        row.className =
            row.className.replace(
                /\bselected\b|\bactive\b|\bfocus\b/g,
                ''
            );

        row.textContent =
            NAME;

        row.setAttribute(
            'data-doramabl-source',
            'myblwatch'
        );

        function enter(e) {
            if (e) {
                try {
                    e.preventDefault();
                    e.stopPropagation();
                }
                catch (x) {}
            }

            openMyBLWatch();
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
                .off('hover:enter')
                .on(
                    'hover:enter',
                    enter
                );
        }

        sample.parentNode
            .appendChild(row);

        try {
            if (
                Lampa.Controller &&
                Lampa.Controller
                    .collectionSet
            ) {
                Lampa.Controller
                    .collectionSet(
                        window.jQuery
                            ? window.jQuery(
                                sample.parentNode
                            )
                            : sample.parentNode
                    );
            }
        }
        catch (e) {}
    }
}

function startObserver() {
    injectIntoBalancerPanel();

    var observer =
        new MutationObserver(
            function () {
                setTimeout(
                    injectIntoBalancerPanel,
                    20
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

function start() {
    if (!document.body) {
        setTimeout(
            start,
            100
        );

        return;
    }

    startObserver();

    notify(
        'балансер подключён'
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
