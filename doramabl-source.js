(function () {
    'use strict';

    if (window.doramabl_source_v8) return;
    window.doramabl_source_v8 = true;

    var PANEL_ID = 'doramabl-central-v8';
    var BUTTON_CLASS = 'doramabl-balancer-v8';

    var TEST_URL =
        'https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';

    var state = {
        panel: null,
        keyHandler: null,
        index: 0,
        observer: null,
        timer: null
    };

    function norm(value) {
        return String(value || '')
            .trim()
            .toLowerCase();
    }

    function notify(message) {
        try {
            Lampa.Noty.show(message);
        } catch (e) {}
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
            ) {
                return true;
            }
        }

        return false;
    }

    function closePanel() {
        if (state.keyHandler) {
            document.removeEventListener(
                'keydown',
                state.keyHandler,
                true
            );

            state.keyHandler = null;
        }

        if (
            state.panel &&
            state.panel.parentNode
        ) {
            state.panel.parentNode.removeChild(
                state.panel
            );
        }

        state.panel = null;

        var old = document.getElementById(PANEL_ID);

        if (old && old.parentNode) {
            old.parentNode.removeChild(old);
        }
    }

    function playNative(title, url) {
        closePanel();

        try {
            Lampa.Player.play({
                title: title,
                url: url
            });
        } catch (e) {
            notify(
                'Ошибка запуска плеера: ' +
                e.message
            );

            showSources();
        }
    }

    function showPanel(title, items, onBack) {
        closePanel();

        state.index = 0;

        var panel = document.createElement('div');

        panel.id = PANEL_ID;

        panel.style.cssText =
            'position:fixed;' +
            'left:30%;' +
            'right:2%;' +
            'top:16%;' +
            'bottom:6%;' +
            'z-index:80000;' +
            'background:#202630;' +
            'color:#fff;' +
            'padding:1.3em;' +
            'box-sizing:border-box;' +
            'overflow:auto;';

        var header = document.createElement('div');

        header.style.cssText =
            'font-size:1.45em;' +
            'margin-bottom:1em;';

        header.textContent = title;

        panel.appendChild(header);

        var body = document.createElement('div');

        panel.appendChild(body);

        function draw() {
            body.innerHTML = '';

            items.forEach(function (item, index) {
                var row = document.createElement('div');

                row.style.cssText =
                    'padding:1em;' +
                    'margin:.4em 0;' +
                    'border-radius:.35em;' +
                    'font-size:1.1em;' +
                    'cursor:pointer;' +
                    'background:' +
                    (
                        index === state.index
                            ? '#465367'
                            : '#303946'
                    ) +
                    ';border:2px solid ' +
                    (
                        index === state.index
                            ? '#ffffff'
                            : 'transparent'
                    );

                row.textContent = item.title;

                row.onclick = function (event) {
                    event.preventDefault();
                    event.stopPropagation();

                    state.index = index;

                    item.action();
                };

                body.appendChild(row);
            });
        }

        function keyHandler(event) {
            var code = event.keyCode || event.which;

            var supported = [
                38, 40, 13, 461, 10009, 27, 8
            ];

            if (supported.indexOf(code) === -1) {
                return;
            }

            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();

            if (code === 38) {
                state.index = Math.max(
                    0,
                    state.index - 1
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

                if (onBack) {
                    onBack();
                }
            }
        }

        state.panel = panel;
        state.keyHandler = keyHandler;

        document.body.appendChild(panel);

        document.addEventListener(
            'keydown',
            keyHandler,
            true
        );

        draw();
    }

    function showSources() {
        showPanel(
            'MyBLWatch',
            [
                {
                    title: 'Тест родного плеера Lampa',
                    action: function () {
                        playNative(
                            'Big Buck Bunny — тест',
                            TEST_URL
                        );
                    }
                },
                {
                    title: 'Назад',
                    action: closePanel
                }
            ]
        );
    }

    function injectBalancer() {
        if (!inOnlineMod()) return;

        var roots = document.querySelectorAll(
            '.selectbox,.selectbox__content'
        );

        for (var r = 0; r < roots.length; r++) {
            var root = roots[r];

            if (!root.offsetParent) continue;

            if (
                root.querySelector(
                    '.' + BUTTON_CLASS
                )
            ) {
                continue;
            }

            var value = norm(root.textContent);

            if (
                value.indexOf('kodik') === -1 ||
                value.indexOf('filmix') === -1
            ) {
                continue;
            }

            var rows = root.querySelectorAll(
                '.selector'
            );

            var sample = null;

            for (var i = 0; i < rows.length; i++) {
                if (
                    norm(rows[i].textContent) ===
                    'kodik'
                ) {
                    sample = rows[i];
                    break;
                }
            }

            if (!sample || !sample.parentNode) {
                continue;
            }

            var row = sample.cloneNode(true);

            row.className =
                String(row.className)
                    .replace(
                        /\bselected\b|\bactive\b|\bfocus\b/g,
                        ''
                    ) +
                ' ' +
                BUTTON_CLASS;

            row.textContent = 'MyBLWatch';

            function enter(event) {
                if (event) {
                    event.preventDefault();
                    event.stopPropagation();
                }

                try {
                    Lampa.Select.close();
                } catch (e) {}

                setTimeout(showSources, 100);
            }

            row.addEventListener(
                'click',
                enter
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

        state.observer = new MutationObserver(
            function () {
                clearTimeout(state.timer);

                state.timer = setTimeout(
                    injectBalancer,
                    80
                );
            }
        );

        state.observer.observe(
            document.body,
            {
                childList: true,
                subtree: true
            }
        );

        notify('MyBLWatch V8 подключён');
    }

    if (window.appready) {
        start();
    } else {
        Lampa.Listener.follow(
            'app',
            function (event) {
                if (event.type === 'ready') {
                    start();
                }
            }
        );
    }
})();
