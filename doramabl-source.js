(function () {
    'use strict';

    if (window.doramabl_web_v10) return;
    window.doramabl_web_v10 = true;

    var CLASS = 'doramabl-web-balancer';
    var FRAME = 'doramabl-web-frame';
    var keyHandler = null;

    var sites = [
        {
            title: 'MyBLWatch',
            url: 'https://myblwatch.com/'
        },
        {
            title: 'DoramaLand',
            url: 'https://dorama.land/'
        },
        {
            title: 'LakornLand',
            url: 'https://lakorn.land/'
        }
    ];

    function norm(value) {
        return String(value || '')
            .trim()
            .toLowerCase()
            .replace(/ё/g, 'е')
            .replace(/\s+/g, ' ');
    }

    function notify(message) {
        try {
            Lampa.Noty.show(message);
        } catch (e) {}
    }

    function closeWeb() {
        if (keyHandler) {
            document.removeEventListener(
                'keydown',
                keyHandler,
                true
            );

            keyHandler = null;
        }

        var old = document.getElementById(FRAME);

        if (old && old.parentNode) {
            old.parentNode.removeChild(old);
        }
    }

    function showSources() {
        closeWeb();

        Lampa.Select.show({
            title: 'MyBLWatch — источники',

            items: sites,

            onSelect: function (item) {
                try {
                    Lampa.Select.close();
                } catch (e) {}

                setTimeout(function () {
                    openWebsite(item);
                }, 150);
            },

            onBack: function () {
                Lampa.Controller.toggle('content');
            }
        });
    }

    function openWebsite(site) {
        closeWeb();

        var wrap = document.createElement('div');

        wrap.id = FRAME;

        wrap.style.cssText =
            'position:fixed;' +
            'left:0;top:0;right:0;bottom:0;' +
            'z-index:999999;' +
            'background:#101010;' +
            'display:flex;' +
            'flex-direction:column;';

        var bar = document.createElement('div');

        bar.style.cssText =
            'display:flex;' +
            'align-items:center;' +
            'justify-content:space-between;' +
            'padding:10px 18px;' +
            'background:#222;' +
            'color:white;' +
            'font-size:20px;';

        var title = document.createElement('span');

        title.textContent = site.title;

        var close = document.createElement('button');

        close.textContent = '← Назад';

        close.style.cssText =
            'padding:10px 24px;' +
            'font-size:20px;' +
            'background:#444;' +
            'color:white;' +
            'border:2px solid white;' +
            'border-radius:8px;' +
            'cursor:pointer;';

        function back() {
            closeWeb();

            setTimeout(
                showSources,
                100
            );
        }

        close.onclick = back;

        bar.appendChild(title);
        bar.appendChild(close);

        var frame = document.createElement('iframe');

        frame.setAttribute(
            'allow',
            'autoplay; fullscreen; encrypted-media; picture-in-picture'
        );

        frame.setAttribute(
            'allowfullscreen',
            'true'
        );

        frame.style.cssText =
            'width:100%;' +
            'flex:1;' +
            'min-height:0;' +
            'border:0;' +
            'background:#101010;';

        frame.src = site.url;

        wrap.appendChild(bar);
        wrap.appendChild(frame);

        document.body.appendChild(wrap);

        keyHandler = function (e) {
            var code = e.keyCode || e.which;

            if (
                code === 461 ||
                code === 10009 ||
                code === 27 ||
                code === 8
            ) {
                e.preventDefault();
                e.stopPropagation();
                back();
            }
        };

        document.addEventListener(
            'keydown',
            keyHandler,
            true
        );

        setTimeout(function () {
            try {
                close.focus();
            } catch (e) {}
        }, 200);
    }

    function looksLikeBalancerPanel(root) {
        if (!root || !root.offsetParent) {
            return false;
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

        return hits >= 2;
    }

    function injectBalancer() {
        if (document.getElementById(FRAME)) {
            return;
        }

        var roots = document.querySelectorAll(
            '.selectbox,' +
            '.selectbox__content,' +
            '.scroll__body,' +
            '.settings-param__items'
        );

        for (var r = 0; r < roots.length; r++) {

            var root = roots[r];

            if (!looksLikeBalancerPanel(root)) {
                continue;
            }

            if (root.querySelector('.' + CLASS)) {
                continue;
            }

            var candidates = root.querySelectorAll(
                '.selector,' +
                '.selectbox-item,' +
                '.settings-param__item,' +
                'div'
            );

            var sample = null;

            for (
                var i = 0;
                i < candidates.length;
                i++
            ) {
                var name = norm(
                    candidates[i].textContent
                );

                if (
                    name === 'kodik' ||
                    name === 'filmix' ||
                    name === 'hdrezka' ||
                    name === 'cdnvideohub'
                ) {
                    sample = candidates[i];

                    if (
                        String(sample.className)
                            .indexOf('selector') !== -1
                    ) {
                        break;
                    }
                }
            }

            if (!sample || !sample.parentNode) {
                continue;
            }

            var parent = sample.parentNode;

            if (parent.querySelector('.' + CLASS)) {
                continue;
            }

            var row = sample.cloneNode(true);

            row.className =
                String(row.className || '')
                    .replace(
                        /\bselected\b|\bactive\b|\bfocus\b/g,
                        ''
                    ) +
                ' ' + CLASS;

            row.textContent = 'MyBLWatch';

            var busy = false;

            function enter(e) {
                if (e) {
                    try {
                        e.preventDefault();
                        e.stopPropagation();
                    } catch (x) {}
                }

                if (busy) return;

                busy = true;

                try {
                    Lampa.Select.close();
                } catch (x) {}

                setTimeout(function () {
                    busy = false;
                    showSources();
                }, 100);
            }

            row.addEventListener(
                'click',
                enter,
                true
            );

            if (window.jQuery) {
                window.jQuery(row)
                    .off('hover:enter')
                    .on('hover:enter', enter);
            }

            parent.appendChild(row);

            break;
        }
    }

    function start() {
        if (!document.body) {
            setTimeout(start, 100);
            return;
        }

        if (window.doramabl_web_started) {
            return;
        }

        window.doramabl_web_started = true;

        injectBalancer();

        var timer = null;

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

        notify('MyBLWatch V10');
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
