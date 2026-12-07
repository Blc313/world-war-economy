// js/main.js - تایمر واقعی (1 دقیقه = 1 روز)، صف ساخت‌وساز زمان‌بر و ذخیره دائمی بازی

class WorldStrategyGame {
    constructor() {
        this.countries = JSON.parse(JSON.stringify(COUNTRIES_DATA));
        this.economy = new EconomyEngine(this.countries);
        this.military = new MilitaryEngine(this.countries);
        this.playerCountryId = null;
        this.inspectedCountryId = null;
        this.currentDate = new Date(GAME_CONFIG.startingDate);
        this.buildQueue = []; // صف پروژه‌های در حال ساخت
        this.newsHistory = []; // آرشیو اخبار ذخیره شده
        this.gameSpeed = 1; // 0 = توقف، 1 = عادی (60 ثانیه)، 3 = سریع (20 ثانیه)
        this.secondsLeftInDay = GAME_CONFIG.baseTickSeconds;
        this.secondTimer = null;
        this.lastMarketSnapshot = { ...GAME_CONFIG.basePrices };
    }

    // شناسایی کلید ذخیره (آماده اتصال مستقیم به آیدی تلگرام در آینده)
    getSaveKey() {
        const tgUser = window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
        return tgUser ? `world_war_save_tg_${tgUser}` : 'world_war_save_local_v1';
    }

    async init() {
        this.map = new WorldMap(this.countries, (id) => {
            this.inspectedCountryId = id;
            this.updateUI();
        });
        await this.map.init();

        // بررسی وجود بازی ذخیره شده قبلی
        const saved = this.loadGame();
        if (saved) {
            document.getElementById('start-modal').style.display = 'none';
            document.getElementById('game-ui').style.display = 'flex';
            this.map.selectedCountryId = this.playerCountryId;
            setTimeout(() => { this.map.refreshStyles(); }, 150);
            this.renderSavedNews();
            this.updateUI();
            this.startClock();
        } else {
            this.renderCountrySelection();
        }
    }

    // ذخیره کامل وضعیت جهان، نقشه، پروژه‌ها و اخبار
    saveGame() {
        if (!this.playerCountryId) return;
        const payload = {
            playerCountryId: this.playerCountryId,
            currentDate: this.currentDate.toISOString(),
            countries: this.countries,
            marketPrices: this.economy.marketPrices,
            buildQueue: this.buildQueue,
            newsHistory: this.newsHistory.slice(0, 40)
        };
        try {
            localStorage.setItem(this.getSaveKey(), JSON.stringify(payload));
        } catch (e) {
            console.warn("خطا در ذخیره‌سازی:", e);
        }
    }

    // بازیابی بازی ذخیره‌شده
    loadGame() {
        try {
            const raw = localStorage.getItem(this.getSaveKey());
            if (!raw) return false;
            const data = JSON.parse(raw);
            if (!data.playerCountryId || !data.countries) return false;

            this.playerCountryId = data.playerCountryId;
            this.inspectedCountryId = data.playerCountryId;
            this.currentDate = new Date(data.currentDate);
            Object.assign(this.countries, data.countries);
            if (data.marketPrices) this.economy.marketPrices = data.marketPrices;
            this.buildQueue = data.buildQueue || [];
            this.newsHistory = data.newsHistory || [];
            return true;
        } catch (e) {
            return false;
        }
    }

    // ریست کامل بازی و انتخاب کشور جدید
    resetGame() {
        if (confirm("آیا مطمئن هستید؟ تمام پیشرفت و قلمروهای فعلی پاک شده و بازی از نو شروع می‌شود.")) {
            localStorage.removeItem(this.getSaveKey());
            location.reload();
        }
    }

    renderCountrySelection() {
        const listContainer = document.getElementById('country-select-list');
        listContainer.innerHTML = '';
        const mainPowers = ['IRN', 'USA', 'RUS', 'CHN', 'DEU', 'SAU', 'TUR', 'IRQ'];

        for (const id of mainPowers) {
            const c = this.countries[id];
            if (!c) continue;
            const btn = document.createElement('button');
            btn.className = 'country-choice-btn';
            btn.innerHTML = `
                <span class="flag">${c.flag}</span>
                <div class="info">
                    <strong>${c.name}</strong>
                    <small>خزانه: ${c.money}M$ | وسعت: ${c.area}K km²</small>
                </div>
            `;
            btn.onclick = () => this.startGame(id);
            listContainer.appendChild(btn);
        }
    }

    startGame(countryId) {
        this.playerCountryId = countryId;
        this.inspectedCountryId = countryId;
        document.getElementById('start-modal').style.display = 'none';
        document.getElementById('game-ui').style.display = 'flex';

        this.map.selectedCountryId = countryId;
        setTimeout(() => { this.map.refreshStyles(); }, 150);
        this.logEvent(`فرماندهی ${this.countries[countryId].flag} ${this.countries[countryId].name} آغاز شد. بازی به صورت خودکار ذخیره می‌شود.`, 'diplomacy');
        this.saveGame();
        this.updateUI();
        this.startClock();
    }

    // تایمر ثانیه‌شمار زنده (1 دقیقه = 1 روز در سرعت عادی)
    startClock() {
        if (this.secondTimer) clearInterval(this.secondTimer);
        this.secondTimer = setInterval(() => {
            if (this.gameSpeed === 0) return;

            this.secondsLeftInDay -= this.gameSpeed;
            if (this.secondsLeftInDay <= 0) {
                this.secondsLeftInDay = GAME_CONFIG.baseTickSeconds;
                this.tickDay();
            }
            const timerEl = document.getElementById('day-countdown');
            if (timerEl) timerEl.innerText = `${Math.max(0, Math.ceil(this.secondsLeftInDay / this.gameSpeed))}s`;
        }, 1000);
    }

    setSpeed(speed) {
        this.gameSpeed = speed;
        document.querySelectorAll('.spd-btn').forEach(b => b.classList.remove('active'));
        document.getElementById(`spd-${speed}`).classList.add('active');
    }

    // پایان هر روز بازی (هر 1 دقیقه در سرعت عادی)
    tickDay() {
        this.currentDate.setDate(this.currentDate.getDate() + 1);
        this.economy.processDailyEconomy();
        this.military.processDailyMaintenance();
        this.processBuildQueue();
        this.checkEconomicNews();
        this.processGlobalAI();
        this.saveGame();
        this.updateUI();
    }

    // پیشرفت روزانه پروژه‌های در حال ساخت بازیکن
    processBuildQueue() {
        const p = this.countries[this.playerCountryId];
        const remaining = [];

        for (const item of this.buildQueue) {
            item.daysLeft -= 1;
            if (item.daysLeft <= 0) {
                if (item.category === 'infra') {
                    p.production[item.resource] += item.bonus;
                    this.logEvent(`✅ تکمیل پروژه: ${item.title} به بهره‌برداری رسید! (+${item.bonus} تولید روزانه)`, 'economy');
                } else if (item.category === 'unit') {
                    p.military[item.subType] += item.amount;
                    this.logEvent(`✅ تحویل تسلیحات: ${item.title} به ارتش ملحق شد!`, item.subType === 'nuclear' ? 'nuke' : 'war');
                }
            } else {
                remaining.push(item);
            }
        }
        this.buildQueue = remaining;
    }

    checkEconomicNews() {
        const resNames = { oil: "نفت خام", gas: "گاز طبیعی", electricity: "برق", steel: "فولاد", uranium: "اورانیوم", food: "مواد غذایی" };
        for (const res in this.economy.marketPrices) {
            const current = this.economy.marketPrices[res];
            const prev = this.lastMarketSnapshot[res];
            const changePct = ((current - prev) / prev) * 100;

            if (changePct >= 10) {
                this.logEvent(`📈 شوک اقتصادی: قیمت جهانی ${resNames[res]} به ${current}$ جهش کرد!`, 'economy');
                this.lastMarketSnapshot[res] = current;
            } else if (changePct <= -10) {
                this.logEvent(`📉 سقوط بازار: قیمت جهانی ${resNames[res]} به ${current}$ کاهش یافت.`, 'economy');
                this.lastMarketSnapshot[res] = current;
            }
        }
    }

