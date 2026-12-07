// js/referral_ui.js - پنجره دعوت با آیدی عددی اختصاصی و ثبت کد معرف
WorldStrategyGame.prototype.getMyNumericCode = function() {
    return window.getOrCreateNumericPlayerId().numericId;
};

WorldStrategyGame.prototype.getMyReferralLink = function() {
    return `https://t.me/Geo_warbot/play?startapp=ref_${this.getMyNumericCode()}`;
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
    const code = this.getMyNumericCode();
    const text = encodeURIComponent(`🌍 وارد نقشه مشترک ۱۷۷ کشور شو! کشورت رو انتخاب کن و جهان رو فتح کن (کد معرف: ${code}):`);
    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${text}`;
    if (window.Telegram?.WebApp?.openTelegramLink) {
        window.Telegram.WebApp.openTelegramLink(shareUrl);
    } else {
        window.open(shareUrl, "_blank");
    }
};

WorldStrategyGame.prototype.submitManualRefCode = async function() {
    const input = document.getElementById("manual-ref-input");
    if (!input || !this.mmo) return;
    const res = await this.mmo.processIncomingReferral(input.value);
    alert(res.msg);
    if (res.ok) input.value = "";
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
    const myCode = this.getMyNumericCode();
    modal.innerHTML = `
        <div style="background:#0f172a;border:2px solid #10b981;border-radius:14px;padding:16px;max-width:400px;width:100%;color:#f8fafc;text-align:right;box-shadow:0 10px 30px rgba(0,0,0,0.7);">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;border-bottom:1px solid #1e293b;padding-bottom:8px;">
                <strong style="color:#10b981;font-size:1rem;">🎁 دعوت از دوستان (کد شما: ${myCode})</strong>
                <button onclick="document.getElementById('referral-popup-modal').style.display='none'" style="background:#ef4444;color:#fff;border:none;border-radius:6px;padding:4px 10px;font-weight:bold;cursor:pointer;">✕</button>
            </div>
            <div style="background:#064e3b;border:1px solid #10b981;border-radius:8px;padding:9px;margin-bottom:10px;font-size:0.8rem;line-height:1.5;color:#ecfdf5;">
                با دعوت هر دوست از طریق لینک زیر، <strong style="color:#fbbf24;">+5,000M$ بودجه + ۱۰۰ نفت و فولاد</strong> به صورت خودکار به حساب شما واریز می‌شود!
            </div>
            <div style="font-size:0.74rem;color:#94a3b8;margin-bottom:4px;">🔗 لینک دعوت عددی اختصاصی شما:</div>
            <div onclick="game.copyMyReferralLink()" style="background:#1e293b;border:1px dashed #38bdf8;border-radius:8px;padding:9px;font-size:0.74rem;color:#38bdf8;word-break:break-all;margin-bottom:10px;direction:ltr;text-align:left;cursor:pointer;">
                ${link}
            </div>
            <div style="display:flex;gap:8px;margin-bottom:12px;">
                <button onclick="game.shareMyReferralLink()" style="flex:1;background:#10b981;color:#022c22;font-weight:bold;border:none;border-radius:8px;padding:10px;font-size:0.82rem;cursor:pointer;">📤 ارسال در تلگرام</button>
                <button onclick="game.copyMyReferralLink()" style="flex:1;background:#2563eb;color:#fff;font-weight:bold;border:none;border-radius:8px;padding:10px;font-size:0.82rem;cursor:pointer;">📋 کپی لینک</button>
            </div>
            <div style="border-top:1px solid #1e293b;padding-top:10px;">
                <div style="font-size:0.74rem;color:#cbd5e1;margin-bottom:6px;">اگر با لینک وارد نشدید، کد عددی دوستتان را وارد کنید:</div>
                <div style="display:flex;gap:6px;">
                    <input id="manual-ref-input" type="number" placeholder="مثلاً: 59284107" style="flex:1;padding:7px;border-radius:6px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:0.8rem;" />
                    <button onclick="game.submitManualRefCode()" style="background:#f59e0b;color:#000;font-weight:bold;border:none;border-radius:6px;padding:0 12px;cursor:pointer;">ثبت کد</button>
                </div>
            </div>
        </div>
    `;
    modal.style.display = "flex";
};


function ensureTopInviteButton() {
    if (document.getElementById("top-invite-btn")) return;
    const onlineBadge = Array.from(document.querySelectorAll("span, button, div")).find(
        el => el.children.length === 0 && el.textContent && el.textContent.includes("آنلاین")
    );
    const btn = document.createElement("button");
    btn.id = "top-invite-btn";
    btn.className = "spd-btn active";
    btn.innerText = "🎁 دعوت از دوستان";
    btn.style.cssText = "background:#059669;color:#fff;border:1px solid #34d399;border-radius:6px;font-weight:bold;font-size:0.75rem;padding:4px 9px;margin-right:6px;cursor:pointer;z-index:9999;";
    btn.onclick = () => window.game && window.game.openReferralModal();

    if (onlineBadge && onlineBadge.parentElement) {
        onlineBadge.parentElement.insertBefore(btn, onlineBadge.nextSibling);
    } else {
        btn.style.position = "fixed";
        btn.style.top = "44px";
        btn.style.left = "10px";
        document.body.appendChild(btn);
    }
}
window.addEventListener("DOMContentLoaded", () => {
    ensureTopInviteButton();
    setTimeout(ensureTopInviteButton, 1000);
});
