(function () {
    'use strict';
    if (window.doramabl_v11) return;
    window.doramabl_v11 = true;

    var cls = 'doramabl-v11';
    var movie = {};
    var overlay = null;
    var handler = null;

    function norm(s) {
        return String(s || '').toLowerCase()
            .replace(/ё/g, 'е').trim();
    }

    function getMovie() {
        var a = Lampa.Activity.active() || {};
        return a.card || a.movie ||
            (a.activity && a.activity.card) || {};
    }

    function closeWeb() {
        if (handler) {
            document.removeEventListener('keydown', handler, true);
            handler = null;
        }
        if (overlay) {
            overlay.remove();
            overlay = null;
        }
    }

    function sources() {
        var name = movie.title || movie.name || '';
        var original = movie.original_name ||
            movie.original_title || name;
        var known = norm(name) === 'влюбленный глупец' ||
            norm(original) === 'fool in love';

        var slug = original.toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');

        var items = [
            {
                title: 'MyBLWatch',
                url: 'https://myblwatch.com/series/' +
                    (known ? 'fool-in-love' : slug)
            },
            {
                title: 'DoramaLand',
                url: known
                    ? 'https://dorama.land/vlyublyonnyy-glupec'
                    : 'https://dorama.land/?s=' +
                        encodeURIComponent(name)
            },
            {
                title: 'LakornLand',
                url: 'https://lakorn.land/?s=' +
                    encodeURIComponent(name)
            }
        ];

        Lampa.Select.show({
            title: name || 'MyBLWatch',
            items: items,
            onSelect: function (item) {
                Lampa.Select.close();
                setTimeout(function () {
                    openWeb(item);
                }, 150);
            },
            onBack: function () {
                Lampa.Controller.toggle('content');
            }
        });
    }

    function openWeb(item) {
        closeWeb();

        overlay = document.createElement('div');
        overlay.style.cssText =
            'position:fixed;inset:0;z-index:999999;' +
            'background:#111;display:flex;flex-direction:column';

        var bar = document.createElement('div');
        bar.style.cssText =
            'padding:10px;background:#222;color:white;' +
            'display:flex;align-items:center;gap:20px';

        function button(text, action) {
            var b = document.createElement('button');
            b.textContent = text;
            b.style.cssText =
                'font-size:22px;padding:10px 20px;' +
                'background:#444;color:white;border:1px solid white';
            b.onclick = action;
            bar.appendChild(b);
            return b;
        }

        function back() {
            closeWeb();
            setTimeout(sources, 100);
        }

        var btn = button('Назад', back);

        button('Браузер', function () {
            window.open(item.url, '_blank');
        });

        var title = document.createElement('span');
        title.textContent = item.title;
        bar.appendChild(title);

        var frame = document.createElement('iframe');
        frame.src = item.url;
        frame.style.cssText =
            'width:100%;flex:1;min-height:0;border:0';
        frame.setAttribute('allowfullscreen', 'true');
        frame.setAttribute('allow', 'autoplay; fullscreen');

        overlay.appendChild(bar);
        overlay.appendChild(frame);
        document.body.appendChild(overlay);

        handler = function (e) {
            if ([461, 10009, 27, 8].indexOf(e.keyCode) >= 0) {
                e.preventDefault();
                e.stopPropagation();
                back();
            }
        };

        document.addEventListener('keydown', handler, true);
        btn.focus();
    }

    function inject() {
        if (overlay) return;

        var roots = document.querySelectorAll(
            '.selectbox,.selectbox__content,' +
            '.scroll__body,.settings-param__items'
        );

        for (var r = 0; r < roots.length; r++) {
            var root = roots[r];
            if (!root.offsetParent) continue;
            if (root.querySelector('.' + cls)) continue;

            var text = norm(root.textContent);
            var names = ['kodik','filmix','hdrezka','cdnvideohub'];
            var hits = names.filter(function (n) {
                return text.indexOf(n) >= 0;
            }).length;

            if (hits < 2) continue;

            var rows = root.querySelectorAll(
                '.selector,.selectbox-item,.settings-param__item,div'
            );

            for (var i = 0; i < rows.length; i++) {
                var sample = rows[i];
                if (names.indexOf(norm(sample.textContent)) < 0)
                    continue;

                var parent = sample.parentNode;
                if (parent.querySelector('.' + cls)) break;

                var row = sample.cloneNode(true);
                row.className = String(row.className)
                    .replace(/\bselected\b|\bactive\b|\bfocus\b/g, '') +
                    ' ' + cls;
                row.textContent = 'MyBLWatch';

                var busy = false;

                function enter(e) {
                    if (e) {
                        e.preventDefault();
                        e.stopPropagation();
                    }

                    if (busy) return;
                    busy = true;
                    movie = getMovie();

                    try {
                        Lampa.Select.close();
                    } catch (err) {}

                    setTimeout(function () {
                        busy = false;
                        sources();
                    }, 100);
                }

                row.addEventListener('click', enter, true);

                if (window.jQuery) {
                    window.jQuery(row).on('hover:enter', enter);
                }

                parent.appendChild(row);
                return;
            }
        }
    }

    function start() {
        if (window.doramabl_v11_started) return;
        window.doramabl_v11_started = true;

        inject();

        var timer;
        new MutationObserver(function () {
            clearTimeout(timer);
            timer = setTimeout(inject, 60);
        }).observe(document.body, {
            childList: true,
            subtree: true
        });

        Lampa.Noty.show('MyBLWatch V11');
    }

    if (window.appready) {
        start();
    } else {
        Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') start();
        });
    }
})();