    // هوش مصنوعی با ریتم متعادل برای بازی بلندمدت
    processGlobalAI() {
        const allIds = Object.keys(this.countries);
        const playerEmpireCount = allIds.filter(id => this.countries[id].ownerId === this.playerCountryId).length;
        let mapNeedsRefresh = false;

        for (const id of allIds) {
            if (id === this.playerCountryId) continue;
            const ai = this.countries[id];
            if (ai.ownerId !== id) continue;
            const aiCleanName = ai.name.split(" (")[0];

            for (const res of ['food', 'electricity', 'oil', 'steel']) {
                if (ai.resources[res] < 35 && ai.money > 1500) {
                    this.economy.buyResource(id, res, 20);
                }
            }

            if (Math.random() < 0.08 && ai.money > 3500) {
                if (ai.production.food < ai.consumption.food) {
                    this.economy.startInfrastructureProject(id, 'farmComplex', null);
                } else if (ai.production.steel < 25) {
                    this.economy.startInfrastructureProject(id, 'steelFactory', null);
                } else {
                    const units = ['militia', 'infantry', 'apc', 'tank', 'airforce'];
                    const pick = units[Math.floor(Math.random() * units.length)];
                    this.military.recruitUnit(id, pick, 2, null);
                }
            }

            if (Math.random() < 0.008 && ai.allies.length < 4) {
                const partnerId = allIds[Math.floor(Math.random() * allIds.length)];
                const partner = this.countries[partnerId];
                if (partner && partnerId !== id && partnerId !== this.playerCountryId && partner.ownerId === partnerId && !ai.allies.includes(partnerId)) {
                    ai.allies.push(partnerId);
                    partner.allies.push(id);
                    this.logEvent(`🤝 پیمان نظامی: ${aiCleanName} و ${partner.name.split(" (")[0]} متحد شدند.`, 'diplomacy');
                }
            }

            if (Math.random() < 0.006) {
                const targetId = allIds[Math.floor(Math.random() * allIds.length)];
                const target = this.countries[targetId];
                if (target && targetId !== id && !ai.allies.includes(targetId) && !target.sanctionedBy.includes(id)) {
                    target.sanctionedBy.push(id);
                    this.logEvent(`🚫 تحریم اقتصادی: ${aiCleanName} کشور ${target.name.split(" (")[0]} را تحریم کرد!`, 'diplomacy');
                }
            }

            if (playerEmpireCount >= 4 && Math.random() < 0.015) {
                const player = this.countries[this.playerCountryId];
                if (!ai.allies.includes(this.playerCountryId) && !player.sanctionedBy.includes(id)) {
                    player.sanctionedBy.push(id);
                    this.logEvent(`🚨 ائتلاف جهانی: ${aiCleanName} در واکنش به فتوحات شما، جبهه تحریم تشکیل داد!`, 'war');
                }
            }

            if (Math.random() < 0.008) {
                const targetId = allIds[Math.floor(Math.random() * allIds.length)];
                const target = this.countries[targetId];
                if (target && targetId !== id && !ai.allies.includes(targetId) && target.ownerId !== id) {
                    const targetCleanName = target.name.split(" (")[0];
                    const myPow = this.military.calculateBasePower(id, 'attack');
                    const tarPow = this.military.calculateBasePower(targetId, 'defense');
                    if (myPow > tarPow * 1.15) {
                        this.logEvent(`⚔️ آغاز جنگ: ارتش ${aiCleanName} به ${targetCleanName} حمله کرد!`, 'war');
                        const warRes = this.military.attackCountry(id, targetId);
                        if (warRes.success) {
                            this.logEvent(warRes.message, 'war');
                            mapNeedsRefresh = true;
                        }
                    }
                }
            }
        }

        if (mapNeedsRefresh) this.map.refreshStyles();
    }

    switchTab(tabName) {
        document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
        document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
        document.getElementById(`tab-${tabName}`).classList.add('active');
        document.getElementById(`btn-tab-${tabName}`).classList.add('active');
    }

    changeTax(delta) {
        const p = this.countries[this.playerCountryId];
        p.taxRate = Math.max(0.05, Math.min(0.50, Number((p.taxRate + delta).toFixed(2))));
        this.saveGame();
        this.updateUI();
    }

    trade(action, resource, amount) {
        const res = action === 'buy'
            ? this.economy.buyResource(this.playerCountryId, resource, amount)
            : this.economy.sellResource(this.playerCountryId, resource, amount);
        this.logEvent(res.message, 'economy');
        this.saveGame();
        this.updateUI();
    }

    build(type) {
        const res = this.economy.startInfrastructureProject(this.playerCountryId, type, this.buildQueue);
        this.logEvent(res.message, 'economy');
        this.saveGame();
        this.updateUI();
    }

    recruit(unitType, amount) {
        const res = this.military.recruitUnit(this.playerCountryId, unitType, amount, this.buildQueue);
        this.logEvent(res.message, unitType === 'nuclear' ? 'nuke' : 'war');
        this.saveGame();
        this.updateUI();
    }

