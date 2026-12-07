// js/mmo_hook.js - اتصال صفحه ورود ۱۷۷ کشوری، انتخاب گروهک و همگام‌سازی به بازی اصلی

WorldStrategyGame.prototype.initMMO = async function() {
    if (window.Telegram?.WebApp) {
        window.Telegram.WebApp.ready();
        window.Telegram.WebApp.expand();
    }

    this.mmo = new OnlineWorldEngine(this);
    this.map = new WorldMap(this.countries, (id) => {
        this.inspectedCountryId = id;
        this.updateUI();
    });
    await this.map.init();

    const hasSession = await this.mmo.connectAndCheckSession();
    if (hasSession) {
        document.body.classList.add('game-started');
        document.getElementById('start-modal').style.display = 'none';
        document.getElementById('game-ui').style.display = 'flex';
        this.map.selectedCountryId = this.playerCountryId;
        setTimeout(() => { this.map.refreshStyles(); }, 150);
        this.mmo.startRealtimeSync();
        this.updateUI();
        this.startClock();
        this.logEvent(`🌐 متصل به نقشه مشترک جهانی! خوش آمدید ${this.mmo.userName}`, 'diplomacy');
    } else {
        this.renderMMOCountrySelection();
    }
};

// نمایش لیست کل ۱۷۷ کشور (آزاد برای حکومت / اشغال‌شده برای ورود به عنوان گروهک)
WorldStrategyGame.prototype.renderMMOCountrySelection = function(filterText = '') {
    const box = document.getElementById('country-select-list');
    if (!box) return;
    box.innerHTML = '';

    const rulersByCountry = {};
    for (const uid in this.mmo.onlinePlayers) {
        const p = this.mmo.onlinePlayers[uid];
        if (p.role === 'ruler') rulersByCountry[p.countryId] = p.userName;
    }

    const allIds = Object.keys(this.countries).sort((a, b) => {
        const priority = ['IRN', 'USA', 'RUS', 'CHN', 'DEU', 'SAU', 'TUR', 'IRQ', 'GBR', 'FRA'];
        const ia = priority.indexOf(a), ib = priority.indexOf(b);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return this.countries[a].name.localeCompare(this.countries[b].name);
    });

    const q = filterText.trim().toLowerCase();
    for (const id of allIds) {
        const c = this.countries[id];
        if (q && !c.name.toLowerCase().includes(q) && !id.toLowerCase().includes(q)) continue;

        const takenBy = rulersByCountry[id];
        const btn = document.createElement('button');
        btn.className = 'country-choice-btn';
        btn.style.borderColor = takenBy ? '#f59e0b' : '#10b981';

        if (!takenBy) {
            btn.innerHTML = `
                <span class="flag">${c.flag}</span>
                <div class="info">
                    <strong>${c.name} <span style="color:#10b981;font-size:0.65rem">[آزاد]</span></strong>
                    <small>ورود رایگان به عنوان حاکم رسمی</small>
                </div>
            `;
            btn.onclick = async () => {
                btn.disabled = true;
                const ok = await this.mmo.claimFreeCountry(id);
                if (ok) {
                    this.startGame(id);
                    this.mmo.startRealtimeSync();
                } else {
                    this.renderMMOCountrySelection(filterText);
                }
            };
        } else {
            btn.innerHTML = `
                <span class="flag">🏴</span>
                <div class="info">
                    <strong>${c.name} <span style="color:#fbbf24;font-size:0.65rem">[حاکم: ${takenBy}]</span></strong>
                    <small>ورود به عنوان گروهک / ائتلاف داخلی</small>
                </div>
            `;
            btn.onclick = async () => {
                const fName = prompt(`کشور ${c.name} در اختیار ${takenBy} است.\nنام گروهک یا جنبش خود را وارد کنید:`, `جبهه مقاومت ${this.mmo.userName}`);
                if (fName === null) return;
                btn.disabled = true;
                await this.mmo.joinAsFaction(id, fName);
                this.startGame(id);
                this.mmo.startRealtimeSync();
                this.logEvent(`🏴 گروهک «${fName}» فعالیت مخفی خود را در ${c.name} آغاز کرد!`, 'war');
            };
        }
        box.appendChild(btn);
    }
};

// اجرای عملیات گروهک و رفرش UI
WorldStrategyGame.prototype.runFactionOp = async function(op) {
    if (!this.mmo) return;
    const res = await this.mmo.factionAction(op);
    this.logEvent(res.message, res.takeover ? 'diplomacy' : 'war');
    if (res.takeover) this.map.refreshStyles();
    this.updateUI();
};

// بازنویسی جدول رده‌بندی به صورت آنلاین و زنده بین تمام پلیرها
WorldStrategyGame.prototype.renderSocialTab = function() {
    const box = document.getElementById('social-panel-content');
    if (!box || !this.mmo) return;

    const topList = this.mmo.getGlobalOnlineLeaderboard();
    const rowsHtml = topList.length === 0
        ? '<div style="padding:8px;color:#94a3b8">در حال بارگذاری بازیکنان آنلاین...</div>'
        : topList.map((item, idx) => `
            <div class="action-card" style="${item.isMe ? 'border-color:#38bdf8;background:#1e3a5f' : ''}">
                <div>
                    <strong>#${idx + 1} ${item.title}</strong>
                    <small>${item.subtitle}</small>
                </div>
                <div style="color:#fbbf24;font-weight:bold">${item.score.toLocaleString()}</div>
            </div>
        `).join('');

    const botUser = "YOUR_BOT_USERNAME";
    const inviteLink = `https://t.me/${botUser}?start=ref_${this.mmo.userId}`;
    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(inviteLink)}&text=${encodeURIComponent("🌍 وارد نقشه مشترک ۱۷۷ کشور شو و امپراتوری خودت رو بساز!")}`;

    box.innerHTML = `
        <div class="action-card" style="grid-column: 1 / -1; background:#064e3b; border-color:#10b981;">
            <div>
                <strong>👥 بازیکنان آنلاین سرور: ${Object.keys(this.mmo.onlinePlayers).length} نفر</strong>
                <small>دوستان خود را دعوت کنید تا وارد نقشه مشترک شوند</small>
            </div>
            <div class="mini-btns">
                <button class="buy" onclick="window.Telegram?.WebApp?.openTelegramLink ? window.Telegram.WebApp.openTelegramLink('${shareUrl}') : window.open('${shareUrl}')">📤 دعوت دوست</button>
            </div>
        </div>
        ${rowsHtml}
    `;
};


const _origLogEvent = WorldStrategyGame.prototype.logEvent;
WorldStrategyGame.prototype.logEvent = function(msg, category = "info") {
    _origLogEvent.call(this, msg, category);
    // ارسال رویدادهای مهم (جنگ، اتمی، اتحاد، کودتا) به فید زنده کل سرور
    if (this.mmo && (category === "war" || category === "nuke" || category === "diplomacy")) {
        this.mmo.broadcastGlobalNews(msg, category);
    }
};

const _origStartClock = WorldStrategyGame.prototype.startClock;
WorldStrategyGame.prototype.startClock = function() {
    this.syncGlobalServerClock();
    _origStartClock.call(this);
};
