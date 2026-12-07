// js/tg_identity.js - تولید و تشخیص قطعی آیدی عددی بازیکن (تلگرام یا کد عددی اختصاصی)
window.getOrCreateNumericPlayerId = function() {
    let tgId = null;
    let firstName = null;
    let username = null;
    let startParam = null;

    try {
        const tg = window.Telegram?.WebApp;
        if (tg?.initDataUnsafe?.user?.id) {
            tgId = String(tg.initDataUnsafe.user.id);
            firstName = tg.initDataUnsafe.user.first_name || null;
            username = tg.initDataUnsafe.user.username || null;
        }
        if (tg?.initDataUnsafe?.start_param) {
            startParam = String(tg.initDataUnsafe.start_param);
        }

        const sources = [
            tg?.initData || "",
            window.location.hash.replace(/^#/, ""),
            window.location.search.replace(/^\?/, "")
        ];
        for (const src of sources) {
            if (!src) continue;
            const p = new URLSearchParams(src);
            if (!startParam) startParam = p.get("tgWebAppStartParam") || p.get("startapp") || p.get("start");
            const rawData = p.get("tgWebAppData") || src;
            const inner = new URLSearchParams(rawData);
            if (!startParam) startParam = inner.get("start_param");
            const userJson = inner.get("user") || p.get("user");
            if (!tgId && userJson) {
                const u = JSON.parse(decodeURIComponent(userJson));
                if (u?.id) {
                    tgId = String(u.id);
                    firstName = u.first_name || firstName;
                    username = u.username || username;
                }
            }
        }
    } catch (e) {}

    // اگر آیدی تلگرام در دسترس نبود، یک آیدی عددی ۸ رقمی ثابت برای این بازیکن می‌سازیم (بدون کلمه guest)
    let savedNumeric = window.getPermanentInviteId ? window.getPermanentInviteId() : localStorage.getItem("mmo_fixed_uid");
    return {
        numericId: savedNumeric,
        isRealTelegramId: Boolean(tgId),
        firstName,
        username,
        startParam
    };
};
