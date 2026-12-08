/* __NUKE_HOOK_V2__ */
/* __HOOKED_V6_EVENTS__ */
/* __HOOKED_ALL_REAL_NEWS__ */

function getTelegramNumericId() {
    try {
        const tg = window.Telegram?.WebApp;
        if (tg?.initDataUnsafe?.user?.id) return String(tg.initDataUnsafe.user.id);
        if (tg?.initData) {
            const params = new URLSearchParams(tg.initData);
            const userStr = params.get("user");
            if (userStr) {
                const u = JSON.parse(userStr);
                if (u?.id) return String(u.id);
            }
        }
    } catch (e) {}
    return null;
}
// js/multiplayer.js - موتور دنیای مشترک آنلاین (MMO) با ۱۷۷ کشور و سیستم گروهک‌های داخلی

const DB_URL = "https://world-war-mmo-default-rtdb.firebaseio.com";

class OnlineWorldEngine {
    constructor(game) {
        this.game = game;
        const tgInfo = window.getTelegramUserInfo ? window.getTelegramUserInfo() : {};
        const numId = tgInfo.id;
        this.numericId = numId;
        this.userId = numId ? `tg_${numId}` : (localStorage.getItem('mmo_guest_id') || (() => {
            const id = 'guest_${Math.floor(100000 + Math.random() * 900000)}`;
            localStorage.setItem('mmo_guest_id', id);
            return id;
        })());
        this.userName = tgInfo.firstName
            ? (tgInfo.firstName + (tgInfo.username ? ` (@${tgInfo.username})` : ''))
            : (numId ? `فرمانده_${numId}` : `فرمانده_${this.userId.slice(-4)}`);
        this.role = null; // 'ruler' (حاکم کشور) یا 'faction' (رهبر گروهک داخلی)
        this.factionData = null; // اطلاعات گروهک در صورت انتخاب نقش گروهک
        this.onlinePlayers = {};
        this.factions = {};
        this.syncInterval = null;
    }

    async dbGet(path) {
        try {
            const res = await fetch(`${DB_URL}/${path}.json`);
            return await res.json();
        } catch (e) { return null; }
    }

