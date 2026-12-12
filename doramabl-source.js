function closeCentralPanel() {
    var panel = document.getElementById(
        'doramabl-central-v7'
    );

    if (!panel) return;

    if (panel._key) {
        document.removeEventListener(
            'keydown',
            panel._key,
            true
        );

        panel._key = null;
    }

    if (panel.parentNode) {
        panel.parentNode.removeChild(panel);
    }
}

function playNative(title, media) {
    closeCentralPanel();

    try {
        Lampa.Player.play({
            url: media,
            title: title
        });
    }
    catch (e) {
        notify(
            'Ошибка запуска плеера Lampa'
        );

        if (state.source) {
            showEpisodesCentral(
                state.source
            );
        }
    }
}
