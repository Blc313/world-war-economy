// js/referral_ui.js - پنجره کامل دعوت از دوستان و جایزه (نسخه تمیز)
window.openInviteFriendsBox = function() {
    try {
        const info = (typeof window.getOrCreateNumericPlayerId === "function")
            ? window.getOrCreateNumericPlayerId()
            : { numericId: localStorage.getItem("mmo_numeric_uid") || String(Math.floor(10000000 + Math.random() * 89999999)) };

        const myCode = info.numericId;
        const link = "https://t.me/Geo_warbot/play?startapp=ref_" + myCode;

        let modal = document.getElementById("referral-popup-modal");
        if (!modal) {
            modal = document.createElement("div");
            modal.id = "referral-popup-modal";
            document.body.appendChild(modal);
        }

        modal.style.cssText = "position:fixed;inset:0;background:rgba(2,6,23,0.9);z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:16px;";
        modal.innerHTML = `
            <div style="background:#0f172a;border:2px solid #10b981;border-radius:14px;padding:16px;max-width:400px;width:100%;color:#f8fafc;text-align:right;box-shadow:0 10px 30px rgba(0,0,0,0.85);">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;border-bottom:1px solid #1e293b;padding-bottom:8px;">
                    <strong style="color:#10b981;font-size:1rem;">🎁 دعوت از دوستان و دریافت جایزه</strong>
                    <button onclick="document.getElementById('referral-popup-modal').style.display='none'" style="background:#ef4444;color:#fff;border:none;border-radius:6px;padding:4px 10px;font-weight:bold;cursor:pointer;">✕</button>
                </div>

                <div style="background:#064e3b;border:1px solid #10b981;border-radius:8px;padding:10px;margin-bottom:10px;font-size:0.82rem;line-height:1.6;color:#ecfdf5;">
                    <strong>💎 هدیه دعوت از دوستان:</strong><br>
                    به ازای هر دوستی که با لینک اختصاصی شما وارد بازی شود، <strong style="color:#fbbf24;">+5,000M$ بودجه نقدی + ۱۰۰ نفت و فولاد</strong> (یا <strong>۵۰ چریک مسلح</strong> برای گروهک‌ها) به صورت خودکار به حساب شما واریز می‌شود!
                </div>

                <div style="font-size:0.75rem;color:#94a3b8;margin-bottom:4px;">🔗 لینک دعوت اختصاصی شما (کد معرف: <strong style="color:#fbbf24;">${myCode}</strong>):</div>
                <div id="ref-link-box" onclick="window.copyInviteLinkNow()" style="background:#1e293b;border:1px dashed #38bdf8;border-radius:8px;padding:10px;font-size:0.75rem;color:#38bdf8;word-break:break-all;margin-bottom:12px;direction:ltr;text-align:left;cursor:pointer;">
                    ${link}
                </div>

                <div style="display:flex;gap:8px;margin-bottom:12px;">
                    <button onclick="window.shareInviteLinkNow()" style="flex:1;background:#10b981;color:#022c22;font-weight:bold;border:none;border-radius:8px;padding:10px;font-size:0.84rem;cursor:pointer;">📤 ارسال در تلگرام</button>
                    <button onclick="window.copyInviteLinkNow()" style="flex:1;background:#2563eb;color:#fff;font-weight:bold;border:none;border-radius:8px;padding:10px;font-size:0.84rem;cursor:pointer;">📋 کپی لینک</button>
                </div>

                <div style="border-top:1px solid #1e293b;padding-top:10px;">
                    <div style="font-size:0.74rem;color:#cbd5e1;margin-bottom:6px;">یا کد عددی دوستتان را اینجا وارد کنید:</div>
                    <div style="display:flex;gap:6px;">
                        <input id="manual-ref-input" type="number" placeholder="مثلاً: 59284107" style="flex:1;padding:7px;border-radius:6px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:0.8rem;" />
                        <button onclick="window.submitManualInviteCode()" style="background:#f59e0b;color:#000;font-weight:bold;border:none;border-radius:6px;padding:0 12px;cursor:pointer;">ثبت کد</button>
                    </div>
                </div>
            </div>
        `;
    } catch (err) {
        alert("خطا در باز کردن پنجره دعوت: " + err.message);
    }
};

if (typeof WorldStrategyGame !== "undefined") {
    WorldStrategyGame.prototype.openReferralModal = window.openInviteFriendsBox;
}

window.copyInviteLinkNow = function() {
    const box = document.getElementById("ref-link-box");
    const link = box ? box.innerText.trim() : "";
    if (!link) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(() => {
            alert("✅ لینک دعوت کپی شد:\n" + link);
        }).catch(() => {
            prompt("لینک دعوت شما (کپی کنید):", link);
        });
    } else {
        prompt("لینک دعوت شما (کپی کنید):", link);
    }
};

window.shareInviteLinkNow = function() {
    const box = document.getElementById("ref-link-box");
    const link = box ? box.innerText.trim() : "";
    const text = encodeURIComponent("🌍 وارد نقشه مشترک ۱۷۷ کشور شو! کشورت رو انتخاب کن و جهان رو فتح کن:");
    const shareUrl = "https://t.me/share/url?url=" + encodeURIComponent(link) + "&text=" + text;
    if (window.Telegram?.WebApp?.openTelegramLink) {
        window.Telegram.WebApp.openTelegramLink(shareUrl);
    } else {
        window.open(shareUrl, "_blank");
    }
};

window.submitManualInviteCode = async function() {
    const input = document.getElementById("manual-ref-input");
    if (!input || !window.game?.mmo) return;
    const res = await window.game.mmo.processIncomingReferral(input.value);
    alert(res.msg);
    if (res.ok) input.value = "";
};