    attackTarget() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.attackCountry(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message, 'war');
        this.map.refreshStyles();
        this.saveGame();
        this.updateUI();
    }

    nukeTarget() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.launchNuclearStrike(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message, 'nuke');
        this.map.refreshStyles();
        this.saveGame();
        this.updateUI();
    }

    toggleAlliance() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.toggleAlliance(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message, 'diplomacy');
        this.saveGame();
        this.updateUI();
    }

    toggleSanction() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.toggleSanction(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message, 'diplomacy');
        this.saveGame();
        this.updateUI();
    }

    logEvent(msg, category = 'info') {
        const dateStr = this.currentDate.toLocaleDateString('fa-IR');
        this.newsHistory.unshift({ dateStr, msg, category });
        if (this.newsHistory.length > 45) this.newsHistory.pop();
        this.renderSavedNews();
    }

    renderSavedNews() {
        const colors = { war: '#ef4444', nuke: '#f59e0b', diplomacy: '#10b981', economy: '#38bdf8', info: '#94a3b8' };
        const logBox = document.getElementById('event-log');
        if (!logBox) return;
        logBox.innerHTML = '';

        for (const itemData of this.newsHistory) {
            const borderColor = colors[itemData.category] || colors.info;
            const item = document.createElement('div');
            item.className = 'log-item';
            item.style.borderRight = `4px solid ${borderColor}`;
            item.innerHTML = `<span style="color:#94a3b8;font-size:0.65rem">[${itemData.dateStr}]</span> ${itemData.msg}`;
            logBox.appendChild(item);
        }
    }

    updateUI() {
        if (!this.playerCountryId) return;
        const p = this.countries[this.playerCountryId];

        const allCountries = Object.values(this.countries);
        const ownedCountries = allCountries.filter(c => c.ownerId === this.playerCountryId);
        const totalArea = ownedCountries.reduce((sum, c) => sum + (c.area || 100), 0);

        document.getElementById('player-name').innerText = `${p.flag} ${p.name}`;
        document.getElementById('game-date').innerText = this.currentDate.toLocaleDateString('fa-IR');
        document.getElementById('stat-territory').innerText = `${ownedCountries.length}/${allCountries.length}`;
        document.getElementById('stat-area').innerText = `${(totalArea / 1000).toFixed(2)}M km²`;
        document.getElementById('stat-money').innerText = `${Math.round(p.money).toLocaleString()}M$`;
        document.getElementById('stat-stability').innerText = `${Math.round(p.stability)}%`;
        document.getElementById('stat-tax').innerText = `${Math.round(p.taxRate * 100)}%`;

        for (const res of ['oil', 'gas', 'electricity', 'steel', 'uranium', 'food']) {
            const net = p.production[res] - p.consumption[res];
            const sign = net >= 0 ? `+${net}` : `${net}`;
            document.getElementById(`res-${res}`).innerText = `${Math.round(p.resources[res])} (${sign})`;
            document.getElementById(`price-${res}`).innerText = `${this.economy.marketPrices[res]}$`;
        }

        for (const u of ['militia', 'infantry', 'apc', 'tank', 'airforce', 'nuclear']) {
            document.getElementById(`unit-${u}`).innerText = p.military[u] || 0;
        }
        document.getElementById('player-power').innerText = this.military.calculateBasePower(this.playerCountryId, 'attack');

        // به‌روزرسانی تب پروژه‌های در حال اجرا
        document.getElementById('queue-count').innerText = this.buildQueue.length;
        const queueBox = document.getElementById('build-queue-list');
        if (queueBox) {
            if (this.buildQueue.length === 0) {
                queueBox.innerHTML = '<div style="color:#94a3b8;font-size:0.74rem;padding:8px">هیچ پروژه یا نیرویی در صف ساخت نیست.</div>';
            } else {
                queueBox.innerHTML = this.buildQueue.map(q => {
                    const pct = Math.round(((q.totalDays - q.daysLeft) / q.totalDays) * 100);
                    return `
                        <div class="action-card" style="flex-direction:column;align-items:stretch">
                            <div style="display:flex;justify-content:space-between">
                                <strong>${q.title}</strong>
                                <span style="color:#38bdf8">⏳ ${q.daysLeft} روز مانده</span>
                            </div>
                            <div style="background:#0f172a;height:5px;border-radius:3px;margin-top:4px;overflow:hidden">
                                <div style="background:#10b981;width:${pct}%;height:100%"></div>
                            </div>
                        </div>
                    `;
                }).join('');
            }
        }

        const target = this.countries[this.inspectedCountryId];
        if (target) {
            document.getElementById('target-title').innerText = `${target.flag} ${target.name}`;
            document.getElementById('target-pop').innerText = `${(target.population / 1000000).toFixed(1)}M`;
            document.getElementById('target-area').innerText = `${target.area || 100}K km²`;
            document.getElementById('target-money').innerText = `${Math.round(target.money).toLocaleString()}M$`;
            document.getElementById('target-def').innerText = this.military.calculateBasePower(target.id, 'defense');
            document.getElementById('target-allies-count').innerText = `${target.allies.length} متحد`;
            document.getElementById('target-units-summary').innerText =
                `✈️${target.military.airforce} | 🛡️${target.military.tank} | 🚐${target.military.apc} | 🔫${target.military.infantry}`;

            const isOther = (target.id !== this.playerCountryId && t
cat << 'EOF' > js/main.js
// js/main.js - تایمر واقعی (1 دقیقه = 1 روز)، صف ساخت‌وساز زمان‌بر و ذخیره دائمی بازی

class WorldStrategyGame {
    constructor() {
        this.countries = JSON.parse(JSON.stringify(COUNTRIES_DATA));
        this.economy = new EconomyEngine(this.countries);
        this.military = new MilitaryEngine(this.countries);
        this.playerCountryId = null;
        this.inspectedCountryId = null;
        this.currentDate = new Date(GAME_CONFIG.startingDate);
        this.buildQueue = []; // صف پروژه‌های در حال ساخت
        this.newsHistory = []; // آرشیو اخبار ذخیره شده
        this.gameSpeed = 1; // 0 = توقف، 1 = عادی (60 ثانیه)، 3 = سریع (20 ثانیه)
        this.secondsLeftInDay = GAME_CONFIG.baseTickSeconds;
        this.secondTimer = null;
        this.lastMarketSnapshot = { ...GAME_CONFIG.basePrices };
    }

    // شناسایی کلید ذخیره (آماده اتصال مستقیم به آیدی تلگرام در آینده)
    getSaveKey() {
        const tgUser = window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
        return tgUser ? `world_war_save_tg_${tgUser}` : 'world_war_save_local_v1';
    }

    async init() {
        this.map = new WorldMap(this.countries, (id) => {
            this.inspectedCountryId = id;
            this.updateUI();
        });
        await this.map.init();

        // بررسی وجود بازی ذخیره شده قبلی
        const saved = this.loadGame();
        if (saved) {
            document.getElementById('start-modal').style.display = 'none';
            document.getElementById('game-ui').style.display = 'flex';
            this.map.selectedCountryId = this.playerCountryId;
            setTimeout(() => { this.map.refreshStyles(); }, 150);
            this.renderSavedNews();
            this.updateUI();
            this.startClock();
        } else {
            this.renderCountrySelection();
        }
    }

    // ذخیره کامل وضعیت جهان، نقشه، پروژه‌ها و اخبار
    saveGame() {
        if (!this.playerCountryId) return;
        const payload = {
            playerCountryId: this.playerCountryId,
            currentDate: this.currentDate.toISOString(),
            countries: this.countries,
            marketPrices: this.economy.marketPrices,
            buildQueue: this.buildQueue,
            newsHistory: this.newsHistory.slice(0, 40)
        };
        try {
            localStorage.setItem(this.getSaveKey(), JSON.stringify(payload));
        } catch (e) {
            console.warn("خطا در ذخیره‌سازی:", e);
        }
    }

    // بازیابی بازی ذخیره‌شده
    loadGame() {
        try {
            const raw = localStorage.getItem(this.getSaveKey());
            if (!raw) return false;
            const data = JSON.parse(raw);
            if (!data.playerCountryId || !data.countries) return false;

            this.playerCountryId = data.playerCountryId;
            this.inspectedCountryId = data.playerCountryId;
            this.currentDate = new Date(data.currentDate);
            Object.assign(this.countries, data.countries);
            if (data.marketPrices) this.economy.marketPrices = data.marketPrices;
            this.buildQueue = data.buildQueue || [];
            this.newsHistory = data.newsHistory || [];
            return true;
        } catch (e) {
            return false;
        }
    }

    // ریست کامل بازی و انتخاب کشور جدید
    resetGame() {
        if (confirm("آیا مطمئن هستید؟ تمام پیشرفت و قلمروهای فعلی پاک شده و بازی از نو شروع می‌شود.")) {
            localStorage.removeItem(this.getSaveKey());
            location.reload();
        }
    }

    renderCountrySelection() {
        const listContainer = document.getElementById('country-select-list');
        listContainer.innerHTML = '';
        const mainPowers = ['IRN', 'USA', 'RUS', 'CHN', 'DEU', 'SAU', 'TUR', 'IRQ'];

        for (const id of mainPowers) {
            const c = this.countries[id];
            if (!c) continue;
            const btn = document.createElement('button');
            btn.className = 'country-choice-btn';
            btn.innerHTML = `
                <span class="flag">${c.flag}</span>
                <div class="info">
                    <strong>${c.name}</strong>
                    <small>خزانه: ${c.money}M$ | وسعت: ${c.area}K km²</small>
                </div>
            `;
            btn.onclick = () => this.startGame(id);
            listContainer.appendChild(btn);
        }
    }

    startGame(countryId) {
        this.playerCountryId = countryId;
        this.inspectedCountryId = countryId;
        document.getElementById('start-modal').style.display = 'none';
        document.getElementById('game-ui').style.display = 'flex';

        this.map.selectedCountryId = countryId;
        setTimeout(() => { this.map.refreshStyles(); }, 150);
        this.logEvent(`فرماندهی ${this.countries[countryId].flag} ${this.countries[countryId].name} آغاز شد. بازی به صورت خودکار ذخیره می‌شود.`, 'diplomacy');
        this.saveGame();
        this.updateUI();
        this.startClock();
    }

    // تایمر ثانیه‌شمار زنده (1 دقیقه = 1 روز در سرعت عادی)
    startClock() {
        if (this.secondTimer) clearInterval(this.secondTimer);
        this.secondTimer = setInterval(() => {
            if (this.gameSpeed === 0) return;

            this.secondsLeftInDay -= this.gameSpeed;
            if (this.secondsLeftInDay <= 0) {
                this.secondsLeftInDay = GAME_CONFIG.baseTickSeconds;
                this.tickDay();
            }
            const timerEl = document.getElementById('day-countdown');
            if (timerEl) timerEl.innerText = `${Math.max(0, Math.ceil(this.secondsLeftInDay / this.gameSpeed))}s`;
        }, 1000);
    }

    setSpeed(speed) {
        this.gameSpeed = speed;
        document.querySelectorAll('.spd-btn').forEach(b => b.classList.remove('active'));
        document.getElementById(`spd-${speed}`).classList.add('active');
    }

    // پایان هر روز بازی (هر 1 دقیقه در سرعت عادی)
    tickDay() {
        this.currentDate.setDate(this.currentDate.getDate() + 1);
        this.economy.processDailyEconomy();
        this.military.processDailyMaintenance();
        this.processBuildQueue();
        this.checkEconomicNews();
        this.processGlobalAI();
        this.saveGame();
        this.updateUI();
    }

    // پیشرفت روزانه پروژه‌های در حال ساخت بازیکن
    processBuildQueue() {
        const p = this.countries[this.playerCountryId];
        const remaining = [];

        for (const item of this.buildQueue) {
            item.daysLeft -= 1;
            if (item.daysLeft <= 0) {
                if (item.category === 'infra') {
                    p.production[item.resource] += item.bonus;
                    this.logEvent(`✅ تکمیل پروژه: ${item.title} به بهره‌برداری رسید! (+${item.bonus} تولید روزانه)`, 'economy');
                } else if (item.category === 'unit') {
                    p.military[item.subType] += item.amount;
                    this.logEvent(`✅ تحویل تسلیحات: ${item.title} به ارتش ملحق شد!`, item.subType === 'nuclear' ? 'nuke' : 'war');
                }
            } else {
                remaining.push(item);
            }
        }
        this.buildQueue = remaining;
    }

    checkEconomicNews() {
        const resNames = { oil: "نفت خام", gas: "گاز طبیعی", electricity: "برق", steel: "فولاد", uranium: "اورانیوم", food: "مواد غذایی" };
        for (const res in this.economy.marketPrices) {
            const current = this.economy.marketPrices[res];
            const prev = this.lastMarketSnapshot[res];
            const changePct = ((current - prev) / prev) * 100;

            if (changePct >= 10) {
                this.logEvent(`📈 شوک اقتصادی: قیمت جهانی ${resNames[res]} به ${current}$ جهش کرد!`, 'economy');
                this.lastMarketSnapshot[res] = current;
            } else if (changePct <= -10) {
                this.logEvent(`📉 سقوط بازار: قیمت جهانی ${resNames[res]} به ${current}$ کاهش یافت.`, 'economy');
                this.lastMarketSnapshot[res] = current;
            }
        }
    }

    // هوش مصنوعی با ریتم متعادل برای بازی بلندمدت
    processGlobalAI() {
        const allIds = Object.keys(this.countries);
        const playerEmpireCount = allIds.filter(id => this.countries[id].ownerId === this.playerCountryId).length;
        let mapNeedsRefresh = false;

        for (const id of allIds) {
            if (id === this.playerCountryId) continue;
            const ai = this.countries[id];
            if (ai.ownerId !== id) continue;
            const aiCleanName = ai.name.split(" (")[0];

            for (const res of ['food', 'electricity', 'oil', 'steel']) {
                if (ai.resources[res] < 35 && ai.money > 1500) {
                    this.economy.buyResource(id, res, 20);
                }
            }

            if (Math.random() < 0.08 && ai.money > 3500) {
                if (ai.production.food < ai.consumption.food) {
                    this.economy.startInfrastructureProject(id, 'farmComplex', null);
                } else if (ai.production.steel < 25) {
                    this.economy.startInfrastructureProject(id, 'steelFactory', null);
                } else {
                    const units = ['militia', 'infantry', 'apc', 'tank', 'airforce'];
                    const pick = units[Math.floor(Math.random() * units.length)];
                    this.military.recruitUnit(id, pick, 2, null);
                }
            }

            if (Math.random() < 0.008 && ai.allies.length < 4) {
                const partnerId = allIds[Math.floor(Math.random() * allIds.length)];
                const partner = this.countries[partnerId];
                if (partner && partnerId !== id && partnerId !== this.playerCountryId && partner.ownerId === partnerId && !ai.allies.includes(partnerId)) {
                    ai.allies.push(partnerId);
                    partner.allies.push(id);
                    this.logEvent(`🤝 پیمان نظامی: ${aiCleanName} و ${partner.name.split(" (")[0]} متحد شدند.`, 'diplomacy');
                }
            }

            if (Math.random() < 0.006) {
                const targetId = allIds[Math.floor(Math.random() * allIds.length)];
                const target = this.countries[targetId];
                if (target && targetId !== id && !ai.allies.includes(targetId) && !target.sanctionedBy.includes(id)) {
                    target.sanctionedBy.push(id);
                    this.logEvent(`🚫 تحریم اقتصادی: ${aiCleanName} کشور ${target.name.split(" (")[0]} را تحریم کرد!`, 'diplomacy');
                }
            }

            if (playerEmpireCount >= 4 && Math.random() < 0.015) {
                const player = this.countries[this.playerCountryId];
                if (!ai.allies.includes(this.playerCountryId) && !player.sanctionedBy.includes(id)) {
                    player.sanctionedBy.push(id);
                    this.logEvent(`🚨 ائتلاف جهانی: ${aiCleanName} در واکنش به فتوحات شما، جبهه تحریم تشکیل داد!`, 'war');
                }
            }

            if (Math.random() < 0.008) {
                const targetId = allIds[Math.floor(Math.random() * allIds.length)];
                const target = this.countries[targetId];
                if (target && targetId !== id && !ai.allies.includes(targetId) && target.ownerId !== id) {
                    const targetCleanName = target.name.split(" (")[0];
                    const myPow = this.military.calculateBasePower(id, 'attack');
                    const tarPow = this.military.calculateBasePower(targetId, 'defense');
                    if (myPow > tarPow * 1.15) {
                        this.logEvent(`⚔️ آغاز جنگ: ارتش ${aiCleanName} به ${targetCleanName} حمله کرد!`, 'war');
                        const warRes = this.military.attackCountry(id, targetId);
                        if (warRes.success) {
                            this.logEvent(warRes.message, 'war');
                            mapNeedsRefresh = true;
                        }
                    }
                }
            }
        }

        if (mapNeedsRefresh) this.map.refreshStyles();
    }

    switchTab(tabName) {
        document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
        document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
        document.getElementById(`tab-${tabName}`).classList.add('active');
        document.getElementById(`btn-tab-${tabName}`).classList.add('active');
    }

    changeTax(delta) {
        const p = this.countries[this.playerCountryId];
        p.taxRate = Math.max(0.05, Math.min(0.50, Number((p.taxRate + delta).toFixed(2))));
        this.saveGame();
        this.updateUI();
    }

    trade(action, resource, amount) {
        const res = action === 'buy'
            ? this.economy.buyResource(this.playerCountryId, resource, amount)
            : this.economy.sellResource(this.playerCountryId, resource, amount);
        this.logEvent(res.message, 'economy');
        this.saveGame();
        this.updateUI();
    }

    build(type) {
        const res = this.economy.startInfrastructureProject(this.playerCountryId, type, this.buildQueue);
        this.logEvent(res.message, 'economy');
        this.saveGame();
        this.updateUI();
    }

    recruit(unitType, amount) {
        const res = this.military.recruitUnit(this.playerCountryId, unitType, amount, this.buildQueue);
        this.logEvent(res.message, unitType === 'nuclear' ? 'nuke' : 'war');
        this.saveGame();
        this.updateUI();
    }

    attackTarget() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.attackCountry(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message, 'war');
        this.map.refreshStyles();
        this.saveGame();
        this.updateUI();
    }

    nukeTarget() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.launchNuclearStrike(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message, 'nuke');
        this.map.refreshStyles();
        this.saveGame();
        this.updateUI();
    }

    toggleAlliance() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.toggleAlliance(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message, 'diplomacy');
        this.saveGame();
        this.updateUI();
    }

    toggleSanction() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.toggleSanction(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message, 'diplomacy');
        this.saveGame();
        this.updateUI();
    }

    logEvent(msg, category = 'info') {
        const dateStr = this.currentDate.toLocaleDateString('fa-IR');
        this.newsHistory.unshift({ dateStr, msg, category });
        if (this.newsHistory.length > 45) this.newsHistory.pop();
        this.renderSavedNews();
    }

    renderSavedNews() {
        const colors = { war: '#ef4444', nuke: '#f59e0b', diplomacy: '#10b981', economy: '#38bdf8', info: '#94a3b8' };
        const logBox = document.getElementById('event-log');
        if (!logBox) return;
        logBox.innerHTML = '';

        for (const itemData of this.newsHistory) {
            const borderColor = colors[itemData.category] || colors.info;
            const item = document.createElement('div');
            item.className = 'log-item';
            item.style.borderRight = `4px solid ${borderColor}`;
            item.innerHTML = `<span style="color:#94a3b8;font-size:0.65rem">[${itemData.dateStr}]</span> ${itemData.msg}`;
            logBox.appendChild(item);
        }
    }

    updateUI() {
        if (!this.playerCountryId) return;
        const p = this.countries[this.playerCountryId];

        const allCountries = Object.values(this.countries);
        const ownedCountries = allCountries.filter(c => c.ownerId === this.playerCountryId);
        const totalArea = ownedCountries.reduce((sum, c) => sum + (c.area || 100), 0);

        document.getElementById('player-name').innerText = `${p.flag} ${p.name}`;
        document.getElementById('game-date').innerText = this.currentDate.toLocaleDateString('fa-IR');
        document.getElementById('stat-territory').innerText = `${ownedCountries.length}/${allCountries.length}`;
        document.getElementById('stat-area').innerText = `${(totalArea / 1000).toFixed(2)}M km²`;
        document.getElementById('stat-money').innerText = `${Math.round(p.money).toLocaleString()}M$`;
        document.getElementById('stat-stability').innerText = `${Math.round(p.stability)}%`;
        document.getElementById('stat-tax').innerText = `${Math.round(p.taxRate * 100)}%`;

        for (const res of ['oil', 'gas', 'electricity', 'steel', 'uranium', 'food']) {
            const net = p.production[res] - p.consumption[res];
            const sign = net >= 0 ? `+${net}` : `${net}`;
            document.getElementById(`res-${res}`).innerText = `${Math.round(p.resources[res])} (${sign})`;
            document.getElementById(`price-${res}`).innerText = `${this.economy.marketPrices[res]}$`;
        }

        for (const u of ['militia', 'infantry', 'apc', 'tank', 'airforce', 'nuclear']) {
            document.getElementById(`unit-${u}`).innerText = p.military[u] || 0;
        }
        document.getElementById('player-power').innerText = this.military.calculateBasePower(this.playerCountryId, 'attack');

        // به‌روزرسانی تب پروژه‌های در حال اجرا
        document.getElementById('queue-count').innerText = this.buildQueue.length;
        const queueBox = document.getElementById('build-queue-list');
        if (queueBox) {
            if (this.buildQueue.length === 0) {
                queueBox.innerHTML = '<div style="color:#94a3b8;font-size:0.74rem;padding:8px">هیچ پروژه یا نیرویی در صف ساخت نیست.</div>';
            } else {
                queueBox.innerHTML = this.buildQueue.map(q => {
                    const pct = Math.round(((q.totalDays - q.daysLeft) / q.totalDays) * 100);
                    return `
                        <div class="action-card" style="flex-direction:column;align-items:stretch">
                            <div style="display:flex;justify-content:space-between">
                                <strong>${q.title}</strong>
                                <span style="color:#38bdf8">⏳ ${q.daysLeft} روز مانده</span>
                            </div>
                            <div style="background:#0f172a;height:5px;border-radius:3px;margin-top:4px;overflow:hidden">
                                <div style="background:#10b981;width:${pct}%;height:100%"></div>
                            </div>
                        </div>
                    `;
                }).join('');
            }
        }

        const target = this.countries[this.inspectedCountryId];
        if (target) {
            document.getElementById('target-title').innerText = `${target.flag} ${target.name}`;
            document.getElementById('target-pop').innerText = `${(target.population / 1000000).toFixed(1)}M`;
            document.getElementById('target-area').innerText = `${target.area || 100}K km²`;
            document.getElementById('target-money').innerText = `${Math.round(target.money).toLocaleString()}M$`;
            document.getElementById('target-def').innerText = this.military.calculateBasePower(target.id, 'defense');
            document.getElementById('target-allies-count').innerText = `${target.allies.length} متحد`;
            document.getElementById('target-units-summary').innerText =
                `✈️${target.military.airforce} | 🛡️${target.military.tank} | 🚐${target.military.apc} | 🔫${target.military.infantry}`;

            const isOther = (target.id !== this.playerCountryId && tacat << 'EOF' > js/main.js
// js/main.js - تایمر واقعی (1 دقیقه = 1 روز)، صف ساخت‌وساز زمان‌بر و ذخیره دائمی بازی

class WorldStrategyGame {
    constructor() {
        this.countries = JSON.parse(JSON.stringify(COUNTRIES_DATA));
        this.economy = new EconomyEngine(this.countries);
        this.military = new MilitaryEngine(this.countries);
        this.playerCountryId = null;
        this.inspectedCountryId = null;
        this.currentDate = new Date(GAME_CONFIG.startingDate);
        this.buildQueue = []; // صف پروژه‌های در حال ساخت
        this.newsHistory = []; // آرشیو اخبار ذخیره شده
        this.gameSpeed = 1; // 0 = توقف، 1 = عادی (60 ثانیه)، 3 = سریع (20 ثانیه)
        this.secondsLeftInDay = GAME_CONFIG.baseTickSeconds;
        this.secondTimer = null;
        this.lastMarketSnapshot = { ...GAME_CONFIG.basePrices };
    }

    // شناسایی کلید ذخیره (آماده اتصال مستقیم به آیدی تلگرام در آینده)
    getSaveKey() {
        const tgUser = window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
        return tgUser ? `world_war_save_tg_${tgUser}` : 'world_war_save_local_v1';
    }

    async init() {
        this.map = new WorldMap(this.countries, (id) => {
            this.inspectedCountryId = id;
            this.updateUI();
        });
        await this.map.init();

        // بررسی وجود بازی ذخیره شده قبلی
        const saved = this.loadGame();
        if (saved) {
            document.getElementById('start-modal').style.display = 'none';
            document.getElementById('game-ui').style.display = 'flex';
            this.map.selectedCountryId = this.playerCountryId;
            setTimeout(() => { this.map.refreshStyles(); }, 150);
            this.renderSavedNews();
            this.updateUI();
            this.startClock();
        } else {
            this.renderCountrySelection();
        }
    }

    // ذخیره کامل وضعیت جهان، نقشه، پروژه‌ها و اخبار
    saveGame() {
        if (!this.playerCountryId) return;
        const payload = {
            playerCountryId: this.playerCountryId,
            currentDate: this.currentDate.toISOString(),
            countries: this.countries,
            marketPrices: this.economy.marketPrices,
            buildQueue: this.buildQueue,
            newsHistory: this.newsHistory.slice(0, 40)
        };
        try {
            localStorage.setItem(this.getSaveKey(), JSON.stringify(payload));
        } catch (e) {
            console.warn("خطا در ذخیره‌سازی:", e);
        }
    }

    // بازیابی بازی ذخیره‌شده
    loadGame() {
        try {
            const raw = localStorage.getItem(this.getSaveKey());
            if (!raw) return false;
            const data = JSON.parse(raw);
            if (!data.playerCountryId || !data.countries) return false;

            this.playerCountryId = data.playerCountryId;
            this.inspectedCountryId = data.playerCountryId;
            this.currentDate = new Date(data.currentDate);
            Object.assign(this.countries, data.countries);
            if (data.marketPrices) this.economy.marketPrices = data.marketPrices;
            this.buildQueue = data.buildQueue || [];
            this.newsHistory = data.newsHistory || [];
            return true;
        } catch (e) {
            return false;
        }
    }

    // ریست کامل بازی و انتخاب کشور جدید
    resetGame() {
        if (confirm("آیا مطمئن هستید؟ تمام پیشرفت و قلمروهای فعلی پاک شده و بازی از نو شروع می‌شود.")) {
            localStorage.removeItem(this.getSaveKey());
            location.reload();
        }
    }

    renderCountrySelection() {
        const listContainer = document.getElementById('country-select-list');
        listContainer.innerHTML = '';
        const mainPowers = ['IRN', 'USA', 'RUS', 'CHN', 'DEU', 'SAU', 'TUR', 'IRQ'];

        for (const id of mainPowers) {
            const c = this.countries[id];
            if (!c) continue;
            const btn = document.createElement('button');
            btn.className = 'country-choice-btn';
            btn.innerHTML = `
                <span class="flag">${c.flag}</span>
                <div class="info">
                    <strong>${c.name}</strong>
                    <small>خزانه: ${c.money}M$ | وسعت: ${c.area}K km²</small>
                </div>
            `;
            btn.onclick = () => this.startGame(id);
            listContainer.appendChild(btn);
        }
    }

    startGame(countryId) {
        this.playerCountryId = countryId;
        this.inspectedCountryId = countryId;
        document.getElementById('start-modal').style.display = 'none';
        document.getElementById('game-ui').style.display = 'flex';

        this.map.selectedCountryId = countryId;
        setTimeout(() => { this.map.refreshStyles(); }, 150);
        this.logEvent(`فرماندهی ${this.countries[countryId].flag} ${this.countries[countryId].name} آغاز شد. بازی به صورت خودکار ذخیره می‌شود.`, 'diplomacy');
        this.saveGame();
        this.updateUI();
        this.startClock();
    }

    // تایمر ثانیه‌شمار زنده (1 دقیقه = 1 روز در سرعت عادی)
    startClock() {
        if (this.secondTimer) clearInterval(this.secondTimer);
        this.secondTimer = setInterval(() => {
            if (this.gameSpeed === 0) return;

            this.secondsLeftInDay -= this.gameSpeed;
            if (this.secondsLeftInDay <= 0) {
                this.secondsLeftInDay = GAME_CONFIG.baseTickSeconds;
                this.tickDay();
            }
            const timerEl = document.getElementById('day-countdown');
            if (timerEl) timerEl.innerText = `${Math.max(0, Math.ceil(this.secondsLeftInDay / this.gameSpeed))}s`;
        }, 1000);
    }

    setSpeed(speed) {
        this.gameSpeed = speed;
        document.querySelectorAll('.spd-btn').forEach(b => b.classList.remove('active'));
        document.getElementById(`spd-${speed}`).classList.add('active');
    }

    // پایان هر روز بازی (هر 1 دقیقه در سرعت عادی)
    tickDay() {
        this.currentDate.setDate(this.currentDate.getDate() + 1);
        this.economy.processDailyEconomy();
        this.military.processDailyMaintenance();
        this.processBuildQueue();
        this.checkEconomicNews();
        this.processGlobalAI();
        this.saveGame();
        this.updateUI();
    }

    // پیشرفت روزانه پروژه‌های در حال ساخت بازیکن
    processBuildQueue() {
        const p = this.countries[this.playerCountryId];
        const remaining = [];

        for (const item of this.buildQueue) {
            item.daysLeft -= 1;
            if (item.daysLeft <= 0) {
                if (item.category === 'infra') {
                    p.production[item.resource] += item.bonus;
                    this.logEvent(`✅ تکمیل پروژه: ${item.title} به بهره‌برداری رسید! (+${item.bonus} تولید روزانه)`, 'economy');
                } else if (item.category === 'unit') {
                    p.military[item.subType] += item.amount;
                    this.logEvent(`✅ تحویل تسلیحات: ${item.title} به ارتش ملحق شد!`, item.subType === 'nuclear' ? 'nuke' : 'war');
                }
            } else {
                remaining.push(item);
            }
        }
        this.buildQueue = remaining;
    }

    checkEconomicNews() {
        const resNames = { oil: "نفت خام", gas: "گاز طبیعی", electricity: "برق", steel: "فولاد", uranium: "اورانیوم", food: "مواد غذایی" };
        for (const res in this.economy.marketPrices) {
            const current = this.economy.marketPrices[res];
            const prev = this.lastMarketSnapshot[res];
            const changePct = ((current - prev) / prev) * 100;

            if (changePct >= 10) {
                this.logEvent(`📈 شوک اقتصادی: قیمت جهانی ${resNames[res]} به ${current}$ جهش کرد!`, 'economy');
                this.lastMarketSnapshot[res] = current;
            } else if (changePct <= -10) {
                this.logEvent(`📉 سقوط بازار: قیمت جهانی ${resNames[res]} به ${current}$ کاهش یافت.`, 'economy');
                this.lastMarketSnapshot[res] = current;
            }
        }
    }

    // هوش مصنوعی با ریتم متعادل برای بازی بلندمدت
    processGlobalAI() {
        const allIds = Object.keys(this.countries);
        const playerEmpireCount = allIds.filter(id => this.countries[id].ownerId === this.playerCountryId).length;
        let mapNeedsRefresh = false;

        for (const id of allIds) {
            if (id === this.playerCountryId) continue;
            const ai = this.countries[id];
            if (ai.ownerId !== id) continue;
            const aiCleanName = ai.name.split(" (")[0];

            for (const res of ['food', 'electricity', 'oil', 'steel']) {
                if (ai.resources[res] < 35 && ai.money > 1500) {
                    this.economy.buyResource(id, res, 20);
                }
            }

            if (Math.random() < 0.08 && ai.money > 3500) {
                if (ai.production.food < ai.consumption.food) {
                    this.economy.startInfrastructureProject(id, 'farmComplex', null);
                } else if (ai.production.steel < 25) {
                    this.economy.startInfrastructureProject(id, 'steelFactory', null);
                } else {
                    const units = ['militia', 'infantry', 'apc', 'tank', 'airforce'];
                    const pick = units[Math.floor(Math.random() * units.length)];
                    this.military.recruitUnit(id, pick, 2, null);
                }
            }

            if (Math.random() < 0.008 && ai.allies.length < 4) {
                const partnerId = allIds[Math.floor(Math.random() * allIds.length)];
                const partner = this.countries[partnerId];
                if (partner && partnerId !== id && partnerId !== this.playerCountryId && partner.ownerId === partnerId && !ai.allies.includes(partnerId)) {
                    ai.allies.push(partnerId);
                    partner.allies.push(id);
                    this.logEvent(`🤝 پیمان نظامی: ${aiCleanName} و ${partner.name.split(" (")[0]} متحد شدند.`, 'diplomacy');
                }
            }

            if (Math.random() < 0.006) {
                const targetId = allIds[Math.floor(Math.random() * allIds.length)];
                const target = this.countries[targetId];
                if (target && targetId !== id && !ai.allies.includes(targetId) && !target.sanctionedBy.includes(id)) {
                    target.sanctionedBy.push(id);
                    this.logEvent(`🚫 تحریم اقتصادی: ${aiCleanName} کشور ${target.name.split(" (")[0]} را تحریم کرد!`, 'diplomacy');
                }
            }

            if (playerEmpireCount >= 4 && Math.random() < 0.015) {
                const player = this.countries[this.playerCountryId];
                if (!ai.allies.includes(this.playerCountryId) && !player.sanctionedBy.includes(id)) {
                    player.sanctionedBy.push(id);
                    this.logEvent(`🚨 ائتلاف جهانی: ${aiCleanName} در واکنش به فتوحات شما، جبهه تحریم تشکیل داد!`, 'war');
                }
            }

            if (Math.random() < 0.008) {
                const targetId = allIds[Math.floor(Math.random() * allIds.length)];
                const target = this.countries[targetId];
                if (target && targetId !== id && !ai.allies.includes(targetId) && target.ownerId !== id) {
                    const targetCleanName = target.name.split(" (")[0];
                    const myPow = this.military.calculateBasePower(id, 'attack');
                    const tarPow = this.military.calculateBasePower(targetId, 'defense');
                    if (myPow > tarPow * 1.15) {
                        this.logEvent(`⚔️ آغاز جنگ: ارتش ${aiCleanName} به ${targetCleanName} حمله کرد!`, 'war');
                        const warRes = this.military.attackCountry(id, targetId);
                        if (warRes.success) {
                            this.logEvent(warRes.message, 'war');
                            mapNeedsRefresh = true;
                        }
                    }
                }
            }
        }

        if (mapNeedsRefresh) this.map.refreshStyles();
    }

    switchTab(tabName) {
        document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
        document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
        document.getElementById(`tab-${tabName}`).classList.add('active');
        document.getElementById(`btn-tab-${tabName}`).classList.add('active');
    }

    changeTax(delta) {
        const p = this.countries[this.playerCountryId];
        p.taxRate = Math.max(0.05, Math.min(0.50, Number((p.taxRate + delta).toFixed(2))));
        this.saveGame();
        this.updateUI();
    }

    trade(action, resource, amount) {
        const res = action === 'buy'
            ? this.economy.buyResource(this.playerCountryId, resource, amount)
            : this.economy.sellResource(this.playerCountryId, resource, amount);
        this.logEvent(res.message, 'economy');
        this.saveGame();
        this.updateUI();
    }

    build(type) {
        const res = this.economy.startInfrastructureProject(this.playerCountryId, type, this.buildQueue);
        this.logEvent(res.message, 'economy');
        this.saveGame();
        this.updateUI();
    }

    recruit(unitType, amount) {
        const res = this.military.recruitUnit(this.playerCountryId, unitType, amount, this.buildQueue);
        this.logEvent(res.message, unitType === 'nuclear' ? 'nuke' : 'war');
        this.saveGame();
        this.updateUI();
    }

    attackTarget() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.attackCountry(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message, 'war');
        this.map.refreshStyles();
        this.saveGame();
        this.updateUI();
    }

    nukeTarget() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.launchNuclearStrike(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message, 'nuke');
        this.map.refreshStyles();
        this.saveGame();
        this.updateUI();
    }

    toggleAlliance() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.toggleAlliance(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message, 'diplomacy');
        this.saveGame();
        this.updateUI();
    }

    toggleSanction() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.toggleSanction(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message, 'diplomacy');
        this.saveGame();
        this.updateUI();
    }

    logEvent(msg, category = 'info') {
        const dateStr = this.currentDate.toLocaleDateString('fa-IR');
        this.newsHistory.unshift({ dateStr, msg, category });
        if (this.newsHistory.length > 45) this.newsHistory.pop();
        this.renderSavedNews();
    }

    renderSavedNews() {
        const colors = { war: '#ef4444', nuke: '#f59e0b', diplomacy: '#10b981', economy: '#38bdf8', info: '#94a3b8' };
        const logBox = document.getElementById('event-log');
        if (!logBox) return;
        logBox.innerHTML = '';

        for (const itemData of this.newsHistory) {
            const borderColor = colors[itemData.category] || colors.info;
            const item = document.createElement('div');
            item.className = 'log-item';
            item.style.borderRight = `4px solid ${borderColor}`;
            item.innerHTML = `<span style="color:#94a3b8;font-size:0.65rem">[${itemData.dateStr}]</span> ${itemData.msg}`;
            logBox.appendChild(item);
        }
    }

    updateUI() {
        if (!this.playerCountryId) return;
        const p = this.countries[this.playerCountryId];

        const allCountries = Object.values(this.countries);
        const ownedCountries = allCountries.filter(c => c.ownerId === this.playerCountryId);
        const totalArea = ownedCountries.reduce((sum, c) => sum + (c.area || 100), 0);

        document.getElementById('player-name').innerText = `${p.flag} ${p.name}`;
        document.getElementById('game-date').innerText = this.currentDate.toLocaleDateString('fa-IR');
        document.getElementById('stat-territory').innerText = `${ownedCountries.length}/${allCountries.length}`;
        document.getElementById('stat-area').innerText = `${(totalArea / 1000).toFixed(2)}M km²`;
        document.getElementById('stat-money').innerText = `${Math.round(p.money).toLocaleString()}M$`;
        document.getElementById('stat-stability').innerText = `${Math.round(p.stability)}%`;
        document.getElementById('stat-tax').innerText = `${Math.round(p.taxRate * 100)}%`;

        for (const res of ['oil', 'gas', 'electricity', 'steel', 'uranium', 'food']) {
            const net = p.production[res] - p.consumption[res];
            const sign = net >= 0 ? `+${net}` : `${net}`;
            document.getElementById(`res-${res}`).innerText = `${Math.round(p.resources[res])} (${sign})`;
            document.getElementById(`price-${res}`).innerText = `${this.economy.marketPrices[res]}$`;
        }

        for (const u of ['militia', 'infantry', 'apc', 'tank', 'airforce', 'nuclear']) {
            document.getElementById(`unit-${u}`).innerText = p.military[u] || 0;
        }
        document.getElementById('player-power').innerText = this.military.calculateBasePower(this.playerCountryId, 'attack');

        // به‌روزرسانی تب پروژه‌های در حال اجرا
        document.getElementById('queue-count').innerText = this.buildQueue.length;
        const queueBox = document.getElementById('build-queue-list');
        if (queueBox) {
            if (this.buildQueue.length === 0) {
                queueBox.innerHTML = '<div style="color:#94a3b8;font-size:0.74rem;padding:8px">هیچ پروژه یا نیرویی در صف ساخت نیست.</div>';
            } else {
                queueBox.innerHTML = this.buildQueue.map(q => {
                    const pct = Math.round(((q.totalDays - q.daysLeft) / q.totalDays) * 100);
                    return `
                        <div class="action-card" style="flex-direction:column;align-items:stretch">
                            <div style="display:flex;justify-content:space-between">
                                <strong>${q.title}</strong>
                                <span style="color:#38bdf8">⏳ ${q.daysLeft} روز مانده</span>
                            </div>
                            <div style="background:#0f172a;height:5px;border-radius:3px;margin-top:4px;overflow:hidden">
                                <div style="background:#10b981;width:${pct}%;height:100%"></div>
                            </div>
                        </div>
                    `;
                }).join('');
            }
        }

        const target = this.countries[this.inspectedCountryId];
        if (target) {
            document.getElementById('target-title').innerText = `${target.flag} ${target.name}`;
            document.getElementById('target-pop').innerText = `${(target.population / 1000000).toFixed(1)}M`;
            document.getElementById('target-area').innerText = `${target.area || 100}K km²`;
            document.getElementById('target-money').innerText = `${Math.round(target.money).toLocaleString()}M$`;
            document.getElementById('target-def').innerText = this.military.calculateBasePower(target.id, 'defense');
            document.getElementById('target-allies-count').innerText = `${target.allies.length} متحد`;
            document.getElementById('target-units-summary').innerText =
                `✈️${target.military.airforce} | 🛡️${target.military.tank} | 🚐${target.military.apc} | 🔫${target.military.infantry}`;

            const isOther = (target.id !== this.playerCountryId && ta
cat << 'EOF' > js/main.js
// js/main.js - تایمر واقعی (1 دقیقه = 1 روز)، صف ساخت‌وساز زمان‌بر و ذخیره دائمی بازی

class WorldStrategyGame {
    constructor() {
        this.countries = JSON.parse(JSON.stringify(COUNTRIES_DATA));
        this.economy = new EconomyEngine(this.countries);
        this.military = new MilitaryEngine(this.countries);
        this.playerCountryId = null;
        this.inspectedCountryId = null;
        this.currentDate = new Date(GAME_CONFIG.startingDate);
        this.buildQueue = [];
        this.newsHistory = [];
        this.gameSpeed = 1;
        this.secondsLeftInDay = GAME_CONFIG.baseTickSeconds;
        this.secondTimer = null;
        this.lastMarketSnapshot = { ...GAME_CONFIG.basePrices };
    }

    getSaveKey() {
        const tgUser = window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
        return tgUser ? `world_war_save_tg_${tgUser}` : 'world_war_save_local_v1';
    }

    async init() {
        this.map = new WorldMap(this.countries, (id) => {
            this.inspectedCountryId = id;
            this.updateUI();
        });
        await this.map.init();

        const saved = this.loadGame();
        if (saved) {
            document.getElementById('start-modal').style.display = 'none';
            document.getElementById('game-ui').style.display = 'flex';
            this.map.selectedCountryId = this.playerCountryId;
            setTimeout(() => { this.map.refreshStyles(); }, 150);
            this.renderSavedNews();
            this.updateUI();
            this.startClock();
        } else {
            this.renderCountrySelection();
        }
    }

    saveGame() {
        if (!this.playerCountryId) return;
        const payload = {
            playerCountryId: this.playerCountryId,
            currentDate: this.currentDate.toISOString(),
            countries: this.countries,
            marketPrices: this.economy.marketPrices,
            buildQueue: this.buildQueue,
            newsHistory: this.newsHistory.slice(0, 40)
        };
        try {
            localStorage.setItem(this.getSaveKey(), JSON.stringify(payload));
        } catch (e) {
            console.warn("خطا در ذخیره‌سازی:", e);
        }
    }

    loadGame() {
        try {
            const raw = localStorage.getItem(this.getSaveKey());
            if (!raw) return false;
            const data = JSON.parse(raw);
            if (!data.playerCountryId || !data.countries) return false;

            this.playerCountryId = data.playerCountryId;
            this.inspectedCountryId = data.playerCountryId;
            this.currentDate = new Date(data.currentDate);
            Object.assign(this.countries, data.countries);
            if (data.marketPrices) this.economy.marketPrices = data.marketPrices;
            this.buildQueue = data.buildQueue || [];
            this.newsHistory = data.newsHistory || [];
            return true;
        } catch (e) {
            return false;
        }
    }

    resetGame() {
        if (confirm("آیا مطمئن هستید؟ تمام پیشرفت و قلمروهای فعلی پاک شده و بازی از نو شروع می‌شود.")) {
            localStorage.removeItem(this.getSaveKey());
            location.reload();
        }
    }

    renderCountrySelection() {
        const listContainer = document.getElementById('country-select-list');
        listContainer.innerHTML = '';
        const mainPowers = ['IRN', 'USA', 'RUS', 'CHN', 'DEU', 'SAU', 'TUR', 'IRQ'];

        for (const id of mainPowers) {
            const c = this.countries[id];
            if (!c) continue;
            const btn = document.createElement('button');
            btn.className = 'country-choice-btn';
            btn.innerHTML = `
                <span class="flag">${c.flag}</span>
                <div class="info">
                    <strong>${c.name}</strong>
                    <small>خزانه: ${c.money}M$ | وسعت: ${c.area}K km²</small>
                </div>
            `;
            btn.onclick = () => this.startGame(id);
            listContainer.appendChild(btn);
        }
    }

    startGame(countryId) {
        this.playerCountryId = countryId;
        this.inspectedCountryId = countryId;
        document.getElementById('start-modal').style.display = 'none';
        document.getElementById('game-ui').style.display = 'flex';

        this.map.selectedCountryId = countryId;
        setTimeout(() => { this.map.refreshStyles(); }, 150);
        this.logEvent(`فرماندهی ${this.countries[countryId].flag} ${this.countries[countryId].name} آغاز شد. بازی به صورت خودکار ذخیره می‌شود.`, 'diplomacy');
        this.saveGame();
        this.updateUI();
        this.startClock();
    }

    startClock() {
        if (this.secondTimer) clearInterval(this.secondTimer);
        this.secondTimer = setInterval(() => {
            if (this.gameSpeed === 0) return;
            this.secondsLeftInDay -= this.gameSpeed;
            if (this.secondsLeftInDay <= 0) {
                this.secondsLeftInDay = GAME_CONFIG.baseTickSeconds;
                this.tickDay();
            }
            const timerEl = document.getElementById('day-countdown');
            if (timerEl) timerEl.innerText = `${Math.max(0, Math.ceil(this.secondsLeftInDay / this.gameSpeed))}s`;
        }, 1000);
    }

    setSpeed(speed) {
        this.gameSpeed = speed;
        document.querySelectorAll('.spd-btn').forEach(b => b.classList.remove('active'));
        document.getElementById(`spd-${speed}`).classList.add('active');
    }

    tickDay() {
        this.currentDate.setDate(this.currentDate.getDate() + 1);
        this.economy.processDailyEconomy();
        this.military.processDailyMaintenance();
        this.processBuildQueue();
        this.checkEconomicNews();
        this.processGlobalAI();
        this.saveGame();
        this.updateUI();
    }

    processBuildQueue() {
        const p = this.countries[this.playerCountryId];
        const remaining = [];
        for (const item of this.buildQueue) {
            item.daysLeft -= 1;
            if (item.daysLeft <= 0) {
                if (item.category === 'infra') {
                    p.production[item.resource] += item.bonus;
                    this.logEvent(`✅ تکمیل پروژه: ${item.title} به بهره‌برداری رسید! (+${item.bonus} تولید روزانه)`, 'economy');
                } else if (item.category === 'unit') {
                    p.military[item.subType] += item.amount;
                    this.logEvent(`✅ تحویل تسلیحات: ${item.title} به ارتش ملحق شد!`, item.subType === 'nuclear' ? 'nuke' : 'war');
                }
            } else {
                remaining.push(item);
            }
        }
        this.buildQueue = remaining;
    }
    checkEconomicNews() {
        const resNames = { oil: "نفت خام", gas: "گاز طبیعی", electricity: "برق", steel: "فولاد", uranium: "اورانیوم", food: "مواد غذایی" };
        for (const res in this.economy.marketPrices) {
            const current = this.economy.marketPrices[res];
            const prev = this.lastMarketSnapshot[res];
            const changePct = ((current - prev) / prev) * 100;
            if (changePct >= 10) {
                this.logEvent(`📈 شوک اقتصادی: قیمت جهانی ${resNames[res]} به ${current}$ جهش کرد!`, 'economy');
                this.lastMarketSnapshot[res] = current;
            } else if (changePct <= -10) {
                this.logEvent(`📉 سقوط بازار: قیمت جهانی ${resNames[res]} به ${current}$ کاهش یافت.`, 'economy');
                this.lastMarketSnapshot[res] = current;
            }
        }
    }

    processGlobalAI() {
        const allIds = Object.keys(this.countries);
        const playerEmpireCount = allIds.filter(id => this.countries[id].ownerId === this.playerCountryId).length;
        let mapNeedsRefresh = false;

        for (const id of allIds) {
            if (id === this.playerCountryId) continue;
            const ai = this.countries[id];
            if (ai.ownerId !== id) continue;
            const aiCleanName = ai.name.split(" (")[0];

            for (const res of ['food', 'electricity', 'oil', 'steel']) {
                if (ai.resources[res] < 35 && ai.money > 1500) this.economy.buyResource(id, res, 20);
            }

            if (Math.random() < 0.08 && ai.money > 3500) {
                if (ai.production.food < ai.consumption.food) {
                    this.economy.startInfrastructureProject(id, 'farmComplex', null);
                } else if (ai.production.steel < 25) {
                    this.economy.startInfrastructureProject(id, 'steelFactory', null);
                } else {
                    const units = ['militia', 'infantry', 'apc', 'tank', 'airforce'];
                    this.military.recruitUnit(id, units[Math.floor(Math.random() * units.length)], 2, null);
                }
            }

            if (Math.random() < 0.008 && ai.allies.length < 4) {
                const partnerId = allIds[Math.floor(Math.random() * allIds.length)];
                const partner = this.countries[partnerId];
                if (partner && partnerId !== id && partnerId !== this.playerCountryId && partner.ownerId === partnerId && !ai.allies.includes(partnerId)) {
                    ai.allies.push(partnerId);
                    partner.allies.push(id);
                    this.logEvent(`🤝 پیمان نظامی: ${aiCleanName} و ${partner.name.split(" (")[0]} متحد شدند.`, 'diplomacy');
                }
            }

            if (Math.random() < 0.006) {
                const targetId = allIds[Math.floor(Math.random() * allIds.length)];
                const target = this.countries[targetId];
                if (target && targetId !== id && !ai.allies.includes(targetId) && !target.sanctionedBy.includes(id)) {
                    target.sanctionedBy.push(id);
                    this.logEvent(`🚫 تحریم اقتصادی: ${aiCleanName} کشور ${target.name.split(" (")[0]} را تحریم کرد!`, 'diplomacy');
                }
            }

            if (playerEmpireCount >= 4 && Math.random() < 0.015) {
                const player = this.countries[this.playerCountryId];
                if (!ai.allies.includes(this.playerCountryId) && !player.sanctionedBy.includes(id)) {
                    player.sanctionedBy.push(id);
                    this.logEvent(`🚨 ائتلاف جهانی: ${aiCleanName} در واکنش به فتوحات شما، جبهه تحریم تشکیل داد!`, 'war');
                }
            }

            if (Math.random() < 0.008) {
                const targetId = allIds[Math.floor(Math.random() * allIds.length)];
                const target = this.countries[targetId];
                if (target && targetId !== id && !ai.allies.includes(targetId) && target.ownerId !== id) {
                    const targetCleanName = target.name.split(" (")[0];
                    if (this.military.calculateBasePower(id, 'attack') > this.military.calculateBasePower(targetId, 'defense') * 1.15) {
                        this.logEvent(`⚔️ آغاز جنگ: ارتش ${aiCleanName} به ${targetCleanName} حمله کرد!`, 'war');
                        const warRes = this.military.attackCountry(id, targetId);
                        if (warRes.success) {
                            this.logEvent(warRes.message, 'war');
                            mapNeedsRefresh = true;
                        }
                    }
                }
            }
        }
        if (mapNeedsRefresh) this.map.refreshStyles();
    }

    switchTab(tabName) {
        document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
        document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
        document.getElementById(`tab-${tabName}`).classList.add('active');
        document.getElementById(`btn-tab-${tabName}`).classList.add('active');
    }

    changeTax(delta) {
        const p = this.countries[this.playerCountryId];
        p.taxRate = Math.max(0.05, Math.min(0.50, Number((p.taxRate + delta).toFixed(2))));
        this.saveGame();
        this.updateUI();
    }

    trade(action, resource, amount) {
        const res = action === 'buy'
            ? this.economy.buyResource(this.playerCountryId, resource, amount)
            : this.economy.sellResource(this.playerCountryId, resource, amount);
        this.logEvent(res.message, 'economy');
        this.saveGame();
        this.updateUI();
    }

    build(type) {
        const res = this.economy.startInfrastructureProject(this.playerCountryId, type, this.buildQueue);
        this.logEvent(res.message, 'economy');
        this.saveGame();
        this.updateUI();
    }

    recruit(unitType, amount) {
        const res = this.military.recruitUnit(this.playerCountryId, unitType, amount, this.buildQueue);
        this.logEvent(res.message, unitType === 'nuclear' ? 'nuke' : 'war');
        this.saveGame();
        this.updateUI();
    }

    attackTarget() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.attackCountry(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message, 'war');
        this.map.refreshStyles();
        this.saveGame();
        this.updateUI();
    }

    nukeTarget() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.launchNuclearStrike(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message, 'nuke');
        this.map.refreshStyles();
        this.saveGame();
        this.updateUI();
    }

    toggleAlliance() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.toggleAlliance(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message, 'diplomacy');
        this.saveGame();
        this.updateUI();
    }

    toggleSanction() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.toggleSanction(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message, 'diplomacy');
        this.saveGame();
        this.updateUI();
    }

    logEvent(msg, category = 'info') {
        const dateStr = this.currentDate.toLocaleDateString('fa-IR');
        this.newsHistory.unshift({ dateStr, msg, category });
        if (this.newsHistory.length > 45) this.newsHistory.pop();
        this.renderSavedNews();
    }

    renderSavedNews() {
        const colors = { war: '#ef4444', nuke: '#f59e0b', diplomacy: '#10b981', economy: '#38bdf8', info: '#94a3b8' };
        const logBox = document.getElementById('event-log');
        if (!logBox) return;
        logBox.innerHTML = '';
        for (const itemData of this.newsHistory) {
            const borderColor = colors[itemData.category] || colors.info;
            const item = document.createElement('div');
            item.className = 'log-item';
            item.style.borderRight = `4px solid ${borderColor}`;
            item.innerHTML = `<span style="color:#94a3b8;font-size:0.65rem">[${itemData.dateStr}]</span> ${itemData.msg}`;
            logBox.appendChild(item);
        }
    }

    updateUI() {
        if (!this.playerCountryId) return;
        const p = this.countries[this.playerCountryId];
        const allCountries = Object.values(this.countries);
        const ownedCountries = allCountries.filter(c => c.ownerId === this.playerCountryId);
        const totalArea = ownedCountries.reduce((sum, c) => sum + (c.area || 100), 0);

        document.getElementById('player-name').innerText = `${p.flag} ${p.name}`;
        document.getElementById('game-date').innerText = this.currentDate.toLocaleDateString('fa-IR');
        document.getElementById('stat-territory').innerText = `${ownedCountries.length}/${allCountries.length}`;
        document.getElementById('stat-area').innerText = `${(totalArea / 1000).toFixed(2)}M km²`;
        document.getElementById('stat-money').innerText = `${Math.round(p.money).toLocaleString()}M$`;
        document.getElementById('stat-stability').innerText = `${Math.round(p.stability)}%`;
        document.getElementById('stat-tax').innerText = `${Math.round(p.taxRate * 100)}%`;

        for (const res of ['oil', 'gas', 'electricity', 'steel', 'uranium', 'food']) {
            const net = p.production[res] - p.consumption[res];
            const sign = net >= 0 ? `+${net}` : `${net}`;
            document.getElementById(`res-${res}`).innerText = `${Math.round(p.resources[res])} (${sign})`;
            document.getElementById(`price-${res}`).innerText = `${this.economy.marketPrices[res]}$`;
        }

        for (const u of ['militia', 'infantry', 'apc', 'tank', 'airforce', 'nuclear']) {
            document.getElementById(`unit-${u}`).innerText = p.military[u] || 0;
        }
        document.getElementById('player-power').innerText = this.military.calculateBasePower(this.playerCountryId, 'attack');

        document.getElementById('queue-count').innerText = this.buildQueue.length;
        const queueBox = document.getElementById('build-queue-list');
        if (queueBox) {
            queueBox.innerHTML = this.buildQueue.length === 0
                ? '<div style="color:#94a3b8;font-size:0.74rem;padding:8px">هیچ پروژه یا نیرویی در صف ساخت نیست.</div>'
                : this.buildQueue.map(q => {
                    const pct = Math.round(((q.totalDays - q.daysLeft) / q.totalDays) * 100);
                    return `<div class="action-card" style="flex-direction:column;align-items:stretch"><div style="display:flex;justify-content:space-between"><strong>${q.title}</strong><span style="color:#38bdf8">⏳ ${q.daysLeft} روز مانده</span></div><div style="background:#0f172a;height:5px;border-radius:3px;margin-top:4px;overflow:hidden"><div style="background:#10b981;width:${pct}%;height:100%"></div></div></div>`;
                }).join('');
        }

        const target = this.countries[this.inspectedCountryId];
        if (target) {
            document.getElementById('target-title').innerText = `${target.flag} ${target.name}`;
            document.getElementById('target-pop').innerText = `${(target.population / 1000000).toFixed(1)}M`;
            document.getElementById('target-area').innerText = `${target.area || 100}K km²`;
            document.getElementById('target-money').innerText = `${Math.round(target.money).toLocaleString()}M$`;
            document.getElementById('target-def').innerText = this.military.calculateBasePower(target.id, 'defense');
            document.getElementById('target-allies-count').innerText = `${target.allies.length} متحد`;
            document.getElementById('target-units-summary').innerText = `✈️${target.military.airforce} | 🛡️${target.military.tank} | 🚐${target.military.apc} | 🔫${target.military.infantry}`;

            const isOther = (target.id !== this.playerCountryId && target.ownerId !== this.playerCountryId);
            document.getElementById('war-actions').style.display = isOther ? 'flex' : 'none';
            document.getElementById('diplo-actions').style.display = isOther ? 'flex' : 'none';
            if (isOther) {
                document.getElementById('btn-ally').innerText = p.allies.includes(target.id) ? '💔 لغو اتحاد' : '🤝 اتحاد';
                document.getElementById('btn-sanction').innerText = target.sanctionedBy.includes(this.playerCountryId) ? '🔓 رفع تحریم' : '🚫 تحریم';
            }
        }
    }
}

