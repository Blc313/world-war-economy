// js/referral_ui.js - بخش اختصاصی دعوت از دوستان در نوار اصلی بازی
WorldStrategyGame.prototype.getMyReferralLink = function() {
    const numId = (typeof getTelegramNumericId === "function" ? getTelegramNumericId() : null) 
        || this.mmo?.numericId 
        || (this.mmo?.userId ? this.mmo.userId.replace("tg_", "") : "guest");
    return `https://t.me/Geo_warbot/play?startapp=ref_${numId}`;
};

WorldStrategyGame.prototype.copyMyReferralLink = function() {
    const link = this.getMyReferralLink();
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(() => {
            alert("✅ لینک دعوت اختصاصی شما کپی شد:\n" + link);
        }).catch(() => {
            prompt("لینک دعوت اختصاصی شما (کپی کنید):", link);
        });
    } else {
        prompt("لینک دعوت اختصاصی شما (کپی کنید):", link);
    }
};

WorldStrategyGame.prototype.shareMyReferralLink = function() {
    const link = this.getMyReferralLink();
    const text = encodeURIComponent("🌍 وارد نقشه مشترک ۱۷۷ کشور شو! کشورت رو انتخاب کن، ارتش بساز و جهان رو فتح کن:");
    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${text}`;
    if (window.Telegram?.WebApp?.openTelegramLink) {
        window.Telegram.WebApp.openTelegramLink(shareUrl);
    } else {
        window.open(shareUrl, "_blank");
    }
};

WorldStrategyGame.prototype.openReferralModal = function() {
    let modal = document.getElementById("referral-popup-modal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "referral-popup-modal";
        modal.style.cssText = "position:fixed;inset:0;background:rgba(2,6,23,0.88);z-index:999999;display:flex;align-items:center;justify-content:center;padding:16px;";
        document.body.appendChild(modal);
    }
    const link = this.getMyReferralLink();
    const onlineCount = this.mmo ? Object.keys(this.mmo.onlinePlayers).length : 1;
    modal.innerHTML = `
        <div style="background:#0f172a;border:2px solid #10b981;border-radius:14px;padding:18px;max-width:400px;width:100%;color:#f8fafc;text-align:right;box-shadow:0 10px 30px rgba(0,0,0,0.7);">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;border-bottom:1px solid #1e293b;padding-bottom:8px;">
                <strong style="color:#10b981;font-size:1.05rem;">🎁 دعوت از دوستان و دریافت هدیه</strong>
                <button onclick="document.getElementById('referral-popup-modal').style.display='none'" style="background:#ef4444;color:#fff;border:none;border-radius:6px;padding:4px 10px;font-weight:bold;cursor:pointer;">✕</button>
            </div>
            <div style="background:#064e3b;border:1px solid #10b981;border-radius:8px;padding:10px;margin-bottom:12px;font-size:0.82rem;line-height:1.6;color:#ecfdf5;">
                <strong>💎 هدیه ویژه دعوت:</strong><br>
                با دعوت هر دوست به بازی از طریق لینک اختصاصی زیر، به محض ورود او به نقشه جهان، <strong style="color:#fbbf24;">+5,000M$ بودجه نقدی + ۱۰۰ نفت و فولاد</strong> (یا <strong>۵۰ چریک مسلح</strong> برای گروهک‌ها) به صورت خودکار به خزانه شما واریز می‌شود!
            </div>
            <div style="font-size:0.75rem;color:#94a3b8;margin-bottom:4px;">🔗 لینک دعوت اختصاصی شما (کلیک یا کپی کنید):</div>
            <div onclick="game.copyMyReferralLink()" style="background:#1e293b;border:1px dashed #38bdf8;border-radius:8px;padding:10px;font-size:0.75rem;color:#38bdf8;word-break:break-all;margin-bottom:14px;direction:ltr;text-align:left;cursor:pointer;">
                ${link}
            </div>
            <div style="display:flex;gap:8px;">
                <button onclick="game.shareMyReferralLink()" style="flex:1;background:#10b981;color:#022c22;font-weight:bold;border:none;border-radius:8px;padding:11px;font-size:0.85rem;cursor:pointer;">📤 ارسال در تلگرام</button>
                <button onclick="game.copyMyReferralLink()" style="flex:1;background:#2563eb;color:#fff;font-weight:bold;border:none;border-radius:8px;padding:11px;font-size:0.85rem;cursor:pointer;">📋 کپی لینک</button>
            </div>
            <div style="margin-top:10px;text-align:center;font-size:0.72rem;color:#64748b;">
                👥 بازیکنان آنلاین فعلی در نقشه: ${onlineCount} نفر
            </div>
        </div>
    `;
    modal.style.display = "flex";
};
