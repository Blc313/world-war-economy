/* __NUKE_HOOK_V2__ */
/* __HOOKED_V6_EVENTS__ */
/* __HOOKED_ALL_REAL_NEWS__ */
class WorldStrategyGame {
    constructor() {
        this.countries = JSON.parse(JSON.stringify(COUNTRIES_DATA));
        this.economy = new EconomyEngine(this.countries);
        this.military = new MilitaryEngine(this.countries);
        this.covertTech = new CovertAndTechEngine(this.countries);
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
        this.renderCountrySelection();
        this.map = new WorldMap(this.countries, (id) => {
            this.inspectedCountryId = id;
            this.updateUI();
        });
        await this.map.init();

        if (this.loadGame()) {
            document.getElementById('start-modal').style.display = 'none';
            document.getElementById('game-ui').style.display = 'flex';
            this.map.selectedCountryId = this.playerCountryId;
            setTimeout(() => { this.map.refreshStyles(); }, 150);
            this.renderSavedNews();
            this.updateUI();
            this.startClock();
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
            newsHistory: this.newsHistory.slice(0, 40),
            techLevels: this.covertTech.techLevels
        };
        try { localStorage.setItem(this.getSaveKey(), JSON.stringify(payload)); } catch (e) {}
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
            if (data.techLevels) this.covertTech.techLevels = data.techLevels;
            this.buildQueue = data.buildQueue || [];
            this.newsHistory = data.newsHistory || [];
            return true;
        } catch (e) { return false; }
    }

    resetGame() {
        if (confirm("بازی از نو شروع شود؟")) {
            localStorage.removeItem(this.getSaveKey());
            location.reload();
        }
    }

    renderCountrySelection() {
        const listContainer = document.getElementById('country-select-list');
        if (!listContainer) return;
        listContainer.innerHTML = '';
        const mainPowers = ['IRN', 'USA', 'RUS', 'CHN', 'DEU', 'SAU', 'TUR', 'IRQ'];
        for (const id of mainPowers) {
            const c = this.countries[id];
            if (!c) continue;
            const btn = document.createElement('button');
            btn.className = 'country-choice-btn';
            btn.innerHTML = `<span class="flag">${c.flag}</span><div class="info"><strong>${c.name}</strong><small>خزانه: ${c.money}M$ | وسعت: ${c.area}K km²</small></div>`;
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
        this.logEvent(`فرماندهی ${this.countries[countryId].flag} ${this.countries[countryId].name} آغاز شد.`, 'diplomacy');
        this.saveGame(); if (this.mmo && this.mmo.role === "ruler") this.mmo.pushCountryState(this.playerCountryId);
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
            const el = document.getElementById('day-countdown');
            if (el) el.innerText = `${Math.max(0, Math.ceil(this.secondsLeftInDay / this.gameSpeed))}s`;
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
        this.saveGame(); if (this.mmo && this.mmo.role === "ruler") this.mmo.pushCountryState(this.playerCountryId);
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
                    this.logEvent(`✅ تکمیل پروژه: ${item.title} به بهره‌برداری رسید!`, 'economy');
                } else if (item.category === 'unit') {
                    p.military[item.subType] += item.amount;
                    this.logEvent(`✅ تحویل تسلیحات: ${item.title} به ارتش ملحق شد!`, item.subType === 'nuclear' ? 'nuke' : 'war');
                }
            } else { remaining.push(item); }
        }
        this.buildQueue = remaining;
    }

    checkEconomicNews() {
        const resNames = { oil: "نفت", gas: "گاز", electricity: "برق", steel: "فولاد", uranium: "اورانیوم", food: "غذا" };
        for (const res in this.economy.marketPrices) {
            const cur = this.economy.marketPrices[res];
            const prev = this.lastMarketSnapshot[res];
            const pct = ((cur - prev) / prev) * 100;
            if (pct >= 10) { this.logEvent(`📈 جهش قیمت ${resNames[res]} به ${cur}$!`, 'economy'); this.lastMarketSnapshot[res] = cur; }
            else if (pct <= -10) { this.logEvent(`📉 افت قیمت ${resNames[res]} به ${cur}$`, 'economy'); this.lastMarketSnapshot[res] = cur; }
        }
    }

    processGlobalAI() {
        const allIds = Object.keys(this.countries);
        const empireCount = allIds.filter(id => this.countries[id].ownerId === this.playerCountryId).length;
        let refresh = false;
        for (const id of allIds) {
            if (id === this.playerCountryId) continue;
            const ai = this.countries[id];
            if (ai.ownerId !== id) continue;
            const name = ai.name.split(" (")[0];

            for (const res of ['food', 'electricity', 'oil', 'steel']) {
                if (ai.resources[res] < 35 && ai.money > 1500) this.economy.buyResource(id, res, 20);
            }
            if (Math.random() < 0.08 && ai.money > 3500) {
                const units = ['militia', 'infantry', 'apc', 'tank', 'airforce'];
                this.military.recruitUnit(id, units[Math.floor(Math.random() * units.length)], 2, null);
            }
            if (Math.random() < 0.008 && ai.allies.length < 4) {
                const pid = allIds[Math.floor(Math.random() * allIds.length)];
                const p = this.countries[pid];
                if (p && pid !== id && pid !== this.playerCountryId && p.ownerId === pid && !ai.allies.includes(pid)) {
                    ai.allies.push(pid); p.allies.push(id);
                    this.logEvent(`🤝 پیمان نظامی: ${name} و ${p.name.split(" (")[0]} متحد شدند.`, 'diplomacy');
                }
            }
            if (Math.random() < 0.006) {
                const tid = allIds[Math.floor(Math.random() * allIds.length)];
                const t = this.countries[tid];
                if (t && tid !== id && !ai.allies.includes(tid) && !t.sanctionedBy.includes(id)) {
                    t.sanctionedBy.push(id);
                    this.logEvent(`🚫 تحریم: ${name} کشور ${t.name.split(" (")[0]} را تحریم کرد!`, 'diplomacy');
                }
            }
            if (empireCount >= 4 && Math.random() < 0.015) {
                const pl = this.countries[this.playerCountryId];
                if (!ai.allies.includes(this.playerCountryId) && !pl.sanctionedBy.includes(id)) {
                    pl.sanctionedBy.push(id);
                    this.logEvent(`🚨 ائتلاف جهانی: ${name} علیه فتوحات شما جبهه تحریم تشکیل داد!`, 'war');
                }
            }
            if (Math.random() < 0.008) {
                const tid = allIds[Math.floor(Math.random() * allIds.length)];
                const t = this.countries[tid];
                if (t && tid !== id && !ai.allies.includes(tid) && t.ownerId !== id) {
                    if (this.military.calculateBasePower(id, 'attack') > this.military.calculateBasePower(tid, 'defense') * 1.15) {
                        const w = this.military.attackCountry(id, tid);
                        if (w.success) { this.logEvent(`🔥 جنگ: ${w.message}`, 'war'); refresh = true; }
                    }
                }
            }
        }
        if (refresh) this.map.refreshStyles();
    }

    switchTab(tab) {
        document.querySelectorAll('.tab-content').forEach(e => e.classList.remove('active'));
        document.querySelectorAll('.tab-btn').forEach(e => e.classList.remove('active'));
        document.getElementById(`tab-${tab}`).classList.add('active');
        document.getElementById(`btn-tab-${tab}`).classList.add('active');
    }

    changeTax(d) {
        const p = this.countries[this.playerCountryId];
        p.taxRate = Math.max(0.05, Math.min(0.50, Number((p.taxRate + d).toFixed(2))));
        this.saveGame(); if (this.mmo && this.mmo.role === "ruler") this.mmo.pushCountryState(this.playerCountryId); this.updateUI();
    }

    trade(act, res, amt) {
        const r = act === 'buy' ? this.economy.buyResource(this.playerCountryId, res, amt) : this.economy.sellResource(this.playerCountryId, res, amt);
        this.logEvent(r.message, 'economy'); this.saveGame(); if (this.mmo && this.mmo.role === "ruler") this.mmo.pushCountryState(this.playerCountryId); this.updateUI();
    }

    build(type) {
        const r = this.economy.startInfrastructureProject(this.playerCountryId, type, this.buildQueue);
        this.logEvent(r.message, 'economy'); this.saveGame(); if (this.mmo && this.mmo.role === "ruler") this.mmo.pushCountryState(this.playerCountryId); this.updateUI();
    }

    recruit(u, amt) {
        const r = this.military.recruitUnit(this.playerCountryId, u, amt, this.buildQueue);
        this.logEvent(r.message, u === 'nuclear' ? 'nuke' : 'war'); this.saveGame(); if (this.mmo && this.mmo.role === "ruler") this.mmo.pushCountryState(this.playerCountryId); this.updateUI();
    }

    attackTarget() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const r = this.military.attackCountry(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(r.message, 'war'); this.map.refreshStyles(); this.saveGame(); if (this.mmo && this.mmo.role === "ruler") this.mmo.pushCountryState(this.playerCountryId); this.updateUI();
    }

    nukeTarget() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const r = this.military.launchNuclearStrike(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(r.message, 'nuke'); this.map.refreshStyles(); this.saveGame(); if (this.mmo && this.mmo.role === "ruler") this.mmo.pushCountryState(this.playerCountryId); this.updateUI();
    }

    toggleAlliance() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const r = this.military.toggleAlliance(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(r.message, 'diplomacy'); this.saveGame(); if (this.mmo && this.mmo.role === "ruler") this.mmo.pushCountryState(this.playerCountryId); this.updateUI();
    }

    toggleSanction() {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const r = this.military.toggleSanction(this.playerCountryId, this.inspectedCountryId);
        this.logEvent(r.message, 'diplomacy'); this.saveGame(); if (this.mmo && this.mmo.role === "ruler") this.mmo.pushCountryState(this.playerCountryId); this.updateUI();
    }

    runCovert(op) {
        if (!this.inspectedCountryId || this.inspectedCountryId === this.playerCountryId) return;
        const r = this.covertTech.executeCovertOp(this.playerCountryId, this.inspectedCountryId, op);
        this.logEvent(r.message, op === 'coup' ? 'diplomacy' : 'war');
        if (r.coupSuccess) this.map.refreshStyles();
        this.saveGame(); if (this.mmo && this.mmo.role === "ruler") this.mmo.pushCountryState(this.playerCountryId); this.updateUI();
    }

    upgradeTech(key) {
        const r = this.covertTech.researchTech(this.playerCountryId, key);
        this.logEvent(r.message, 'economy'); this.saveGame(); if (this.mmo && this.mmo.role === "ruler") this.mmo.pushCountryState(this.playerCountryId); this.updateUI();
    }

    logEvent(msg, category = 'info') {
        const dateStr = this.currentDate.toLocaleDateString('fa-IR');
        this.newsHistory.unshift({ dateStr, msg, category });
        if (this.newsHistory.length > 45) this.newsHistory.pop();
        this.renderSavedNews();
    }

    renderSavedNews() {
        const colors = { war: '#ef4444', nuke: '#f59e0b', diplomacy: '#10b981', economy: '#38bdf8', info: '#94a3b8' };
        const box = document.getElementById('event-log');
        if (!box) return;
        box.innerHTML = this.newsHistory.map(i => `<div class="log-item" style="border-right:4px solid ${colors[i.category] || '#94a3b8'}"><span style="color:#94a3b8;font-size:0.65rem">[${i.dateStr}]</span> ${i.msg}</div>`).join('');
    }

    updateUI() {
        if (!this.playerCountryId) return;
        const p = this.countries[this.playerCountryId];
        const all = Object.values(this.countries);
        const owned = all.filter(c => c.ownerId === this.playerCountryId);
        const area = owned.reduce((s, c) => s + (c.area || 100), 0);

        document.getElementById('player-name').innerText = (this.mmo?.role === "faction") ? `🏴 ${this.mmo.factionData.name}` : `${p.flag} ${p.name}`;
   if (document.getElementById("faction-banner")) {
       document.getElementById("faction-banner").style.display = (this.mmo?.role === "faction") ? "flex" : "none";
       if (this.mmo?.factionData) document.getElementById("faction-status-text").innerText = `💰${this.mmo.factionData.money}M$ | 🥷${this.mmo.factionData.fighters} | 📊نفوذ:${this.mmo.factionData.influence}%`;
   }
        document.getElementById('game-date').innerText = this.currentDate.toLocaleDateString('fa-IR');
        document.getElementById('stat-territory').innerText = `${owned.length}/${all.length}`;
        document.getElementById('stat-area').innerText = `${(area / 1000).toFixed(2)}M km²`;
        document.getElementById('stat-money').innerText = `${Math.round(p.money).toLocaleString()}M$`;
        document.getElementById('stat-stability').innerText = `${Math.round(p.stability)}%`;
        document.getElementById('stat-tax').innerText = `${Math.round(p.taxRate * 100)}%`;

        for (const res of ['oil', 'gas', 'electricity', 'steel', 'uranium', 'food']) {
            const net = p.production[res] - p.consumption[res];
            document.getElementById(`res-${res}`).innerText = `${Math.round(p.resources[res])} (${net >= 0 ? '+' + net : net})`;
            document.getElementById(`price-${res}`).innerText = `${this.economy.marketPrices[res]}$`;
        }
        for (const u of ['militia', 'infantry', 'apc', 'tank', 'airforce', 'nuclear']) {
            document.getElementById(`unit-${u}`).innerText = p.military[u] || 0;
        }
        document.getElementById('player-power').innerText = this.military.calculateBasePower(this.playerCountryId, 'attack');
        document.getElementById('tech-defense-lvl').innerText = this.covertTech.techLevels.missileDefense;
        document.getElementById('tech-drone-lvl').innerText = this.covertTech.techLevels.droneWarfare;
        document.getElementById('tech-fusion-lvl').innerText = this.covertTech.techLevels.cleanFusion;

        document.getElementById('queue-count').innerText = this.buildQueue.length;
        const qBox = document.getElementById('build-queue-list');
        if (qBox) {
            qBox.innerHTML = this.buildQueue.length === 0 ? '<div style="color:#94a3b8;font-size:0.74rem;padding:8px">صف ساخت خالی است.</div>' : this.buildQueue.map(q => {
                const pct = Math.round(((q.totalDays - q.daysLeft) / q.totalDays) * 100);
                return `<div class="action-card" style="flex-direction:column;align-items:stretch"><div style="display:flex;justify-content:space-between"><strong>${q.title}</strong><span style="color:#38bdf8">⏳ ${q.daysLeft} روز</span></div><div style="background:#0f172a;height:5px;border-radius:3px;margin-top:4px"><div style="background:#10b981;width:${pct}%;height:100%"></div></div></div>`;
            }).join('');
        }

        const t = this.countries[this.inspectedCountryId];
        if (t) {
            document.getElementById('target-title').innerText = `${t.flag} ${t.name}`;
            document.getElementById('target-pop').innerText = `${(t.population / 1000000).toFixed(1)}M`;
            document.getElementById('target-area').innerText = `${t.area || 100}K km²`;
            document.getElementById('target-money').innerText = `${Math.round(t.money).toLocaleString()}M$`;
            document.getElementById('target-def').innerText = this.military.calculateBasePower(t.id, 'defense');
            document.getElementById('target-allies-count').innerText = `${t.allies.length} متحد`;
            document.getElementById('target-units-summary').innerText = `✈️${t.military.airforce} | 🛡️${t.military.tank} | 🚐${t.military.apc} | 🔫${t.military.infantry}`;
            const isOther = (t.id !== this.playerCountryId && t.ownerId !== this.playerCountryId);
            document.getElementById('war-actions').style.display = isOther ? 'flex' : 'none';
            document.getElementById('diplo-actions').style.display = isOther ? 'flex' : 'none';
            document.getElementById('covert-actions').style.display = isOther ? 'flex' : 'none';
            if (isOther) {
                document.getElementById('btn-ally').innerText = p.allies.includes(t.id) ? '💔 لغو اتحاد' : '🤝 اتحاد';
                document.getElementById('btn-sanction').innerText = t.sanctionedBy.includes(this.playerCountryId) ? '🔓 رفع تحریم' : '🚫 تحریم';
            }
        }
    }
}

window.game = new WorldStrategyGame();
window.addEventListener('DOMContentLoaded', () => window.game.init());
