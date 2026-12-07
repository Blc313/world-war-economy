// js/main.js - کنترلر اصلی بازی، تب‌های مدیریت و دیپلماسی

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
                    <small>خزانه: ${c.money}M$ | ارتش: ${this.military.calculateBasePower(id)}</small>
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
        this.logEvent(`فرماندهی ${this.countries[countryId].flag} ${this.countries[countryId].name} آغاز شد.`);

        this.loopInterval = setInterval(() => {
            if (!this.isPaused) this.tick();
        }, GAME_CONFIG.tickRate);
    }

    tick() {
        this.currentDate.setDate(this.currentDate.getDate() + 1);
        this.economy.processDailyEconomy();
        this.military.processDailyMaintenance();
        this.processAI();
        this.updateUI();
    }

    processAI() {
        for (const id in this.countries) {
            if (id === this.playerCountryId) continue;
            const ai = this.countries[id];

            for (const res of ['food', 'electricity', 'oil', 'steel']) {
                if (ai.resources[res] < 35 && ai.money > 1500) {
                    this.economy.buyResource(id, res, 20);
                }
            }

            if (Math.random() < 0.12 && ai.money > 4000) {
                if (ai.production.food < ai.consumption.food) {
                    this.economy.buildInfrastructure(id, 'farmComplex');
                } else if (ai.production.steel < 25) {
                    this.economy.buildInfrastructure(id, 'steelFactory');
                } else {
                    const units = ['militia', 'infantry', 'apc', 'tank', 'airforce'];
                    const pick = units[Math.floor(Math.random() * units.length)];
                    this.military.recruitUnit(id, pick, 2);
                }
            }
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
        this.logEvent(res.message);
        this.updateUI();
    }

    build(type) {
        const res = this.economy.buildInfrastructure(this.playerCountryId, type);
        this.logEvent(res.message);
        this.updateUI();
    }

    recruit(unitType, amount) {
        const res = this.military.recruitUnit(this.playerCountryId, unitType, amount);
        this.logEvent(res.message);
        this.updateUI();
    }

    attackTarget() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.attackCountry(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message);
        this.map.refreshStyles();
        this.updateUI();
    }

    nukeTarget() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.launchNuclearStrike(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message);
        this.map.refreshStyles();
        this.updateUI();
    }

    toggleAlliance() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.toggleAlliance(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message);
        this.updateUI();
    }

    toggleSanction() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const res = this.military.toggleSanction(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(res.message);
        this.updateUI();
    }

    logEvent(msg) {
        const logBox = document.getElementById('event-log');
        const item = document.createElement('div');
        item.className = 'log-item';
        const dateStr = this.currentDate.toLocaleDateString('fa-IR');
        item.innerText = `[${dateStr}] ${msg}`;
        logBox.prepend(item);
        if (logBox.children.length > 30) logBox.removeChild(logBox.lastChild);
    }

    updateUI() {
        if (!this.playerCountryId) return;
        const p = this.countries[this.playerCountryId];

        document.getElementById('player-name').innerText = `${p.flag} ${p.name}`;
        document.getElementById('game-date').innerText = this.currentDate.toLocaleDateString('fa-IR');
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
            document.getElementById('target-money').innerText = `${Math.round(target.money).toLocaleString()}M$`;
            document.getElementById('target-def').innerText = this.military.calculateBasePower(target.id, 'defense');
            document.getElementById('target-units-summary').innerText =
                `✈️${target.military.airforce} | 🛡️${target.military.tank} | 🚐${target.military.apc} | 🔫${target.military.infantry}`;

            const isOther = (target.id !== this.playerCountryId);
            document.getElementById('war-actions').style.display = isOther ? 'flex' : 'none';
            document.getElementById('diplo-actions').style.display = isOther ? 'flex' : 'none';

            if (isOther) {
                const isAlly = p.allies.includes(target.id);
                const isSanctioned = target.sanctionedBy.includes(this.playerCountryId);
                document.getElementById('btn-ally').innerText = isAlly ? '💔 لغو اتحاد' : '🤝 اتحاد نظامی';
                document.getElementById('btn-sanction').innerText = isSanctioned ? '🔓 رفع تحریم' : '🚫 تحریم اقتصادی';
            }
        }
    }
}

const game = new WorldStrategyGame();
window.addEventListener('DOMContentLoaded', () => game.init());
