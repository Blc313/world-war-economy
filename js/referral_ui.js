// js/referral_ui.js - پنجره و دکمه اختصاصی دعوت دوستان و کپی لینک
WorldStrategyGame.prototype.getMyReferralLink = function() {
    const uid = this.mmo?.userId || "guest";
    return `https://t.me/Geo_warbot/play?startapp=ref_${uid}`;
};

WorldStrategyGame.prototype.copyMyReferralLink = function() {
    const link = this.getMyReferralLink();
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(() => {
            alert("✅ لینک دعوت اختصاصی کپی شد:\n" + link);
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
        modal.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:999999;display:flex;align-items:center;justify-content:center;padding:16px;";
        document.body.appendChild(modal);
    }
    const link = this.getMyReferralLink();
    modal.innerHTML = `
        <div style="background:#0f172a;border:2px solid #10b981;border-radius:12px;padding:16px;max-width:380px;width:100%;color:#f8fafc;text-align:right;font-family:inherit;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                <strong style="color:#10b981;font-size:1rem;">🎁 دعوت دوستان و دریافت جایزه</strong>
                <button onclick="document.getElementById('referral-popup-modal').style.display='none'" style="background:#ef4444;color:#fff;border:none;border-radius:6px;padding:4px 10px;cursor:pointer;">✕</button>
            </div>
            <p style="font-size:0.8rem;color:#cbd5e1;line-height:1.6;margin-bottom:12px;">
                به ازای هر دوستی که با لینک اختصاصی شما وارد بازی شود، <strong style="color:#fbbf24;">+5,000M$ بودجه + ۱۰۰ نفت و فولاد</strong> (یا ۵۰ چریک برای گروهک‌ها) به صورت خودکار به حساب شما واریز می‌شود!
            </p>
            <div style="background:#1e293b;border:1px solid #334155;border-radius:8px;padding:8px;font-size:0.72rem;color:#38bdf8;word-break:break-all;margin-bottom:12px;direction:ltr;text-align:left;">
                ${link}
            </div>
            <div style="display:flex;gap:8px;">
                <button onclick="game.shareMyReferralLink()" style="flex:1;background:#10b981;color:#022c22;font-weight:bold;border:none;border-radius:8px;padding:10px;cursor:pointer;">📤 ارسال در تلگرام</button>
                <button onclick="game.copyMyReferralLink()" style="flex:1;background:#3b82f6;color:#fff;font-weight:bold;border:none;border-radius:8px;padding:10px;cursor:pointer;">📋 کپی لینک</button>
            </div>
        </div>
    `;
    modal.style.display = "flex";
};

// بازنویسی قطعی تب لیگ و دعوت
WorldStrategyGame.prototype.renderSocialTab = function() {
    const box = document.getElementById("social-panel-content");
    if (!box) return;
    const link = this.getMyReferralLink();
    const topList = this.mmo ? this.mmo.getGlobalOnlineLeaderboard() : [];
    const onlineCount = this.mmo ? Object.keys(this.mmo.onlinePlayers).length : 1;

    const rowsHtml = topList.length === 0
        ? "<div style='padding:8px;color:#94a3b8'>در حال بارگذاری بازیکنان آنلاین...</div>"
        : topList.map((item, idx) => `
            <div class="action-card" style="${item.isMe ? "border-color:#38bdf8;background:#1e3a5f" : ""}">
                <div>
                    <strong>#${idx + 1} ${item.title}</strong>
                    <small>${item.subtitle}</small>
                </div>
                <div style="color:#fbbf24;font-weight:bold">${item.score.toLocaleString()}</div>
            </div>
        `).join("");

    box.innerHTML = `
        <div class="action-card" style="grid-column: 1 / -1; background:#064e3b; border-color:#10b981; flex-direction:column; align-items:stretch; gap:8px;">
            <div>
                <strong>🎁 لینک دعوت اختصاصی شما (+5,000M$ جایزه)</strong>
                <small style="display:block;color:#a7f3d0;margin-top:2px;">👥 بازیکنان آنلاین سرور: ${onlineCount} نفر</small>
            </div>
            <div style="background:#022c22;padding:6px 8px;border-radius:6px;font-size:0.7rem;color:#38bdf8;word-break:break-all;direction:ltr;text-align:left;">${link}</div>
            <div class="mini-btns" style="display:flex;gap:6px;">
                <button class="buy" style="flex:1;padding:7px;" onclick="game.shareMyReferralLink()">📤 ارسال در تلگرام</button>
                <button style="flex:1;padding:7px;" onclick="game.copyMyReferralLink()">📋 کپی لینک</button>
            </div>
        </div>
        ${rowsHtml}
    `;
};