const game = new WorldStrategyGame();
window.addEventListener('DOMContentLoaded', () => game.init());

// افزودن موتور جاسوسی و فناوری به کلاس اصلی بازی
WorldStrategyGame.prototype.initCovertAndTech = function() {
    this.covertTech = new CovertAndTechEngine(this.countries);
};

WorldStrategyGame.prototype.runCovert = function(opType) {
    if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
    if (!this.covertTech) this.initCovertAndTech();
    const res = this.covertTech.executeCovertOp(this.playerCountryId, this.inspectedCountryId, opType);
    this.logEvent(res.message, opType === 'coup' ? 'diplomacy' : 'war');
    if (res.coupSuccess) this.map.refreshStyles();
    this.saveGame();
    this.updateUI();
};

WorldStrategyGame.prototype.upgradeTech = function(techKey) {
    if (!this.covertTech) this.initCovertAndTech();
    const res = this.covertTech.researchTech(this.playerCountryId, techKey);
    this.logEvent(res.message, 'economy');
    if (this.covertTech) {
        document.getElementById('tech-defense-lvl').innerText = this.covertTech.techLevels.missileDefense;
        document.getElementById('tech-drone-lvl').innerText = this.covertTech.techLevels.droneWarfare;
        document.getElementById('tech-fusion-lvl').innerText = this.covertTech.techLevels.cleanFusion;
    }
    this.saveGame();
    this.updateUI();
};
