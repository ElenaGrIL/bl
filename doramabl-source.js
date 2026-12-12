(function () {
    'use strict';

    if (window.doramabl_source_v9) return;
    window.doramabl_source_v9 = true;

    var PANEL = 'doramabl-central-v9';
    var BUTTON = 'doramabl-balancer-v9';

    var state = {
        panel: null,
        handler: null,
        index: 0,
        movie: null
    };

    function norm(v) {
        return String(v || '')
            .trim()
            .toLowerCase()
            .replace(/ё/g, 'е');
    }

    function notify(v) {
        Lampa.Noty.show(v);
    }

    function closePanel() {
        if (state.handler) {
            document.removeEventListener(
                'keydown',
                state.handler,
                true
            );
            state.handler = null;
        }

        var node = document.getElementById(PANEL);

        if (node && node.parentNode) {
            node.parentNode.removeChild(node);
        }

        state.panel = null;
    }

    function playNative(title, url) {
        if (!/^https?:\/\/.+\.(mp4|m3u8|mpd)(\?.*)?$/i.test(url)) {
            notify('Необходима прямая ссылка на видео');
            return;
        }

        closePanel();

        try {
            Lampa.Player.play({
                title: title,
                url: url
            });
        } catch (e) {
            notify('Ошибка запуска видео');
        }
    }

    function showPanel(title, items, back) {
        closePanel();

        state.index = 0;

        var panel = document.createElement('div');

        panel.id = PANEL;

        panel.style.cssText =
            'position:fixed;' +
            'left:32%;right:3%;' +
            'top:17%;bottom:7%;' +
            'z-index:80000;' +
            'background:#202630;' +
            'color:#fff;' +
            'padding:1.2em;' +
            'border-radius:.4em;' +
            'overflow:auto;';

        var head = document.createElement('div');

        head.textContent = title;

        head.style.cssText =
            'font-size:1.4em;' +
            'margin-bottom:1em;';

        panel.appendChild(head);

        var body = document.createElement('div');

        panel.appendChild(body);

        function draw() {
            body.innerHTML = '';

            items.forEach(function (item, index) {
                var row = document.createElement('div');

                row.textContent = item.title;

                row.style.cssText =
                    'padding:.9em;' +
                    'margin:.4em 0;' +
                    'font-size:1.1em;' +
                    'cursor:pointer;' +
                    'border-radius:.4em;' +
                    'background:' +
                    (index === state.index
                        ? '#465367'
                        : '#303946') +
                    ';border:2px solid ' +
                    (index === state.index
                        ? '#fff'
                        : 'transparent');

                row.onclick = function (e) {
                    e.preventDefault();
                    e.stopPropagation();

                    state.index = index;
                    item.action();
                };

                body.appendChild(row);
            });
        }

        function key(e) {
            var code = e.keyCode || e.which;

            if (
                [38,40,13,461,10009,27,8]
                .indexOf(code) === -1
            ) return;

            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();

            if (code === 38) {
                state.index = Math.max(
                    0, state.index - 1
                );
                draw();
            }

            else if (code === 40) {
                state.index = Math.min(
                    items.length - 1,
                    state.index + 1
                );
                draw();
            }

            else if (code === 13) {
                if (items[state.index]) {
                    items[state.index].action();
                }
            }

            else {
                closePanel();

                if (back) back();
            }
        }

        state.handler = key;
        state.panel = panel;

        document.body.appendChild(panel);

        document.addEventListener(
            'keydown',
            key,
            true
        );

        draw();
    }

    function showSources() {
        showPanel('MyBLWatch', [
            {
                title: 'Открыть прямую медиассылку',
                action: function () {
                    var url = window.prompt(
                        'Адрес разрешённого MP4 / HLS видео'
                    );

                    if (url) {
                        playNative('Видео', url);
                    }
                }
            },
            {
                title: 'Назад',
                action: closePanel
            }
        ]);
    }

    function inOnlineMod() {
        var nodes = document.querySelectorAll(
            'div,span'
        );

        for (var i = 0; i < nodes.length; i++) {
            if (
                nodes[i].offsetParent &&
                norm(nodes[i].textContent) ===
                    'онлайн мод'
            ) return true;
        }

        return false;
    }

    function injectBalancer() {
        if (!inOnlineMod()) return;

        var roots = document.querySelectorAll(
            '.selectbox,' +
            '.selectbox__content,' +
            '.scroll__body,' +
            '.settings-param__items'
        );

        for (var r = 0; r < roots.length; r++) {
            var root = roots[r];

            if (!root.offsetParent) continue;

            if (root.querySelector('.' + BUTTON)) {
                continue;
            }

            var value = norm(root.textContent);
            var hits = 0;

            [
                'kodik',
                'filmix',
                'hdrezka',
                'cdnvideohub'
            ].forEach(function (name) {
                if (value.indexOf(name) !== -1) {
                    hits++;
                }
            });

            if (hits < 2) continue;

            var rows = root.querySelectorAll(
                '.selector,' +
                '.selectbox-item,' +
                '.settings-param__item,' +
                'div'
            );

            var sample = null;

            for (var i = 0; i < rows.length; i++) {
                var name = norm(rows[i].textContent);

                if (
                    name === 'kodik' ||
                    name === 'filmix' ||
                    name === 'hdrezka' ||
                    name === 'cdnvideohub'
                ) {
                    sample = rows[i];

                    if (
                        String(sample.className)
                        .indexOf('selector') !== -1
                    ) break;
                }
            }

            if (!sample || !sample.parentNode) {
                continue;
            }

            var row = sample.cloneNode(true);

            row.className =
                String(row.className || '')
                .replace(
                    /\bselected\b|\bactive\b|\bfocus\b/g,
                    ''
                ) + ' ' + BUTTON;

            row.textContent = 'MyBLWatch';

            function enter(e) {
                if (e) {
                    e.preventDefault();
                    e.stopPropagation();
                }

                try {
                    Lampa.Select.close();
                } catch (error) {}

                setTimeout(showSources, 80);
            }

            row.addEventListener(
                'click',
                enter,
                true
            );

            if (window.jQuery) {
                window.jQuery(row).on(
                    'hover:enter',
                    enter
                );
            }

            sample.parentNode.appendChild(row);

            break;
        }
    }

    function start() {
        if (!document.body) {
            setTimeout(start, 100);
            return;
        }

        injectBalancer();

        var timer;

        var observer = new MutationObserver(
            function () {
                clearTimeout(timer);

                timer = setTimeout(
                    injectBalancer,
                    50
                );
            }
        );

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    if (window.appready) {
        start();
    } else {
        Lampa.Listener.follow(
            'app',
            function (e) {
                if (e.type === 'ready') {
                    start();
                }
            }
        );
    }

})();
