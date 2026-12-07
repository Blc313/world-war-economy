// js/military.js - موتور نبرد تاکتیکی، فتح واقعی قلمرو و اتحاد/تحریم

class MilitaryEngine {
    constructor(countries) {
        this.countries = countries;
    }

    processDailyMaintenance() {
        for (const id in this.countries) {
            const c = this.countries[id];
            for (const unitType in c.military) {
                const count = c.military[unitType];
                if (count <= 0) continue;

                const maint = GAME_CONFIG.militaryUnits[unitType].maintenance;
                const factor = count / 10;

                for (const res in maint) {
                    const cost = maint[res] * factor;
                    if (res === 'money') {
                        c.money = Math.max(0, c.money - cost);
                    } else {
                        if (c.resources[res] >= cost) {
                            c.resources[res] -= cost;
                        } else {
                            c.resources[res] = 0;
                            c.military[unitType] = Math.max(0, Math.floor(c.military[unitType] * 0.98));
                        }
                    }
                }
            }
        }
    }

    recruitUnit(countryId, unitType, amount = 1, queueArray = null) {
        const c = this.countries[countryId];
        const spec = GAME_CONFIG.militaryUnits[unitType];
        if (!spec || amount <= 0) return { success: false, message: "واحد نامعتبر." };

        for (const res in spec.cost) {
            const needed = spec.cost[res] * amount;
            if (res === 'money') {
                if (c.money < needed) return { success: false, message: `بودجه کافی نیست! (${needed}M$)` };
            } else {
                if (c.resources[res] < needed) return { success: false, message: `منبع ${res} کافی نیست! (${needed})` };
            }
        }

        for (const res in spec.cost) {
            const needed = spec.cost[res] * amount;
            if (res === 'money') c.money -= needed;
            else c.resources[res] -= needed;
        }

        if (queueArray) { queueArray.push({ category: "unit", subType: unitType, title: `${amount} ${spec.name}`, amount: amount, daysLeft: spec.buildDays, totalDays: spec.buildDays }); return { success: true, message: `🪖 تولید ${amount} ${spec.name} در پادگان آغاز شد (آماده‌سازی: ${spec.buildDays} روز).` }; } c.military[unitType] += amount;
        return { success: true, message: `🪖 +${amount} ${spec.name} به ارتش اضافه شد.` };
    }

    calculateBasePower(countryId, mode = 'attack') {
        const c = this.countries[countryId];
        let total = 0;
        for (const unit of ['militia', 'infantry', 'apc', 'tank', 'airforce']) {
            total += (c.military[unit] || 0) * GAME_CONFIG.militaryUnits[unit][mode];
        }
        const morale = 0.7 + (c.stability / 100) * 0.3;
        return Math.round(total * morale);
    }

    calculateTacticalCombat(attacker, defender) {
        let atkScore = 0;
        let defScore = 0;
        let tacticalNotes = [];

        const units = ['militia', 'infantry', 'apc', 'tank', 'airforce'];

        for (const u of units) {
            const spec = GAME_CONFIG.militaryUnits[u];
            const myCount = attacker.military[u] || 0;
            let unitPower = myCount * spec.attack;

            if (spec.counters && defender.military[spec.counters] > 0 && myCount > 0) {
                const targetCount = defender.military[spec.counters];
                const effectiveRatio = Math.min(1, targetCount / (myCount + 1));
                const bonus = unitPower * (spec.bonusMultiplier - 1) * effectiveRatio;
                unitPower += bonus;
                if (bonus > 150) {
                    tacticalNotes.push(`${spec.name}‌های ${attacker.name}، ${GAME_CONFIG.militaryUnits[spec.counters].name}‌های ${defender.name} را نابود کردند!`);
                }
            }
            atkScore += unitPower;
        }

        for (const u of units) {
            const spec = GAME_CONFIG.militaryUnits[u];
            const defCount = defender.military[u] || 0;
            let unitPower = defCount * spec.defense;

            if (spec.counters && attacker.military[spec.counters] > 0 && defCount > 0) {
                const targetCount = attacker.military[spec.counters];
                const effectiveRatio = Math.min(1, targetCount / (defCount + 1));
                const bonus = unitPower * (spec.bonusMultiplier - 1) * effectiveRatio;
                unitPower += bonus;
                if (bonus > 150) {
                    tacticalNotes.push(`${spec.name}‌های ${defender.name} خطوط دفاعی را حفظ کردند!`);
                }
            }
            defScore += unitPower;
        }

        if (defender.allies.length > 0) {
            defScore *= (1 + defender.allies.length * 0.15);
            tacticalNotes.push(`متحدان ${defender.name} وارد دفاع شدند!`);
        }
        if (attacker.allies.length > 0) {
            atkScore *= (1 + attacker.allies.length * 0.12);
        }

        const droneBoost = 1 + ((window.game?.covertTech?.techLevels?.droneWarfare || 0) * 0.15); atkScore *= (0.75 + (attacker.stability / 100) * 0.25) * droneBoost;
        defScore *= (0.75 + (defender.stability / 100) * 0.25);

        return {
            atkScore: Math.round(atkScore),
            defScore: Math.round(defScore),
            reason: tacticalNotes.length > 0 ? tacticalNotes[0] : "نبرد کلاسیک بین دو ارتش."
        };
    }

