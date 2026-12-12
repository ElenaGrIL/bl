/* Dorama BL TEST | T1.2 | 2026-12-12 */
(function () {
    'use strict';
    var version = 'T1.2';
    var component = 'doramabl_test';
    var busy = false;
    var sources = [
        ['MyBLWatch', 'https://myblwatch.com/catalog?q='],
        ['DoramaLand', 'https://dorama.land/search?q='],
        ['LakornLand', 'https://m.lakornland.top/search?text=']
    ];

    function normalize(value) {
        return String(value || '').toLowerCase()
            .replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
    }

    function inspect(html, query) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var links = doc.querySelectorAll('a[href]');
        var matches = [];
        var seen = {};
        var needle = normalize(query);
        for (var i = 0; i < links.length; i++) {
            var a = links[i];
            var img = a.querySelector('img');
            var label = [a.textContent, a.getAttribute('title'),
                a.getAttribute('aria-label'),
                img ? img.getAttribute('alt') : ''].join(' ');
            var href = a.getAttribute('href') || '';
            if (!href || href.charAt(0) === '#' ||
                /^(javascript|mailto|data):/i.test(href)) continue;
            if (normalize(label).indexOf(needle) === -1) continue;
            if (seen['$' + href]) continue;
            seen['$' + href] = true;
            matches.push(href);
        }
        return 'Ссылок с названием: ' + matches.length +
            (matches.length ? '\n' + matches.slice(0, 2).join('\n') :
            '\nСовпадения в ссылках не обнаружены');
    }

    function run(query) {
        if (busy) return;
        busy = true;
        var remaining = sources.length;
        var results = ['Ожидание...', 'Ожидание...', 'Ожидание...'];
        var body = $('<div></div>');
        var closed = false;
        var previous = Lampa.Controller.enabled();
        var back = previous && previous.name || 'settings_component';
        function render() {
            if (closed) return;
            body.empty();
            $('<div></div>').text('Запрос: ' + query).appendTo(body);
            sources.forEach(function (source, i) {
                $('<div></div>').css({fontWeight: 'bold', paddingTop: '0.5em'}).text(source[0]).appendTo(body);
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
        sources.forEach(function (source, index) {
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
                var xhr = new XMLHttpRequest();
                xhr.open('GET', source[1] + encodeURIComponent(query), true);
                xhr.timeout = 12000;
                xhr.onload = function () {
                    var status = 'HTTP ' + xhr.status;
                    if (xhr.status < 200 || xhr.status >= 300) {
                        finish(status); return;
                    }
                    try {
                        finish(status + '\n' + inspect(xhr.responseText || '', query));
                    } catch (e) {
                        finish(status + '\nОшибка HTML: ' + e.message);
                    }
                };
                xhr.onerror = function () { finish('Сетевая ошибка / HTTP 0'); };
                xhr.ontimeout = function () { finish('Тайм-аут'); };
                xhr.onabort = function () { finish('Запрос отменён'); };
                xhr.send();
            } catch (e) { finish('Ошибка JS: ' + e.message); }
        });
    }
    function init() {
        if (window.doramabl_test_t12) return;
        Lampa.SettingsApi.addComponent({
            component: component,
            name: 'Dorama BL TEST',
            icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></svg>'
        });
        ['Вживаясь в роль', 'Deep In', '入戏', 'Влюблённый глупец'].forEach(function (query, i) {
            Lampa.SettingsApi.addParam({
                component: component,
                param: {name: i === 0 ? 'doramabl_test_run' : 'doramabl_test_query_' + i, type: 'button'},
                field: {name: 'Поиск: ' + query, description: version},
                onChange: function () { run(query); }
            });
        });
        window.doramabl_test_t12 = true;
    }
    if (window.Lampa) {
        if (window.appready) init();
        else Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') init();
        });
    }
})();
