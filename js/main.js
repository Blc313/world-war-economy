// js/main.js - مغز متفکر بازی، کنترل زمان، هوش مصنوعی کشورها و مدیریت رابط کاربری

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

        this.map = new WorldMap(this.countries, (id, neutralName) => {
            this.handleMapClick(id, neutralName);
        });
    }

    async init() {
        await this.map.init();
        this.renderCountrySelection();
    }

    // نمایش پنجره انتخاب کشور در شروع بازی
    renderCountrySelection() {
        const listContainer = document.getElementById('country-select-list');
        listContainer.innerHTML = '';

        for (const id in this.countries) {
            const c = this.countries[id];
            const btn = document.createElement('button');
            btn.className = 'country-choice-btn';
            btn.innerHTML = `
                <span class="flag">${c.flag}</span>
                <div class="info">
                    <strong>${c.name}</strong>
                    <small>خزانه: ${c.money}M$ | ثبات: ${c.stability}%</small>
                </div>
            `;
            btn.onclick = () => this.startGame(id);
            listContainer.appendChild(btn);
        }
    }

    // شروع بازی با کشور انتخاب‌شده
    startGame(countryId) {
        this.playerCountryId = countryId;
        this.inspectedCountryId = countryId;
        document.getElementById('start-modal').style.display = 'none';
        document.getElementById('game-ui').style.display = 'flex';

        this.map.selectedCountryId = countryId;
        this.map.refreshStyles();
        this.updateUI();
        this.logEvent(`شما فرماندهی ${this.countries[countryId].flag} ${this.countries[countryId].name} را به دست گرفتید.`);

        // شروع چرخه زمان بازی
        this.loopInterval = setInterval(() => {
            if (!this.isPaused) {
                this.tick();
            }
        }, GAME_CONFIG.tickRate);
    }

    // هر تیک معادل یک روز در بازی است
    tick() {
        this.currentDate.setDate(this.currentDate.getDate() + 1);
        this.economy.processDailyEconomy();
        this.military.processDailyMaintenance();
        this.processAI();
        this.updateUI();
    }

    // هوش مصنوعی پایه برای مدیریت اقتصاد و ارتش کشورهای رقیب
    processAI() {
        for (const id in this.countries) {
            if (id === this.playerCountryId) continue;
            const ai = this.countries[id];

            // اگر غذا یا برق رو به اتمام است، از بازار جهانی بخرد
            for (const res of ['food', 'electricity', 'oil', 'gas']) {
                if (ai.resources[res] < 40 && ai.money > 1500) {
                    this.economy.buyResource(id, res, 25);
                }
            }

            // با احتمال 15% در روز، زیرساخت یا واحد نظامی بسازد
            if (Math.random() < 0.15 && ai.money > 4000) {
                if (ai.production.food < ai.consumption.food) {
                    this.economy.buildInfrastructure(id, 'farmComplex');
                } else if (ai.production.electricity < ai.consumption.electricity) {
                    this.economy.buildInfrastructure(id, 'powerPlant');
                } else {
                    this.military.recruitUnit(id, 'infantry', 5);
                }
            }
        }
    }

    // مدیریت کلیک روی نقشه
    handleMapClick(countryId, neutralName) {
        if (!countryId) {
            this.logEvent(`منطقه بی‌طرف (${neutralName}) فعلاً قابل تعامل نیست.`);
            return;
        }
        this.inspectedCountryId = countryId;
        this.updateUI();
    }

    // کنترل توقف و ادامه زمان
    togglePause() {
        this.isPaused = !this.isPaused;
        const btn = document.getElementById('pause-btn');
        btn.innerText = this.isPaused ? '▶️ ادامه' : '⏸️ توقف';
    }

    // تغییر نرخ مالیات کشور بازیکن
    changeTax(delta) {
        const p = this.countries[this.playerCountryId];
        p.taxRate = Math.max(0.05, Math.min(0.50, Number((p.taxRate + delta).toFixed(2))));
        this.updateUI();
    }

    // خرید و فروش از رابط کاربری
    trade(action, resource, amount) {
        const res = action === 'buy'
            ? this.economy.buyResource(this.playerCountryId, resource, amount)
            : this.economy.sellResource(this.playerCountryId, resource, amount);
        this.logEvent(res.message);
        this.updateUI();
    }

    // ساخت زیرساخت از رابط کاربری
    build(type) {
        const res = this.economy.buildInfrastructure(this.playerCountryId, type);
        this.logEvent(res.message);
        this.updateUI();
    }

    // استخدام نیروی نظامی از رابط کاربری
    recruit(unitType, amount) {
        const res = this.military.recruitUnit(this.playerCountryId, unitType, amount);
        this.logEvent(res.message);
        this.updateUI();
    }

    // حمله به کشور انتخاب‌شده روی نقشه
    attackTarget() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.attackCountry(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message);
        this.updateUI();
    }

    // حمله هسته‌ای به کشور انتخاب‌شده روی نقشه
    nukeTarget() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.launchNuclearStrike(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message);
        this.updateUI();
    }

    // ثبت وقایع در نوار اخبار بازی
    logEvent(msg) {
        const logBox = document.getElementById('event-log');
        const item = document.createElement('div');
        item.className = 'log-item';
        const dateStr = this.currentDate.toLocaleDateString('fa-IR');
        item.innerText = `[${dateStr}] ${msg}`;
        logBox.prepend(item);
        if (logBox.children.length > 25) {
            logBox.removeChild(logBox.lastChild);
        }
    }

    // به‌روزرسانی تمام اعداد و پنل‌های صفحه
    updateUI() {
        if (!this.playerCountryId) return;
        const p = this.countries[this.playerCountryId];

        // نوار بالای صفحه (کشور خود بازیکن)
        document.getElementById('player-name').innerText = `${p.flag} ${p.name}`;
        document.getElementById('game-date').innerText = this.currentDate.toLocaleDateString('fa-IR');
        document.getElementById('stat-money').innerText = `${Math.round(p.money).toLocaleString()}M$`;
        document.getElementById('stat-stability').innerText = `${Math.round(p.stability)}%`;
        document.getElementById('stat-tax').innerText = `${Math.round(p.taxRate * 100)}%`;

        // موجودی و تراز روزانه منابع بازیکن
        for (const res of ['oil', 'gas', 'electricity', 'uranium', 'food']) {
            const net = p.production[res] - p.consumption[res];
            const sign = net >= 0 ? `+${net}` : `${net}`;
            document.getElementById(`res-${res}`).innerText = `${Math.round(p.resources[res])} (${sign})`;
            document.getElementById(`price-${res}`).innerText = `${this.economy.marketPrices[res]}$`;
        }

        // ارتش بازیکن
        document.getElementById('unit-infantry').innerText = p.military.infantry;
        document.getElementById('unit-tank').innerText = p.military.tank;
        document.getElementById('unit-airforce').innerText = p.military.airforce;
        document.getElementById('unit-nuclear').innerText = p.military.nuclear;
        document.getElementById('player-power').innerText = this.military.calculatePower(this.playerCountryId, 'attack');

        // پنل اطلاعات کشور کلیک‌شده روی نقشه
        const target = this.countries[this.inspectedCountryId];
        if (target) {
            document.getElementById('target-title').innerText = `${target.flag} ${target.name}`;
            document.getElementById('target-pop').innerText = `${(target.population / 1000000).toFixed(1)} میلیون`;
            document.getElementById('target-money').innerText = `${Math.round(target.money).toLocaleString()}M$`;
            document.getElementById('target-stability').innerText = `${Math.round(target.stability)}%`;
            document.getElementById('target-def').innerText = this.military.calculatePower(target.id, 'defense');
            document.getElementById('target-nukes').innerText = target.military.nuclear;

            const warActions = document.getElementById('war-actions');
            warActions.style.display = (target.id !== this.playerCountryId) ? 'flex' : 'none';
        }
    }
}

// راه‌اندازی بازی پس از لود کامل صفحه
const game = new WorldStrategyGame();
window.addEventListener('DOMContentLoaded', () => game.init());
