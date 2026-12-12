(function () {
'use strict';

/*
 * Dorama Source for Lampa
 * Source 1: MyBLWatch
 */

if (window.dorama_source_myblwatch_v1) return;
window.dorama_source_myblwatch_v1 = true;

var SOURCE_NAME = 'MyBLWatch';
var HOST = 'https://myblwatch.com';


/* =========================
   ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
   ========================= */

function notify(text) {
    if (Lampa.Noty && Lampa.Noty.show) {
        Lampa.Noty.show(text);
    }
}


function htmlDecode(text) {
    var el = document.createElement('textarea');

    el.innerHTML = text || '';

    return el.value;
}


function normalizeUrl(url) {
    url = htmlDecode(url || '');

    if (url.indexOf('//') === 0) {
        return 'https:' + url;
    }

    if (url.indexOf('/') === 0) {
        return HOST + url;
    }

    return url;
}


/*
 * MyBLWatch обычно использует английское
 * название в адресе:
 *
 * Fool in Love -> fool-in-love
 * Not Yours    -> not-yours
 * The Grim Lover -> the-grim-lover
 */

function slugify(text) {
    if (!text) return '';

    text = String(text)
        .trim()
        .toLowerCase();

    /*
     * Если название полностью русское/азиатское,
     * из него хороший slug MyBLWatch не получится.
     */
    if (!/[a-z]/i.test(text)) {
        return '';
    }

    return text
        .replace(/&/g, ' and ')
        .replace(/['’`]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .replace(/-+/g, '-');
}


function unique(list) {
    var out = [];

    for (var i = 0; i < list.length; i++) {
        if (
            list[i] &&
            out.indexOf(list[i]) === -1
        ) {
            out.push(list[i]);
        }
    }

    return out;
}


/* =========================
   СЕТЕВОЙ ЗАПРОС
   ========================= */

function getPage(url, success, error) {
    var network = new Lampa.Reguest();

    network.timeout(15000);

    network.silent(
        url,

        function (response) {
            if (typeof response === 'string') {
                success(response);
            }
            else {
                success(String(response || ''));
            }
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


/* =========================
   ПОИСК СЕРИАЛА
   ========================= */

function makeCandidates(movie) {
    movie = movie || {};

    var names = [
        movie.original_name,
        movie.original_title,
        movie.name,
        movie.title
    ];

    var result = [];

    for (var i = 0; i < names.length; i++) {
        var slug = slugify(names[i]);

        if (slug) result.push(slug);
    }

    return unique(result);
}


function parseEpisodes(html, slug) {
    var episodes = [];

    var expression =
        /href=["']([^"']*\/series\/([^"'\/]+)\/(\d+)[^"']*)["']/gi;

    var match;

    while (
        (match = expression.exec(html))
    ) {
        var foundSlug = match[2];
        var number = parseInt(match[3], 10);

        if (
            foundSlug === slug &&
            number > 0
        ) {
            var exists = false;

            for (
                var i = 0;
                i < episodes.length;
                i++
            ) {
                if (
                    episodes[i].episode === number
                ) {
                    exists = true;
                    break;
                }
            }

            if (!exists) {
                episodes.push({
                    title: number + ' серия',
                    episode: number,
                    url:
                        HOST +
                        '/series/' +
                        slug +
                        '/' +
                        number
                });
            }
        }
    }

    episodes.sort(function (a, b) {
        return a.episode - b.episode;
    });

    return episodes;
}


function findSeries(movie, success, error) {
    var candidates =
        makeCandidates(movie);

    if (!candidates.length) {
        error(
            'Не удалось определить английское название'
        );
        return;
    }

    var index = 0;


    function next() {
        if (index >= candidates.length) {
            error(
                'Сериал не найден на MyBLWatch'
            );
            return;
        }

        var slug =
            candidates[index++];

        var url =
            HOST +
            '/series/' +
            slug;


        getPage(
            url,

            function (html) {
                var episodes =
                    parseEpisodes(
                        html,
                        slug
                    );

                /*
                 * Это защита от страницы 404.
                 */
                if (
                    episodes.length ||
                    html.indexOf(
                        '/series/' +
                        slug +
                        '/'
                    ) !== -1
                ) {
                    success({
                        slug: slug,
                        url: url,
                        episodes: episodes
                    });
                }
                else {
                    next();
                }
            },

            function () {
                next();
            }
        );
    }


    next();
}


/* =========================
   ПЛЕЕР СТРАНИЦЫ СЕРИИ
   ========================= */

function findPlayer(html) {
    var match;


    /*
     * Сначала ищем iframe.
     */
    match =
        html.match(
            /<iframe[^>]+src=["']([^"']+)["']/i
        );

    if (
        match &&
        match[1]
    ) {
        return normalizeUrl(match[1]);
    }


    /*
     * MyBLWatch сейчас использует
     * внешний встроенный плеер.
     */
    match =
        html.match(
            /["'](https?:\/\/[^"']*(?:malsed\.site|doramia\.[^\/"']+)[^"']*)["']/i
        );

    if (
        match &&
        match[1]
    ) {
        return normalizeUrl(match[1]);
    }


    return '';
}


/* =========================
   ПОЛНОЭКРАННЫЙ ПЛЕЕР
   ========================= */

function openIframePlayer(title, url) {
    var old =
        document.getElementById(
            'myblwatch-player-overlay'
        );

    if (old) old.remove();


    var overlay =
        document.createElement('div');

    overlay.id =
        'myblwatch-player-overlay';


    overlay.style.position = 'fixed';
    overlay.style.left = '0';
    overlay.style.top = '0';
    overlay.style.right = '0';
    overlay.style.bottom = '0';
    overlay.style.zIndex = '999999';
    overlay.style.background = '#000';


    var iframe =
        document.createElement('iframe');

    iframe.src = url;
    iframe.setAttribute(
        'allow',
        'autoplay; fullscreen; picture-in-picture'
    );

    iframe.setAttribute(
        'allowfullscreen',
        'true'
    );

    iframe.setAttribute(
        'tabindex',
        '0'
    );

    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.border = '0';
    iframe.style.background = '#000';


    var close =
        document.createElement('div');

    close.innerHTML = '✕';

    close.style.position = 'absolute';
    close.style.right = '1em';
    close.style.top = '0.7em';
    close.style.zIndex = '10';
    close.style.fontSize = '2em';
    close.style.padding = '0.3em 0.6em';
    close.style.background =
        'rgba(0,0,0,.65)';
    close.style.borderRadius = '0.4em';
    close.style.color = '#fff';


    function destroy() {
        document.removeEventListener(
            'keydown',
            keyHandler,
            true
        );

        if (overlay.parentNode) {
            overlay.parentNode
                .removeChild(overlay);
        }

        try {
            Lampa.Controller.toggle(
                'content'
            );
        }
        catch (e) {}
    }


    function keyHandler(e) {
        var code =
            e.keyCode ||
            e.which;

        /*
         * Back:
         * 461 — LG webOS
         * 10009 — Samsung
         * Escape / Backspace — браузер
         */
        if (
            code === 461 ||
            code === 10009 ||
            code === 27 ||
            code === 8 ||
            e.key === 'Escape'
        ) {
            e.preventDefault();
            e.stopPropagation();

            destroy();
        }
    }


    close.onclick = destroy;


    overlay.appendChild(iframe);
    overlay.appendChild(close);

    document.body.appendChild(
        overlay
    );

    document.addEventListener(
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
        400
    );
}


/* =========================
   ОТКРЫТИЕ СЕРИИ
   ========================= */

function openEpisode(item, movie) {
    notify(
        'MyBLWatch: загружаю ' +
        item.episode +
        ' серию...'
    );


    getPage(
        item.url,

        function (html) {
            var player =
                findPlayer(html);

            if (!player) {
                notify(
                    'MyBLWatch: плеер не найден'
                );
                return;
            }

            openIframePlayer(
                (movie.title ||
                 movie.name ||
                 'MyBLWatch') +
                ' — ' +
                item.episode +
                ' серия',

                player
            );
        },

        function () {
            notify(
                'MyBLWatch: не удалось загрузить серию'
            );
        }
    );
}


/* =========================
   ВЫБОР СЕРИИ
   ========================= */

function showEpisodes(movie, data) {
    if (
        !data.episodes ||
        !data.episodes.length
    ) {
        notify(
            'MyBLWatch: серии не найдены'
        );

        return;
    }


    Lampa.Select.show({
        title:
            SOURCE_NAME +
            ' — ' +
            (
                movie.title ||
                movie.name ||
                ''
            ),

        items:
            data.episodes,

        onSelect:
            function (item) {
                openEpisode(
                    item,
                    movie
                );
            },

        onBack:
            function () {
                Lampa.Controller.toggle(
                    'content'
                );
            }
    });
}


/* =========================
   ЗАПУСК ИСТОЧНИКА
   ========================= */

function openMyBLWatch(movie) {
    notify(
        'MyBLWatch: ищу сериал...'
    );


    findSeries(
        movie,

        function (data) {
            showEpisodes(
                movie,
                data
            );
        },

        function (message) {
            notify(
                'MyBLWatch: ' +
                message
            );
        }
    );
}


/* =========================
   РЕГИСТРАЦИЯ КАК ONLINE SOURCE
   ========================= */

function registerOnlineSource() {
    if (
        !Lampa.Online ||
        !Lampa.Online.register
    ) {
        return false;
    }


    try {
        Lampa.Online.register(
            'myblwatch',
            {
                title:
                    SOURCE_NAME,

                search:
                    function (
                        movie,
                        oncomplite
                    ) {
                        openMyBLWatch(
                            movie
                        );

                        if (
                            oncomplite
                        ) {
                            oncomplite([]);
                        }
                    },

                onContextMenu:
                    function () {
                        return {
                            name:
                                SOURCE_NAME
                        };
                    }
            }
        );

        return true;
    }
    catch (e) {
        return false;
    }
}


/* =========================
   КНОПКА НА КАРТОЧКЕ
   ========================= */

/*
 * Оставляем её как запасной вариант.
 * Даже если конкретная сборка Lampa
 * не покажет источник в общем меню,
 * кнопка MyBLWatch всё равно будет
 * рядом со «Смотреть».
 */

function installCardButton() {
    Lampa.Listener.follow(
        'full',

        function (event) {
            if (
                !event ||
                event.type !== 'complite'
            ) {
                return;
            }


            var root =
                event.object
                    .activity
                    .render();

            if (
                root.find(
                    '.view--myblwatch'
                ).length
            ) {
                return;
            }


            var container =
                root.find(
                    '.full-start-new__buttons'
                );

            if (!container.length) {
                container =
                    root.find(
                        '.full-start__buttons'
                    );
            }

            if (!container.length) {
                return;
            }


            var button = $(
                '<div class="' +
                'full-start__button ' +
                'selector ' +
                'view--online ' +
                'view--myblwatch">' +

                '<svg width="24" ' +
                'height="24" ' +
                'viewBox="0 0 24 24">' +

                '<path ' +
                'fill="currentColor" ' +
                'd="M8 5v14l11-7z"/>' +

                '</svg>' +

                '<span>MyBLWatch</span>' +

                '</div>'
            );


            button.on(
                'hover:enter',

                function () {
                    openMyBLWatch(
                        event.data.movie
                    );
                }
            );


            container.prepend(
                button
            );
        }
    );
}


/* =========================
   ЗАПУСК ПЛАГИНА
   ========================= */

function start() {
    installCardButton();


    if (
        registerOnlineSource()
    ) {
        return;
    }


    /*
     * Online может загрузиться
     * чуть позже самого приложения.
     */
    var attempts = 0;

    var timer =
        setInterval(
            function () {
                attempts++;

                if (
                    registerOnlineSource() ||
                    attempts > 60
                ) {
                    clearInterval(
                        timer
                    );
                }
            },

            500
        );
}


if (window.appready) {
    start();
}
else {
    Lampa.Listener.follow(
        'app',

        function (event) {
            if (
                event.type === 'ready'
            ) {
                start();
            }
        }
    );
}

})();
