(function () {
    'use strict';

    if (window.doramabl_source_v12) return;
    window.doramabl_source_v12 = true;

    var MYBL = 'https://myblwatch.com';
    var DORAMALAND = 'https://dorama.land';
    var LAKORNLAND = 'https://lakorn.land';

    var KNOWN = {
        'влюбленный глупец': {
            mybl: 'fool-in-love',
            doramaland: 'vlyublyonnyy-glupec',
            lakornland: 'vlyublyonnyy-glupec'
        }
    };

    var state = {
        movie: {},
        sources: [],
        sourceIndex: 0,
        episodeIndex: 0
    };

    var panel = null;
    var keyHandler = null;

    function norm(v) {
        return String(v || '').trim()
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
            return a.card || a.movie ||
                (a.activity && a.activity.card) || {};
        } catch (e) {
            return {};
        }
    }

    function movieTitle(movie) {
        return movie.title || movie.name ||
            movie.original_title ||
            movie.original_name || '';
    }

    function getPage(url, success, error) {
        var request = new Lampa.Reguest();

        request.timeout(15000);

        request.silent(
            url,
            function (data) {
                success(typeof data === 'string'
                    ? data : String(data || ''));
            },
            function () {
                if (error) error();
            },
            false,
            {dataType: 'text'}
        );
    }

    function decodeUrl(url, host) {
        var el = document.createElement('textarea');
        el.innerHTML = url || '';
        url = el.value;

        if (url.indexOf('//') === 0)
            return 'https:' + url;

        if (url.indexOf('/') === 0)
            return host + url;

        return url;
    }

    function uniqueEpisodes(list) {
        var used = {};

        return list.filter(function (item) {
            if (used[item.episode]) return false;
            used[item.episode] = true;
            return true;
        }).sort(function (a, b) {
            return b.episode - a.episode;
        });
    }

    function slugMyBL(movie) {
        var key = norm(movieTitle(movie));

        if (KNOWN[key]) return KNOWN[key].mybl;

        var original = movie.original_title ||
            movie.original_name || '';

        if (!/[a-z]/i.test(original)) return '';

        return original.toLowerCase()
            .replace(/&/g, ' and ')
            .replace(/['’`]/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
    }

    function slugRussian(movie, provider) {
        var key = norm(movieTitle(movie));

        if (KNOWN[key]) return KNOWN[key][provider];

        var map = {
            а:'a',б:'b',в:'v',г:'g',д:'d',
            е:'e',ж:'zh',з:'z',и:'i',й:'y',
            к:'k',л:'l',м:'m',н:'n',о:'o',
            п:'p',р:'r',с:'s',т:'t',у:'u',
            ф:'f',х:'h',ц:'c',ч:'ch',ш:'sh',
            щ:'sch',ъ:'',ы:'y',ь:'',э:'e',
            ю:'yu',я:'ya'
        };

        return key.split('').map(function (c) {
            return map[c] === undefined ? c : map[c];
        }).join('')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
    }

    function loadMyBL(movie, success, error) {
        var slug = slugMyBL(movie);

        if (!slug) {
            error();
            return;
        }

        getPage(MYBL + '/series/' + slug,
            function (html) {
                var episodes = [];
                var re = new RegExp(
                    'href=["\\\'][^"\\\']*\\/series\\/' +
                    slug + '\\/(\\d+)[^"\\\']*["\\\']',
                    'gi'
                );

                var match;

                while ((match = re.exec(html))) {
                    var number = parseInt(match[1], 10);

                    episodes.push({
                        episode: number,
                        title: number + ' серия',
                        url: MYBL + '/series/' +
                            slug + '/' + number
                    });
                }

                episodes = uniqueEpisodes(episodes);

                if (!episodes.length) {
                    error();
                    return;
                }

                success({
                    provider: 'mybl',
                    title: 'MyBLWatch',
                    host: MYBL,
                    count: episodes.length,
                    episodes: episodes
                });
            },
            error
        );
    }

    function loadLand(movie, provider, title,
                      host, success, error) {

        var slug = slugRussian(movie, provider);

        if (!slug) {
            error();
            return;
        }

        getPage(host + '/' + slug,
            function (html) {
                var episodes = [];
                var re = new RegExp(
                    'href=["\\\'][^"\\\']*\\/' +
                    slug + '-(\\d+)-seriya' +
                    '[^"\\\']*["\\\']',
                    'gi'
                );

                var match;

                while ((match = re.exec(html))) {
                    var number = parseInt(match[1], 10);

                    episodes.push({
                        episode: number,
                        title: number + ' серия',
                        url: host + '/' + slug +
                            '-' + number + '-seriya'
                    });
                }

                episodes = uniqueEpisodes(episodes);

                if (!episodes.length) {
                    error();
                    return;
                }

                success({
                    provider: provider,
                    title: title,
                    host: host,
                    count: episodes.length,
                    episodes: episodes
