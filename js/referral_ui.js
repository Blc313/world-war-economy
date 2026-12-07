
window.showInvitePopup = function() {
    var uid = localStorage.getItem("mmo_numeric_uid");
    if (!uid || !/^\\d+$/.test(uid)) {
        uid = String(Math.floor(10000000 + Math.random() * 89999999));
        localStorage.setItem("mmo_numeric_uid", uid);
    }
    var link = "https://t.me/Geo_warbot/play?startapp=ref_" + uid;

    var old = document.getElementById("clean-invite-modal");
    if (old) old.remove();

    var wrap = document.createElement("div");
    wrap.id = "clean-invite-modal";
    wrap.style.cssText = "position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.92);z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:16px;";
    wrap.innerHTML = `
        <div style="background:#0f172a;border:2px solid #10b981;border-radius:14px;padding:18px;max-width:390px;width:100%;color:#fff;text-align:right;font-family:inherit;box-shadow:0 15px 40px rgba(0,0,0,0.9);">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;border-bottom:1px solid #1e293b;padding-bottom:8px;">
                <strong style="color:#10b981;font-size:1rem;">🎁 دعوت از دوستان و جایزه</strong>
                <button type="button" onclick="document.getElementById('clean-invite-modal').remove()" style="background:#ef4444;color:#fff;border:none;border-radius:6px;padding:4px 12px;font-weight:bold;font-size:0.9rem;cursor:pointer;">✕</button>
            </div>

            <div style="background:#064e3b;border:1px solid #10b981;border-radius:8px;padding:10px;margin-bottom:12px;font-size:0.82rem;line-height:1.6;color:#ecfdf5;">
                <strong>💎 هدیه ویژه دعوت:</strong><br>
                با دعوت هر دوست از طریق لینک اختصاصی زیر، به محض ورود او به بازی <strong style="color:#fbbf24;">+5,000M$ بودجه نقدی + ۱۰۰ نفت و فولاد</strong> (یا <strong>۵۰ چریک مسلح</strong>) به صورت خودکار به حساب شما واریز می‌شود!
            </div>

            <div style="font-size:0.75rem;color:#94a3b8;margin-bottom:4px;">🔗 لینک دعوت اختصاصی شما (کد: <strong style="color:#fbbf24;">${uid}</strong>):</div>
            <input id="invite-url-field" type="text" readonly value="${link}" onclick="this.select()" style="width:100%;box-sizing:border-box;background:#1e293b;border:1px dashed #38bdf8;border-radius:8px;padding:10px;font-size:0.75rem;color:#38bdf8;margin-bottom:12px;direction:ltr;text-align:left;" />

            <div style="display:flex;gap:8px;margin-bottom:12px;">
                <button type="button" onclick="window.shareInviteTelegram('${link}')" style="flex:1;background:#10b981;color:#022c22;font-weight:bold;border:none;border-radius:8px;padding:11px;font-size:0.85rem;cursor:pointer;">📤 ارسال در تلگرام</button>
                <button type="button" onclick="window.copyInviteField()" style="flex:1;background:#2563eb;color:#fff;font-weight:bold;border:none;border-radius:8px;padding:11px;font-size:0.85rem;cursor:pointer;">📋 کپی لینک</button>
            </div>

            <div style="border-top:1px solid #1e293b;padding-top:10px;">
                <div style="font-size:0.74rem;color:#cbd5e1;margin-bottom:6px;">کد عددی دوستتان را وارد کنید (اگر با لینک وارد نشدید):</div>
                <div style="display:flex;gap:6px;">
                    <input id="manual-code-box" type="number" placeholder="مثلاً: 59284107" style="flex:1;padding:8px;border-radius:6px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:0.82rem;" />
                    <button type="button" onclick="window.applyManualInvite()" style="background:#f59e0b;color:#000;font-weight:bold;border:none;border-radius:6px;padding:0 14px;cursor:pointer;">ثبت</button>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(wrap);
};

window.copyInviteField = function() {
    var inp = document.getElementById("invite-url-field");
    if (!inp) return;
    inp.select();
    inp.setSelectionRange(0, 99999);
    try {
        navigator.clipboard.writeText(inp.value);
        alert("✅ لینک دعوت کپی شد:\n" + inp.value);
    } catch (e) {
        document.execCommand("copy");
        alert("✅ لینک دعوت کپی شد:\n" + inp.value);
    }
};

window.shareInviteTelegram = function(link) {
    var text = encodeURIComponent("🌍 وارد نقشه مشترک ۱۷۷ کشور شو! کشورت رو انتخاب کن و جهان رو فتح کن:");
    var url = "https://t.me/share/url?url=" + encodeURIComponent(link) + "&text=" + text;
    if (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.openTelegramLink) {
        window.Telegram.WebApp.openTelegramLink(url);
    } else {
        window.open(url, "_blank");
    }
};

window.applyManualInvite = async function() {
    var inp = document.getElementById("manual-code-box");
    if (!inp || !inp.value) return alert("لطفاً کد را وارد کنید.");
    if (window.game && window.game.mmo && window.game.mmo.processIncomingReferral) {
        var res = await window.game.mmo.processIncomingReferral(inp.value);
        alert(res.msg);
        if (res.ok) inp.value = "";
    } else {
        alert("لطفاً چند ثانیه صبر کنید تا اتصال به سرور برقرار شود.");
    }
};
