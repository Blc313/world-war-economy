// js/main.js - مغز متفکر جهان پویا + خبرگزاری جامع و زنده جهانی

class WorldStrategyGame {
    constructor() {
        this.countries = JSON.parse(JSON.stringify(COUNTRIES_DATA));
        this.economy = new EconomyEngine(this.countries);
        this.military = new MilitaryEngine(this.countries);
        this.playerCountryId = null;
        this.inspectedCountryId = null;
        this.currentDate = new Date(GAME_CONFIG.startingDate);
        this.isPaused = false;
        this.loopInterval = null;
        this.lastMarketSnapshot = { ...GAME_CONFIG.basePrices };

        this.map = new WorldMap(this.countries, (id) => {
            this.inspectedCountryId = id;
            this.updateUI();
        });
    }

    async init() {
        await this.map.init();
        this.renderCountrySelection();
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
        setTimeout(() => { this.map.refreshStyles(); }, 100);
        this.updateUI();
        this.logEvent(`فرماندهی ${this.countries[countryId].flag} ${this.countries[countryId].name} آغاز شد.`, 'diplomacy');

        this.loopInterval = setInterval(() => {
            if (!this.isPaused) this.tick();
        }, GAME_CONFIG.tickRate);
    }

    tick() {
        this.currentDate.setDate(this.currentDate.getDate() + 1);
        this.economy.processDailyEconomy();
        this.military.processDailyMaintenance();
        this.checkEconomicNews();
        this.processGlobalAI();
        this.updateUI();
    }

    // رصد و گزارش اخبار مهم اقتصادی جهان
    checkEconomicNews() {
        const resNames = { oil: "نفت خام", gas: "گاز طبیعی", electricity: "برق", steel: "فولاد", uranium: "اورانیوم", food: "مواد غذایی" };
        for (const res in this.economy.marketPrices) {
            const current = this.economy.marketPrices[res];
            const prev = this.lastMarketSnapshot[res];
            const changePct = ((current - prev) / prev) * 100;

            if (changePct >= 12) {
                this.logEvent(`📈 شوک اقتصادی: قیمت جهانی ${resNames[res]} با جهش به ${current}$ رسید!`, 'economy');
                this.lastMarketSnapshot[res] = current;
            } else if (changePct <= -12) {
                this.logEvent(`📉 سقوط بازار: قیمت جهانی ${resNames[res]} به ${current}$ کاهش یافت.`, 'economy');
                this.lastMarketSnapshot[res] = current;
            }
        }
    }