    attackCountry(attackerId, defenderId) {
        if (attackerId === defenderId) return { success: false, message: "نمی‌توانید به خودتان حمله کنید!" };
        const attacker = this.countries[attackerId];
        const defender = this.countries[defenderId];

        if (attacker.allies.includes(defenderId)) {
            return { success: false, message: `با ${defender.name} پیمان اتحاد دارید!` };
        }
        if (defender.ownerId === attackerId) {
            return { success: false, message: `این سرزمین هم‌اکنون تحت کنترل شماست!` };
        }

        const combat = this.calculateTacticalCombat(attacker, defender);
        if (combat.atkScore <= 0) return { success: false, message: "شما نیروی نظامی ندارید!" };

        if (combat.atkScore > combat.defScore) {
            const lossAtk = Math.min(0.30, (combat.defScore / combat.atkScore) * 0.25);
            const lossDef = Math.min(0.80, 0.45 + (combat.atkScore / (combat.defScore + 1)) * 0.15);

            this.applyCasualties(attacker, lossAtk);
            this.applyCasualties(defender, lossDef);

            const lootMoney = Math.round(defender.money * 0.35);
            defender.money -= lootMoney;
            attacker.money += lootMoney;

            // الحاق ۳۰٪ از تولید روزانه منابع کشور فتح‌شده به امپراتوری مهاجم
            for (const res in defender.resources) {
                const lootRes = Math.round(defender.resources[res] * 0.30);
                defender.resources[res] -= lootRes;
                attacker.resources[res] += lootRes;

                const prodGain = Math.max(1, Math.round(defender.production[res] * 0.30));
                attacker.production[res] += prodGain;
            }

            // تغییر مالکیت روی نقشه
            defender.ownerId = attackerId;
            defender.color = attacker.color;
            defender.flag = attacker.flag;
            const cleanName = defender.name.split(" (")[0];
            defender.name = `${cleanName} (قلمرو ${attacker.name.split(" (")[0]})`;
            attacker.stability = Math.min(100, attacker.stability + 4);

            return {
                success: true,
                victory: true,
                message: `🚩 فتح شد! ${attacker.name} کشور ${cleanName} را تسخیر کرد! ${combat.reason} | غنیمت: ${lootMoney}M$ + منابع`
            };
        } else {
            const lossAtk = Math.min(0.60, 0.35 + (combat.defScore / (combat.atkScore + 1)) * 0.15);
            const lossDef = Math.min(0.25, (combat.atkScore / combat.defScore) * 0.18);

            this.applyCasualties(attacker, lossAtk);
            this.applyCasualties(defender, lossDef);
            attacker.stability = Math.max(0, attacker.stability - 8);

            return {
                success: true,
                victory: false,
                message: `🛡️ شکست! حمله ${attacker.name} به ${defender.name.split(" (")[0]} دفع شد. ${combat.reason}`
            };
        }
    }

    launchNuclearStrike(attackerId, targetId) {
        if (attackerId === targetId) return { success: false, message: "هدف نامعتبر!" };
        const attacker = this.countries[attackerId];
        const target = this.countries[targetId];

        if (attacker.military.nuclear <= 0) {
            return { success: false, message: "کلاهک هسته‌ای ندارید!" };
        }

        attacker.military.nuclear -= 1; const shieldLvl = (targetId === window.game?.playerCountryId) ? (window.game?.covertTech?.techLevels?.missileDefense || 0) : 0; if (shieldLvl > 0 && Math.random() < shieldLvl * 0.30) { return { success: true, message: `🛡️ سامانه پدافند موشکی شما کلاهک هسته‌ای ${attacker.name} را در آسمان منهدم کرد!` }; }
        target.population = Math.floor(target.population * 0.70);
        target.stability = Math.max(0, target.stability - 45);
        for (const res in target.production) {
            target.production[res] = Math.max(1, Math.floor(target.production[res] * 0.45));
        }
        this.applyCasualties(target, 0.65);
        attacker.stability = Math.max(0, attacker.stability - 10);

        return {
            success: true,
            message: `☢️ حمله هسته‌ای ${attacker.name} به ${target.name.split(" (")[0]}! زیرساخت‌ها و ۶۵٪ ارتش دشمن نابود شد.`
        };
    }

    toggleAlliance(playerId, targetId) {
        if (playerId === targetId) return { success: false, message: "نامعتبر!" };
        const player = this.countries[playerId];
        const target = this.countries[targetId];

        if (player.allies.includes(targetId)) {
            player.allies = player.allies.filter(id => id !== targetId);
            target.allies = target.allies.filter(id => id !== playerId);
            return { success: true, message: `💔 اتحاد ${player.name} و ${target.name.split(" (")[0]} لغو شد.` };
        } else {
            target.sanctionedBy = target.sanctionedBy.filter(id => id !== playerId);
            if (!player.allies.includes(targetId)) player.allies.push(targetId);
            if (!target.allies.includes(playerId)) target.allies.push(playerId);
            return { success: true, message: `🤝 پیمان اتحاد نظامی بین ${player.name} و ${target.name.split(" (")[0]} بسته شد!` };
        }
    }

    toggleSanction(playerId, targetId) {
        if (playerId === targetId) return { success: false, message: "نامعتبر!" };
        const player = this.countries[playerId];
        const target = this.countries[targetId];

        if (target.sanctionedBy.includes(playerId)) {
            target.sanctionedBy = target.sanctionedBy.filter(id => id !== playerId);
            return { success: true, message: `🔓 تحریم‌های ${player.name} علیه ${target.name.split(" (")[0]} برداشته شد.` };
        } else {
            if (player.allies.includes(targetId)) return { success: false, message: "متحد خود را نمی‌توانید تحریم کنید!" };
            target.sanctionedBy.push(playerId);
            target.stability = Math.max(0, target.stability - 4);
            return { success: true, message: `🚫 ${player.name} کشور ${target.name.split(" (")[0]} را تحریم اقتصادی کرد!` };
        }
    }

    applyCasualties(country, ratio) {
        for (const unit of ['militia', 'infantry', 'apc', 'tank', 'airforce']) {
            country.military[unit] = Math.max(0, Math.floor(country.military[unit] * (1 - ratio)));
        }
    }
}
