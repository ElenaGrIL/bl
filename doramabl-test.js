/* Dorama BL TEST | T1.3 | 2026-12-12 */
(function () {
    'use strict';
    var version = 'T1.3';
    var component = 'doramabl_test';
    var busy = false;
    var sources = [
        ['MyBLWatch', 'https://myblwatch.com/catalog?q='],
        ['DoramaLand', 'https://dorama.land/search?q='],
        ['LakornLand', 'https://m.lakornland.top/search?text=']
    ];

    function norm(s) {
        return String(s || '').toLowerCase().replace(/ё/g, 'е')
            .replace(/\s+/g, ' ').trim();
    }

    function inspect(html, query, index) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var links = doc.querySelectorAll('a[href]');
        var seen = {}, cards = [], episodes = 0, other = 0;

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
                    label = String(labels[j])
                        .replace(/\s+/g, ' ').trim();
                    break;
                }
            }

            if (!label) continue;

            var href = a.getAttribute('href') || '';
            var path = href
                .replace(/^https?:\/\/[^/]+/i, '')
                .split(/[?#]/)[0]
                .replace(/\/$/, '');

            if (!path ||
                path.charAt(0) !== '/' ||
                path.indexOf('//') === 0 ||
                seen['$' + path]) continue;

            if (/^https?:/i.test(href) &&
                !/^https?:\/\/(myblwatch\.com|dorama\.land|m\.lakornland\.top|lakorn\.land)\//i.test(href)) continue;

            seen['$' + path] = true;

            if (/-\d+-seriya$/i.test(path) ||
                /\/(episode|episodes)\//i.test(path)) {
                episodes++;
            } else if (
                index === 0
                    ? /^\/series\/[^/]+$/.test(path)
                    : /^\/[^/]+$/.test(path) &&
                      !/^\/(search|catalog|schedule)$/i.test(path)
            ) {
                cards.push(label.slice(0, 75) + ' | ' + path);
            } else {
                other++;
            }
        }

        return 'Кандидатов: ' + cards.length +
            ', серии: ' + episodes +
            ', прочие: ' + other + '\n' +
            (cards.length
                ? cards.slice(0, 2).join('\n')
                : 'Карточки не распознаны');
    }

    function run(query) {
        query = String(query || '').trim();

        if (!query || busy) return;
        busy = true;

        var remaining = sources.length, closed = false;
        var results = [
            'Ожидание...',
            'Ожидание...',
            'Ожидание...'
        ];

        var body = $('<div></div>');
        var previous = Lampa.Controller.enabled();
        var back = previous && previous.name || 'settings_component';
        var requests = [];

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
                        fontSize: '0.8em',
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

            requests.forEach(function (xhr) {
                try {
                    xhr.abort();
                } catch (e) {}
            });

            busy = false;
            Lampa.Modal.close();
            Lampa.Controller.toggle(back);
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
            var done = false;

            function finish(message) {
                if (done || closed) return;
                done = true;
                results[index] = message;
                remaining--;

                if (!remaining) busy = false;

                render();
            }

            try {
                var xhr = new XMLHttpRequest();
                requests.push(xhr);

                xhr.open(
                    'GET',
                    source[1] + encodeURIComponent(query),
                    true
                );

                xhr.timeout = 12000;

                xhr.onload = function () {
                    var status = 'HTTP ' + xhr.status;

                    if (xhr.status < 200 || xhr.status >= 300) {
                        finish(status);
                        return;
                    }

                    try {
                        finish(
                            status + '\n' +
                            inspect(
                                xhr.responseText || '',
                                query,
                                index
                            )
                        );
                    } catch (e) {
                        finish(
                            status +
                            '\nОшибка HTML: ' + e.message
                        );
                    }
                };

                xhr.onerror = function () {
                    finish('Сетевая ошибка / HTTP 0');
                };

                xhr.ontimeout = function () {
                    finish('Тайм-аут');
                };

                xhr.onabort = function () {
                    finish('Запрос отменён');
                };

                xhr.send();

            } catch (e) {
                finish('Ошибка JS: ' + e.message);
            }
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
        if (window.doramabl_test_t13) return;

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
            'doramabl_test_run',
            'Вживаясь в роль',
            function () {
                run('Вживаясь в роль');
            }
        );

        button(
            'doramabl_test_query_3',
            'Влюблённый глупец',
            function () {
                run('Влюблённый глупец');
            }
        );

        window.doramabl_test_t13 = true;
    }

    if (window.Lampa) {
        if (window.appready) init();
        else Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') init();
        });
    }
})();