    async dbPut(path, data) {
        try {
            await fetch(`${DB_URL}/${path}.json`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
        } catch (e) {}
    }

    async dbPatch(path, data) {
        try {
            await fetch(`${DB_URL}/${path}.json`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
        } catch (e) {}
    }

    // دریافت وضعیت کل سرور و بررسی اینکه آیا کاربر قبلاً وارد بازی شده یا خیر
    async connectAndCheckSession() {
        const [players, worldState, factions] = await Promise.all([
            this.dbGet('players'),
            this.dbGet('world_countries'),
            this.dbGet('factions')
        ]);

        this.onlinePlayers = players || {};
        this.factions = factions || {};

        if (worldState) {
            for (const cid in worldState) {
                if (this.game.countries[cid]) {
                    Object.assign(this.game.countries[cid], worldState[cid]);
                }
            }
        }

        // اگر کاربر قبلاً کشوری یا گروهکی در سرور داشته، مستقیم وارد می‌شود
        if (this.onlinePlayers[this.userId]) {
            const me = this.onlinePlayers[this.userId];
            this.role = me.role;
            this.game.playerCountryId = me.countryId;
            this.game.inspectedCountryId = me.countryId;
            if (me.role === 'faction' && this.factions[this.userId]) {
                this.factionData = this.factions[this.userId];
            }
            return true;
        }
        return false;
    }

    // انتخاب یک کشور آزاد (حاکم رسمی)
    async claimFreeCountry(countryId) {
        const currentPlayers = (await this.dbGet('players')) || {};
        const takenBy = Object.values(currentPlayers).find(p => p.role === 'ruler' && p.countryId === countryId);
        if (takenBy) {
            {const __m=`متأسفانه این کشور لحظاتی پیش توسط ${takenBy.userName} انتخاب شد! کشور دیگری انتخاب کنید یا به عنوان گروهک وارد شوید.`;if(window.__captureAlertNews)window.__captureAlertNews(__m);alert(__m);}
            return false;
        }

        const c = this.game.countries[countryId];
        c.rulerId = this.userId;
        c.rulerName = this.userName;
        c.ownerId = countryId;

        this.role = 'ruler';
        const playerRecord = {
            userId: this.userId,
            userName: this.userName,
            role: 'ruler',
            countryId: countryId,
            joinedAt: Date.now()
        };

        await Promise.all([
            this.dbPut(`players/${this.userId}`, playerRecord),
            this.dbPatch(`world_countries/${countryId}`, {
                rulerId: this.userId,
                rulerName: this.userName,
                ownerId: countryId,
                color: c.color,
                flag: c.flag,
                name: c.name
            })
        ]);

        this.onlinePlayers[this.userId] = playerRecord;
        return true;
    }

    // ورود به عنوان گروهک / ائتلاف داخلی در یک کشور پرشده
    async joinAsFaction(countryId, factionTitle) {
        const target = this.game.countries[countryId];
        const cleanTitle = (factionTitle || `جبهه مقاومت ${this.userName}`).trim();

        this.role = 'faction';
        this.factionData = {
            id: this.userId,
            leaderName: this.userName,
            name: cleanTitle,
            countryId: countryId,
            money: 12000,
            resources: { steel: 80, oil: 80, food: 120 },
            fighters: 180,
            weapons: 40,
            influence: 15, // درصد نفوذ برای کودتا و تصرف کشور
            alliedWithRuler: false
        };

        const playerRecord = {
            userId: this.userId,
            userName: this.userName,
            role: 'faction',
            countryId: countryId,
            factionName: cleanTitle,
            joinedAt: Date.now()
        };

        await Promise.all([
            this.dbPut(`players/${this.userId}`, playerRecord),
            this.dbPut(`factions/${this.userId}`, this.factionData)
        ]);

        this.onlinePlayers[this.userId] = playerRecord;
        this.factions[this.userId] = this.factionData;
        return true;
    }

    // همگام‌سازی مداوم نقشه مشترک هر ۵ ثانیه
    startRealtimeSync() {
        if (this.syncInterval) clearInterval(this.syncInterval);
        this.syncInterval = setInterval(async () => {
            const [players, worldState, factions] = await Promise.all([
                this.dbGet('players'),
                this.dbGet('world_countries'),
                this.dbGet('factions')
            ]);

            if (players) this.onlinePlayers = players;
            if (factions) {
                this.factions = factions;
                if (this.role === 'faction' && factions[this.userId]) {
                    this.factionData = factions[this.userId];
                }
            }

            if (worldState) {
                let changed = false;
                for (const cid in worldState) {
                    // کشور خودمان را بازنویسی نکنیم تا تداخل ایجاد نشود
                    if (this.role === 'ruler' && cid === this.game.playerCountryId) continue;
                    const remote = worldState[cid];
                    const local = this.game.countries[cid];
                    if (local && remote) {
                        if (local.ownerId !== remote.ownerId || local.color !== remote.color || local.rulerId !== remote.rulerId) {
                            changed = true;
                        }
                        Object.assign(local, remote);
                    }
                }
                if (changed && this.game.map) {
                    this.game.map.refreshStyles();
                }
            }
            this.game.syncGlobalServerClock(); await this.fetchGlobalNews(); this.game.updateUI();
        }, 5000);
    }

    // ارسال تغییرات کشور خود به نقشه مشترک جهانی
    async pushCountryState(countryId) {
        const c = this.game.countries[countryId];
        if (!c) return;
        await this.dbPut(`world_countries/${countryId}`, {
            id: c.id,
            name: c.name,
            flag: c.flag,
            color: c.color,
            area: c.area,
            population: c.population,
            stability: c.stability,
            money: Math.round(c.money),
            military: c.military,
            allies: c.allies || [],
            sanctionedBy: c.sanctionedBy || [],
            ownerId: c.ownerId,
            rulerId: c.rulerId || null,
            rulerName: c.rulerName || null
        });
    }

    // عملیات اختصاصی گروهک‌های داخلی (تقویت نیرو، نفوذ، ائتلاف یا کودتا برای تصرف کشور!)
    async factionAction(actionType) {
        if (this.role !== 'faction' || !this.factionData) return { success: false, message: "شما حاکم کشور هستید." };
        const f = this.factionData;
        const hostCountry = this.game.countries[f.countryId];

        if (actionType === 'recruit_fighters') {
            if (f.money < 1500) return { success: false, message: "بودجه گروهک کافی نیست (1500M$)." };
            f.money -= 1500;
            f.fighters += 60;
            f.influence = Math.min(100, f.influence + 5);
            await this.dbPut(`factions/${this.userId}`, f);
            return { success: true, message: `🥷 ۶۰ نیروی چریک جذب شدند! نفوذ داخلی گروهک: ${f.influence}%` };
        }

        if (actionType === 'build_smuggling') {
            if (f.money < 2500) return { success: false, message: "بودجه کافی نیست (2500M$)." };
            f.money -= 2500;
            f.weapons += 35;
            f.influence = Math.min(100, f.influence + 8);
            await this.dbPut(`factions/${this.userId}`, f);
            return { success: true, message: `🏭 کارگاه زیرزمینی تسلیحات و قاچاق فعال شد! نفوذ: ${f.influence}%` };
        }

        if (actionType === 'ally_ruler') {
            f.alliedWithRuler = !f.alliedWithRuler;
            await this.dbPut(`factions/${this.userId}`, f);
            return {
                success: true,
                message: f.alliedWithRuler
                    ? `🤝 گروهک شما با حاکم ${hostCountry.name} ائتلاف کرد!`
                    : `💔 ائتلاف با حاکم ${hostCountry.name} لغو شد.`
            };
        }

        if (actionType === 'coup_takeover') {
            if (f.influence < 50) {
                return { success: false, message: `برای تصرف کشور حداقل به ۵۰٪ نفوذ نیاز دارید (نفوذ فعلی: ${f.influence}%).` };
            }
            const factionPower = (f.fighters * 10) + (f.weapons * 25) + (f.influence * 40);
            const govDefense = this.game.military.calculateBasePower(f.countryId, 'defense') * 0.65;

            if (factionPower > govDefense) {
                // پیروزی گروهک و تبدیل شدن به حاکم رسمی کشور!
                this.role = 'ruler';
                hostCountry.rulerId = this.userId;
                hostCountry.rulerName = `${this.userName} [${f.name}]`;
                hostCountry.ownerId = f.countryId;
                hostCountry.money += f.money;
                hostCountry.military.militia += f.fighters;

                await Promise.all([
                    this.dbPut(`players/${this.userId}`, {
                        userId: this.userId,
                        userName: this.userName,
                        role: 'ruler',
                        countryId: f.countryId,
                        joinedAt: Date.now()
                    }),
                    this.dbPut(`factions/${this.userId}`, null),
                    this.pushCountryState(f.countryId)
                ]);

                this.factionData = null;
                return {
                    success: true,
                    takeover: true,
                    message: `🔥 انقلاب پیروز شد! گروهک ${f.name} کنترل کامل ${hostCountry.name} را به دست گرفت!`
                };
            } else {
                f.fighters = Math.floor(f.fighters * 0.6);
                f.influence = Math.max(10, f.influence - 15);
                await this.dbPut(`factions/${this.userId}`, f);
                return {
                    success: true,
                    message: `🛡️ شورش سرکوب شد! ارتش دولت حملات گروهک را دفع کرد (قدرت شما: ${Math.round(factionPower)} در برابر دفاع: ${Math.round(govDefense)}).`
                };
            }
        }
    }

    // لیدربورد زنده تمام پلیرهای آنلاین سرور
    getGlobalOnlineLeaderboard() {
        const rows = [];
        const allCountries = Object.values(this.game.countries);

        for (const uid in this.onlinePlayers) {
            const p = this.onlinePlayers[uid];
            if (p.role === 'ruler') {
                const owned = allCountries.filter(c => c.ownerId === p.countryId);
                const area = owned.reduce((s, c) => s + (c.area || 100), 0);
                const c = this.game.countries[p.countryId];
                const pow = c ? this.game.military.calculateBasePower(p.countryId, 'attack') : 0;
                const score = Math.round((owned.length * 1500) + (area * 0.5) + (pow * 0.3));
                rows.push({
                    uid,
                    title: `${c?.flag || '🏳️'} ${p.userName} (${c?.name.split(" (")[0] || p.countryId})`,
                    subtitle: `حاکم | 🏴 ${owned.length} کشور | 🗺️ ${(area / 1000).toFixed(1)}M km²`,
                    score,
                    isMe: uid === this.userId
                });
            } else if (p.role === 'faction' && this.factions[uid]) {
                const f = this.factions[uid];
                const host = this.game.countries[f.countryId];
                const score = Math.round((f.influence * 50) + (f.fighters * 5) + (f.weapons * 15));
                rows.push({
                    uid,
                    title: `🏴 ${f.name} (${p.userName})`,
                    subtitle: `گروهک در ${host?.name.split(" (")[0] || f.countryId} | نفوذ: ${f.influence}%`,
                    score,
                    isMe: uid === this.userId
                });
            }
        }
        return rows.sort((a, b) => b.score - a.score);
    }
}
