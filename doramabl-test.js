/* Dorama BL TEST | T1.1 | 2026-12-12 */
(function () {
    'use strict';
    var version = 'T1.1';
    var component = 'doramabl_test';
    var busy = false;

    function inspect(html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var forms = doc.querySelectorAll('form');
        var fields = doc.querySelectorAll('input');
        var lines = ['Форм: ' + forms.length];
        var count = 0;
        for (var i = 0; i < fields.length; i++) {
            var el = fields[i];
            var type = el.getAttribute('type') || 'text';
            var name = el.getAttribute('name') || '';
            var hint = [type, name, el.id, el.getAttribute('placeholder'), el.className].join(' ');
            if (type === 'hidden' || type === 'password') continue;
            if (!/search|query|keyword|поиск|названи|искать|^q$|^s$/i.test(hint) && type !== 'text') continue;
            var form = el.form;
            lines.push('Поле: ' + (name || '(без name)') + ' | ' + (el.getAttribute('placeholder') || type));
            if (form) {
                lines.push('Форма: ' + (form.getAttribute('method') || 'GET').toUpperCase() + ' ' + (form.getAttribute('action') || '(текущая страница)'));
            } else {
                lines.push('Форма отсутствует; возможен JS-поиск');
            }
            count++;
            if (count >= 3) break;
        }
        if (!count) lines.push('Поисковые поля в HTML не обнаружены');
        return lines.join('\n');
    }

    function run() {
        if (busy) return;
        busy = true;
        var tests = [
            ['MyBLWatch', 'https://myblwatch.com/catalog'],
            ['DoramaLand', 'https://dorama.land/'],
            ['LakornLand', 'https://lakorn.land/']
        ];
        var results = ['Ожидание...', 'Ожидание...', 'Ожидание...'];
        var remaining = tests.length;
        var body = $('<div></div>');
        var closed = false;
        var previous = Lampa.Controller.enabled();
        var back = previous && previous.name || 'settings_component';

        function render() {
            if (closed) return;
            body.empty();
            tests.forEach(function (test, i) {
                $('<div></div>').css({fontWeight: 'bold', paddingTop: '0.4em'}).text(test[0]).appendTo(body);
                $('<div></div>').css({whiteSpace: 'pre-wrap', fontSize: '0.85em', wordBreak: 'break-word'}).text(results[i]).appendTo(body);
            });
            $('<div></div>').text(remaining ? 'Осталось: ' + remaining : 'Проверка завершена').appendTo(body);
        }

        function close() {
            if (closed) return;
            closed = true;
            Lampa.Modal.close();
            Lampa.Controller.toggle(back);
        }

        try {
            render();
            Lampa.Modal.open({title: 'Dorama BL TEST ' + version, html: body, size: 'large', onBack: close});
        } catch (e) {
            busy = false;
            Lampa.Noty.show('Ошибка окна TEST');
            return;
        }

        tests.forEach(function (test, index) {
            var xhr;
            var done = false;
            function finish(message) {
                if (done) return;
                done = true;
                results[index] = message;
                remaining--;
                if (!remaining) busy = false;
                render();
            }
            try {
                xhr = new XMLHttpRequest();
                xhr.open('GET', test[1], true);
                xhr.timeout = 12000;
                xhr.onload = function () {
                    if (xhr.status < 200 || xhr.status >= 300) {
                        finish('HTTP ' + xhr.status);
                        return;
                    }
                    try {
                        finish('HTTP ' + xhr.status + '\n' + inspect(xhr.responseText || ''));
                    } catch (e) {
                        finish('Ошибка анализа HTML: ' + e.message);
                    }
                };
                xhr.onerror = function () { finish('Сетевая ошибка / HTTP 0'); };
                xhr.ontimeout = function () { finish('Тайм-аут'); };
                xhr.onabort = function () { finish('Запрос отменён'); };
                xhr.send();
            } catch (e) {
                finish('Ошибка JS: ' + e.message);
            }
        });
    }

    function init() {
        if (window.doramabl_test_t11) return;
        Lampa.SettingsApi.addComponent({
            component: component,
            name: 'Dorama BL TEST',
            icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></svg>'
        });
        Lampa.SettingsApi.addParam({
            component: component,
            param: {name: 'doramabl_test_run', type: 'button'},
            field: {name: 'Проверить источники', description: version},
            onChange: run
        });
        window.doramabl_test_t11 = true;
    }
    if (window.Lampa) {
        if (window.appready) init();
        else Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') init();
        });
    }
})();
