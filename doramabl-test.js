/* Dorama BL TEST | T1.4 | 2026-12-12 */
(function () {
    'use strict';
    var version = 'T1.4';
    var component = 'doramabl_test';
    var busy = false;
    var sources = [
        ['MyBLWatch', 'https://myblwatch.com/catalog?q='],
        ['DoramaLand', 'https://dorama.land/search?q='],
        ['LakornLand', 'https://m.lakornland.top/search?text=']
    ];

    function norm(s) {
        return String(s || '').toLowerCase()
            .replace(/ё/g, 'е')
            .replace(/\s+/g, ' ').trim();
    }

    function parse(html) {
        return new DOMParser().parseFromString(
            html, 'text/html'
        );
    }

    function resolve(href, base) {
        try {
            var u = new URL(href, base);

            if (u.protocol !== 'https:' &&
                u.protocol !== 'http:') return '';

            if (!/^(myblwatch\.com|dorama\.land|m\.lakornland\.top|lakorn\.land)$/i.test(u.hostname)) return '';

            return u.href;
        } catch (e) {
            return '';
        }
    }

    function cards(html, query, index, base) {
        var links = parse(html).querySelectorAll('a[href]');
        var found = [], seen = {};

        for (var i = 0; i < links.length; i++) {
            var a = links[i], img = a.querySelector('img');

            var labels = [
                a.textContent,
                a.getAttribute('title'),
                a.getAttribute('aria-label'),
                img && img.getAttribute('alt')
            ];

            var label = '';

            for (var j = 0; j < labels.length; j++) {
                if (norm(labels[j]).indexOf(norm(query)) !== -1) {
                    label = norm(labels[j]);
                    break;
                }
            }

            if (!label) continue;

            var url = resolve(a.getAttribute('href'), base);

            if (!url) continue;

            var path = new URL(url).pathname.replace(/\/$/, '');

            if (/-\d+-seriya$/i.test(path) ||
                /\/(episode|episodes)\//i.test(path)) continue;

            if (!(index === 0
                ? /^\/series\/[^/]+$/.test(path)
                : /^\/[^/]+$/.test(path) &&
                  !/^\/(search|catalog|schedule)$/i.test(path))) continue;

            if (seen[path]) continue;

            seen[path] = true;

            found.push({
                url: url,
                label: label
            });
        }

        return found;
    }

    function inspect(html, base) {
        var doc = parse(html);
        var links = doc.querySelectorAll('a[href]');
        var parent = new URL(base).pathname.replace(/\/$/, '');
        var numbers = [], seen = {}, sample = '';

        for (var i = 0; i < links.length; i++) {
            var a = links[i];
            var url = resolve(a.getAttribute('href'), base);

            if (!url) continue;

            var u = new URL(url);
            var path = u.pathname.replace(/\/$/, '');

            if (u.hostname !== new URL(base).hostname) continue;

            if (path.indexOf(parent + '/') !== 0 &&
                path.indexOf(parent + '-') !== 0) continue;

            var tail = path.slice(parent.length);

            var m = tail.match(
                /(?:\/|-)\s*(\d+)(?:-seriya)?$/i
            ) || tail.match(
                /\/(?:episode|episodes|seriya)[\/-](\d+)$/i
            );

            if (!m) {
                m = norm(a.textContent).match(
                    /^(\d+)\s*(?:серия|эпизод)$/
                ) || norm(a.textContent).match(
                    /^(?:серия|эпизод)\s*(\d+)$/
                );
            }

            if (!m) continue;

            var n = Number(m[1]);

            if (!n || seen[n]) continue;

            seen[n] = true;
            numbers.push(n);

            if (!sample) sample = tail;
        }

        numbers.sort(function (a, b) {
            return a - b;
        });

        var text = doc.body
            ? norm(doc.body.textContent)
            : '';

        var voices = [
            'bldub',
            'узы гименея',
            'libertas',
            'субтитры',
            'озвучка'
        ].filter(function (s) {
            return text.indexOf(s) !== -1;
        });

        return 'Номера по ссылкам: ' +
            (numbers.length
                ? numbers.join(', ')
                : 'не распознаны') +
            '\nПример пути: ' +
            (sample || '-') +
            '\nУпоминания перевода: ' +
            (voices.join(', ') || 'не найдены');
    }

    function run(query) {
        query = String(query || '').trim();

        if (!query || busy) return;

        busy = true;

        var remaining = sources.length;
        var closed = false;
        var requests = [];

        var results = [
            'Ожидание...',
            'Ожидание...',
            'Ожидание...'
        ];

        var body = $('<div></div>');
        var previous = Lampa.Controller.enabled();
        var back = previous && previous.name ||
            'settings_component';

        function render() {
            if (closed) return;

            body.empty();

            $('<div></div>')
                .text('Запрос: ' + query)
                .appendTo(body);

            sources.forEach(function (source, i) {
                $('<div></div>')
                    .css({
                        fontWeight: 'bold',
                        paddingTop: '0.4em'
                    })
                    .text(source[0])
                    .appendTo(body);

                $('<div></div>')
                    .css({
                        whiteSpace: 'pre-wrap',
                        fontSize: '0.85em',
                        wordBreak: 'break-word'
                    })
                    .text(results[i])
                    .appendTo(body);
            });

            $('<div></div>')
                .text(remaining
                    ? 'Осталось: ' + remaining
                    : 'Проверка завершена')
                .appendTo(body);
        }

        function close() {
            if (closed) return;

            closed = true;

            requests.forEach(function (x) {
                try {
                    x.abort();
                } catch (e) {}
            });

            busy = false;

            Lampa.Modal.close();
            Lampa.Controller.toggle(back);
        }

        function get(url, callback) {
            var done = false;

            function finish(error, html, finalUrl) {
                if (done || closed) return;

                done = true;
                callback(error, html, finalUrl);
            }

            try {
                var x = new XMLHttpRequest();

                requests.push(x);

                x.open('GET', url, true);
                x.timeout = 12000;

                x.onload = function () {
                    if (x.status < 200 || x.status >= 300) {
                        finish('HTTP ' + x.status);
                    } else {
                        finish(
                            null,
                            x.responseText || '',
                            x.responseURL || url
                        );
                    }
                };

                x.onerror = function () {
                    finish('Сетевая ошибка');
                };

                x.ontimeout = function () {
                    finish('Тайм-аут');
                };

                x.onabort = function () {
                    finish('Запрос отменён');
                };

                x.send();

            } catch (e) {
                finish(e.message);
            }
        }

        try {
            render();

            Lampa.Modal.open({
                title: 'Dorama BL TEST ' + version,
                html: body,
                size: 'large',
                onBack: close
            });

        } catch (e) {
            busy = false;
            Lampa.Noty.show('Ошибка окна TEST');
            return;
        }

        sources.forEach(function (source, index) {

            function finish(message) {
                if (closed) return;

                results[index] = message;
                remaining--;

                if (!remaining) busy = false;

                render();
            }

            get(
                source[1] + encodeURIComponent(query),
                function (error, html, base) {

                    if (error) {
                        finish('Поиск: ' + error);
                        return;
                    }

                    var found;

                    try {
                        found = cards(
                            html, query, index, base
                        );
                    } catch (e) {
                        finish(
                            'Ошибка анализа поиска: ' +
                            e.message
                        );
                        return;
                    }

                    if (found.length !== 1) {
                        finish(
                            'Кандидатов: ' +
                            found.length +
                            '. Карточка не выбрана.'
                        );
                        return;
                    }

                    results[index] =
                        'Карточка найдена. Загрузка...';

                    render();

                    get(
                        found[0].url,
                        function (err, page, finalUrl) {

                            if (err) {
                                finish('Карточка: ' + err);
                                return;
                            }

                            try {
                                finish(
                                    'Карточка: HTTP 2xx\n' +
                                    inspect(page, finalUrl)
                                );
                            } catch (e) {
                                finish(
                                    'Ошибка анализа карточки: ' +
                                    e.message
                                );
                            }
                        }
                    );
                }
            );
        });
    }

    function custom() {
        if (busy) return;

        var previous = Lampa.Controller.enabled();
        var back = previous && previous.name ||
            'settings_component';

        try {
            Lampa.Input.edit({
                value: '',
                free: true
            }, function (name) {
                Lampa.Controller.toggle(back);

                if (name && String(name).trim()) {
                    run(name);
                }
            });

        } catch (e) {
            Lampa.Noty.show(
                'Ошибка клавиатуры: ' + e.message
            );
        }
    }

    function init() {
        if (window.doramabl_test_t14) return;

        Lampa.SettingsApi.addComponent({
            component: component,
            name: 'Dorama BL TEST',
            icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></svg>'
        });

        function button(id, title, action) {
            Lampa.SettingsApi.addParam({
                component: component,
                param: {
                    name: id,
                    type: 'button'
                },
                field: {
                    name: title,
                    description: version
                },
                onChange: action
            });
        }

        button(
            'doramabl_test_custom',
            'Ввести название',
            custom
        );

        button(
            'doramabl_test_query_3',
            'Влюблённый глупец',
            function () {
                run('Влюблённый глупец');
            }
        );

        button(
            'doramabl_test_twisted',
            'Перекрученный галстук',
            function () {
                run('Перекрученный галстук');
            }
        );

        button(
            'doramabl_test_run',
            'Вживаясь в роль',
            function () {
                run('Вживаясь в роль');
            }
        );

        window.doramabl_test_t14 = true;
    }

    if (window.Lampa) {
        if (window.appready) init();
        else Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') init();
        });
    }
})();