    // هوش مصنوعی پویا برای کل دنیا + گزارش کامل تمام رویدادها در خبرگزاری
    processGlobalAI() {
        const allIds = Object.keys(this.countries);
        const playerEmpireCount = allIds.filter(id => this.countries[id].ownerId === this.playerCountryId).length;
        let mapNeedsRefresh = false;

        for (const id of allIds) {
            if (id === this.playerCountryId) continue;
            const ai = this.countries[id];
            if (ai.ownerId !== id) continue;
            const aiCleanName = ai.name.split(" (")[0];

            // 1. خرید منابع ضروری از بازار جهانی
            for (const res of ['food', 'electricity', 'oil', 'steel']) {
                if (ai.resources[res] < 35 && ai.money > 1500) {
                    this.economy.buyResource(id, res, 20);
                }
            }

            // 2. توسعه زیرساخت، تسلیحات یا دستیابی به بمب اتم
            if (Math.random() < 0.14 && ai.money > 3500) {
                if (ai.production.food < ai.consumption.food) {
                    this.economy.buildInfrastructure(id, 'farmComplex');
                } else if (ai.production.steel < 25) {
                    this.economy.buildInfrastructure(id, 'steelFactory');
                } else if (ai.resources.uranium >= 50 && ai.money > 5000 && Math.random() < 0.2) {
                    const nukeRes = this.military.recruitUnit(id, 'nuclear', 1);
                    if (nukeRes.success) {
                        this.logEvent(`☢️ هشدار هسته‌ای: ${aiCleanName} به کلاهک هسته‌ای جدید دست یافت!`, 'nuke');
                    }
                } else {
                    const units = ['militia', 'infantry', 'apc', 'tank', 'airforce'];
                    const pick = units[Math.floor(Math.random() * units.length)];
                    this.military.recruitUnit(id, pick, 3);
                }
            }

            // 3. پیمان اتحاد نظامی بین کشورهای جهان
            if (Math.random() < 0.015 && ai.allies.length < 4) {
                const partnerId = allIds[Math.floor(Math.random() * allIds.length)];
                const partner = this.countries[partnerId];
                if (partner && partnerId !== id && partnerId !== this.playerCountryId && partner.ownerId === partnerId && !ai.allies.includes(partnerId)) {
                    ai.allies.push(partnerId);
                    partner.allies.push(id);
                    this.logEvent(`🤝 پیمان نظامی: ${aiCleanName} و ${partner.name.split(" (")[0]} رسماً متحد شدند.`, 'diplomacy');
                }
            }

            // 4. تحریم اقتصادی بین کشورهای جهان یا علیه بازیکن
            if (Math.random() < 0.012) {
                const targetId = allIds[Math.floor(Math.random() * allIds.length)];
                const target = this.countries[targetId];
                if (target && targetId !== id && !ai.allies.includes(targetId) && !target.sanctionedBy.includes(id)) {
                    target.sanctionedBy.push(id);
                    this.logEvent(`🚫 تحریم اقتصادی: ${aiCleanName} کشور ${target.name.split(" (")[0]} را تحریم کرد!`, 'diplomacy');
                }
            }

            // 5. تشکیل ائتلاف جهانی علیه بازیکن اگر بیش از 3 کشور فتح کند
            if (playerEmpireCount >= 4 && Math.random() < 0.025) {
                const player = this.countries[this.playerCountryId];
                if (!ai.allies.includes(this.playerCountryId) && !player.sanctionedBy.includes(id)) {
                    player.sanctionedBy.push(id);
                    const otherCoalition = allIds.find(oid => oid !== id && oid !== this.playerCountryId && this.countries[oid].ownerId === oid && !ai.allies.includes(oid));
                    if (otherCoalition) {
                        ai.allies.push(otherCoalition);
                        this.countries[otherCoalition].allies.push(id);
                    }
                    this.logEvent(`🚨 ائتلاف جهانی: ${aiCleanName} در واکنش به فتوحات شما، جبهه تحریم و اتحاد تشکیل داد!`, 'war');
                }
            }

            // 6. جنگ تمام‌عیار و حمله هسته‌ای بین کشورهای جهان
            if (Math.random() < 0.015) {
                const targetId = allIds[Math.floor(Math.random() * allIds.length)];
                const target = this.countries[targetId];
                if (target && targetId !== id && !ai.allies.includes(targetId) && target.ownerId !== id) {
                    const targetCleanName = target.name.split(" (")[0];

                    // اگر دشمن خیلی قوی باشد و بمب اتم داشته باشد، احتمال شلیک اتمی!
                    if (ai.military.nuclear > 0 && Math.random() < 0.15) {
                        const nukeStrike = this.military.launchNuclearStrike(id, targetId);
                        if (nukeStrike.success) {
                            this.logEvent(`☢️ فاجعه اتمی! ${aiCleanName} به ${targetCleanName} بمب اتم زد!`, 'nuke');
                            mapNeedsRefresh = true;
                        }
                    } else {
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
        }

        if (mapNeedsRefresh) {
            this.map.refreshStyles();
        }
    }

    switchTab(tabName) {
        document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
        document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
        document.getElementById(`tab-${tabName}`).classList.add('active');
        document.getElementById(`btn-tab-${tabName}`).classList.add('active');
    }

    togglePause() {
        this.isPaused = !this.isPaused;
        document.getElementById('pause-btn').innerText = this.isPaused ? '▶️ ادامه' : '⏸️ توقف';
    }

    changeTax(delta) {
        const p = this.countries[this.playerCountryId];
        p.taxRate = Math.max(0.05, Math.min(0.50, Number((p.taxRate + delta).toFixed(2))));
        this.updateUI();
    }

    trade(action, resource, amount) {
        const res = action === 'buy'
            ? this.economy.buyResource(this.playerCountryId, resource, amount)
            : this.economy.sellResource(this.playerCountryId, resource, amount);
        this.logEvent(res.message, 'economy');
        this.updateUI();
    }

    build(type) {
        const res = this.economy.buildInfrastructure(this.playerCountryId, type);
        this.logEvent(res.message, 'economy');
        this.updateUI();
    }

    recruit(unitType, amount) {
        const res = this.military.recruitUnit(this.playerCountryId, unitType, amount);
        this.logEvent(res.message, unitType === 'nuclear' ? 'nuke' : 'war');
        this.updateUI();
    }

    attackTarget() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.attackCountry(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message, 'war');
        this.map.refreshStyles();
        this.updateUI();
    }

    nukeTarget() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.launchNuclearStrike(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message, 'nuke');
        this.map.refreshStyles();
        this.updateUI();
    }

    toggleAlliance() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.toggleAlliance(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message, 'diplomacy');
        this.updateUI();
    }

    toggleSanction() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.toggleSanction(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message, 'diplomacy');
        this.updateUI();
    }

    // ثبت خبر با رنگ‌بندی تخصصی (جنگ، اتمی، دیپلماسی، اقتصاد) + نوار خبر فوری
    logEvent(msg, category = 'info') {
        const colors = {
            war: '#ef4444',       // قرمز برای جنگ
            nuke: '#f59e0b',      // نارنجی/طلایی برای اتمی
            diplomacy: '#10b981', // سبز برای اتحاد و دیپلماسی
            economy: '#38bdf8',   // آبی برای اقتصاد و بازار
            info: '#94a3b8'
        };
        const borderColor = colors[category] || colors.info;
        const dateStr = this.currentDate.toLocaleDateString('fa-IR');

        // آپدیت تیتر خبر فوری روی دکمه تب اخبار
        const newsTabBtn = document.getElementById('btn-tab-news');
        if (newsTabBtn && (category === 'war' || category === 'nuke' || category === 'diplomacy')) {
            newsTabBtn.style.color = borderColor;
        }

        const logBox = document.getElementById('event-log');
        const item = document.createElement('div');
        item.className = 'log-item';
        item.style.borderRight = `4px solid ${borderColor}`;
        item.innerHTML = `<span style="color:#94a3b8;font-size:0.65rem">[${dateStr}]</span> ${msg}`;
        logBox.prepend(item);
        if (logBox.children.length > 50) logBox.removeChild(logBox.lastChild);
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

            const isOther = (target.id !== this.playerCountryId && target.ownerId !== this.playerCountryId);
            document.getElementById('war-actions').style.display = isOther ? 'flex' : 'none';
            document.getElementById('diplo-actions').style.display = isOther ? 'flex' : 'none';

            if (isOther) {
                const isAlly = p.allies.includes(target.id);
                const isSanctioned = target.sanctionedBy.includes(this.playerCountryId);
                document.getElementById('btn-ally').innerText = isAlly ? '💔 لغو اتحاد' : '🤝 اتحاد';
                document.getElementById('btn-sanction').innerText = isSanctioned ? '🔓 رفع تحریم' : '🚫 تحریم';
            }
        }
    }
}

const game = new WorldStrategyGame();
window.addEventListener('DOMContentLoaded', () => game.init());
