/* Dorama BL TEST | T1.0 | 2026-12-12 */
(function () {
    'use strict';
    var version = 'T1.0';
    var component = 'doramabl_test';
    var busy = false;

    function run() {
        if (busy) return;
        busy = true;

        var tests = [
            ['MyBLWatch', 'https://myblwatch.com/catalog'],
            ['DoramaLand', 'https://dorama.land/'],
            ['LakornLand', 'https://lakorn.land/']
        ];

        var results = [];
        var remaining = tests.length;
        var body = $('<div></div>');
        var closed = false;
        var previous = Lampa.Controller.enabled();
        var back = previous && previous.name || 'settings_component';

        function render() {
            if (closed) return;

            body.empty();

            results.forEach(function (line) {
                $('<div></div>')
                    .css({padding: '0.5em 0'})
                    .text(line)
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

        tests.forEach(function (test) {
            var xhr;
            var done = false;
            var start = Date.now();

            function finish(message) {
                if (done) return;
                done = true;

                results.push(
                    test[0] + ': ' +
                    message + ' (' +
                    (Date.now() - start) + ' мс)'
                );

                remaining--;

                if (!remaining) busy = false;

                render();
            }

            try {
                xhr = new XMLHttpRequest();

                xhr.open('GET', test[1], true);

                xhr.timeout = 12000;

                xhr.onload = function () {
                    var text = xhr.responseText || '';

                    var title =
                        /<title[^>]*>([\s\S]*?)<\/title>/i
                        .exec(text);

                    finish(
                        'HTTP ' + xhr.status +
                        ', ' + text.length + ' симв.' +
                        (title
                            ? ' — ' + title[1]
                                .replace(/\s+/g, ' ')
                                .slice(0, 80)
                            : '')
                    );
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

    function init() {
        if (window.doramabl_test_t10) return;

        Lampa.SettingsApi.addComponent({
            component: component,
            name: 'Dorama BL TEST',
            icon:
                '<svg viewBox="0 0 24 24" ' +
                'fill="none" stroke="currentColor" ' +
                'stroke-width="2">' +
                '<circle cx="12" cy="12" r="9"/>' +
                '<path d="M8 12l3 3 5-6"/>' +
                '</svg>'
        });

        Lampa.SettingsApi.addParam({
            component: component,
            param: {
                name: 'doramabl_test_run',
                type: 'button'
            },
            field: {
                name: 'Проверить источники',
                description: version
            },
            onChange: run
        });

        window.doramabl_test_t10 = true;
    }

    if (window.Lampa) {
        if (window.appready) {
            init();
        } else {
            Lampa.Listener.follow('app', function (e) {
                if (e.type === 'ready') init();
            });
        }
    }
})();
