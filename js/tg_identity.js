// js/tg_identity.js - تشخیص قطعی آیدی عددی تلگرام و پارامتر دعوت
window.getTelegramUserInfo = function() {
    let id = null;
    let firstName = null;
    let username = null;
    let startParam = null;

    try {
        const tg = window.Telegram?.WebApp;
        if (tg?.initDataUnsafe?.user?.id) {
            id = String(tg.initDataUnsafe.user.id);
            firstName = tg.initDataUnsafe.user.first_name || null;
            username = tg.initDataUnsafe.user.username || null;
        }
        if (tg?.initDataUnsafe?.start_param) {
            startParam = String(tg.initDataUnsafe.start_param);
        }

        // استخراج از raw initData یا URL Hash (#tgWebAppData=...)
        const sources = [
            tg?.initData || "",
            window.location.hash.replace(/^#/, ""),
            window.location.search.replace(/^\?/, "")
        ];

        for (const src of sources) {
            if (!src) continue;
            const p = new URLSearchParams(src);
            if (!startParam && p.get("tgWebAppStartParam")) {
                startParam = p.get("tgWebAppStartParam");
            }
            if (!startParam && p.get("startapp")) {
                startParam = p.get("startapp");
            }
            const rawData = p.get("tgWebAppData") || src;
            const inner = new URLSearchParams(rawData);
            if (!startParam && inner.get("start_param")) {
                startParam = inner.get("start_param");
            }
            const userJson = inner.get("user") || p.get("user");
            if (!id && userJson) {
                const u = JSON.parse(decodeURIComponent(userJson));
                if (u?.id) {
                    id = String(u.id);
                    firstName = u.first_name || firstName;
                    username = u.username || username;
                }
            }
        }
    } catch (e) {}

    return { id, firstName, username, startParam };
};
