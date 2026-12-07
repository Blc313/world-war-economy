// js/military.js - موتور نبرد تاکتیکی (برتری رده‌های نظامی)، دیپلماسی اتحاد و تحریم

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

    recruitUnit(countryId, unitType, amount = 1) {
        const c = this.countries[countryId];
        const spec = GAME_CONFIG.militaryUnits[unitType];
        if (!spec || amount <= 0) return { success: false, message: "واحد نظامی نامعتبر است." };

        for (const res in spec.cost) {
            const needed = spec.cost[res] * amount;
            if (res === 'money') {
                if (c.money < needed) return { success: false, message: `بودجه کافی نیست! (نیاز به ${needed}M$)` };
            } else {
                if (c.resources[res] < needed) return { success: false, message: `منبع ${res} کافی نیست! (نیاز به ${needed})` };
            }
        }

        for (const res in spec.cost) {
            const needed = spec.cost[res] * amount;
            if (res === 'money') c.money -= needed;
            else c.resources[res] -= needed;
        }

        c.military[unitType] += amount;
        return { success: true, message: `🪖 ${amount} واحد ${spec.name} به ارتش اضافه شد.` };
    }

    // محاسبه قدرت پایه (بدون ضریب تاکتیکی)
    calculateBasePower(countryId, mode = 'attack') {
        const c = this.countries[countryId];
        let total = 0;
        for (const unit of ['militia', 'infantry', 'apc', 'tank', 'airforce']) {
            total += (c.military[unit] || 0) * GAME_CONFIG.militaryUnits[unit][mode];
        }
        const morale = 0.7 + (c.stability / 100) * 0.3;
        return Math.round(total * morale);
    }

    // محاسبه قدرت تاکتیکی در نبرد رو در رو (برتری جنگنده بر تانک، تانک بر نفربر و...)
    calculateTacticalCombat(attacker, defender) {
        let atkScore = 0;
        let defScore = 0;
        let tacticalNotes = [];

        const units = ['militia', 'infantry', 'apc', 'tank', 'airforce'];

        // محاسبه امتیاز حمله با در نظر گرفتن شکار رده مقابل
        for (const u of units) {
            const spec = GAME_CONFIG.militaryUnits[u];
            const myCount = attacker.military[u] || 0;
            let unitPower = myCount * spec.attack;

            if (spec.counters && defender.military[spec.counters] > 0 && myCount > 0) {
                const targetCount = defender.military[spec.counters];
                const effectiveRatio = Math.min(1, targetCount / (myCount + 1));
                const bonus = unitPower * (spec.bonusMultiplier - 1) * effectiveRatio;
                unitPower += bonus;
                if (bonus > 200) {
                    tacticalNotes.push(`${spec.name}‌های شما ${GAME_CONFIG.militaryUnits[spec.counters].name}‌های دشمن را در هم کوبیدند!`);
                }
            }
            atkScore += unitPower;
        }

        // محاسبه امتیاز دفاع (با احتساب کمک متحدان مدافع)
        for (const u of units) {
            const spec = GAME_CONFIG.militaryUnits[u];
            const defCount = defender.military[u] || 0;
            let unitPower = defCount * spec.defense;

            if (spec.counters && attacker.military[spec.counters] > 0 && defCount > 0) {
                const targetCount = attacker.military[spec.counters];
                const effectiveRatio = Math.min(1, targetCount / (defCount + 1));
                const bonus = unitPower * (spec.bonusMultiplier - 1) * effectiveRatio;
                unitPower += bonus;
                if (bonus > 200) {
                    tacticalNotes.push(`${spec.name}‌های دشمن جلوی پیشروی ${GAME_CONFIG.militaryUnits[spec.counters].name}‌های شما را گرفتند!`);
                }
            }
            defScore += unitPower;
        }

        // کمک نظامی متحدان مدافع (هر متحد 15% به دفاع اضافه می‌کند)
        if (defender.allies.length > 0) {
            defScore *= (1 + defender.allies.length * 0.15);
            tacticalNotes.push(`متحدان ${defender.name} نیروی کمکی فرستادند!`);
        }

        // کمک نظامی متحدان مهاجم
        if (attacker.allies.length > 0) {
            atkScore *= (1 + attacker.allies.length * 0.12);
        }

        atkScore *= (0.75 + (attacker.stability / 100) * 0.25);
        defScore *= (0.75 + (defender.stability / 100) * 0.25);

        return {
            atkScore: Math.round(atkScore),
            defScore: Math.round(defScore),
            reason: tacticalNotes.length > 0 ? tacticalNotes[0] : "نبرد فرسایشی کلاسیک بین دو ارتش."
        };
    }

    attackCountry(attackerId, defenderId) {
        if (attackerId === defenderId) return { success: false, message: "نمی‌توانید به خودتان حمله کنید!" };
        const attacker = this.countries[attackerId];
        const defender = this.countries[defenderId];

        if (attacker.allies.includes(defenderId)) {
            return { success: false, message: `شما با ${defender.name} پیمان اتحاد دارید! ابتدا اتحاد را لغو کنید.` };
        }

        const combat = this.calculateTacticalCombat(attacker, defender);
        if (combat.atkScore <= 0) return { success: false, message: "شما هیچ نیروی نظامی ندارید!" };

        if (combat.atkScore > combat.defScore) {
            const lossAtk = Math.min(0.35, (combat.defScore / combat.atkScore) * 0.28);
            const lossDef = Math.min(0.75, 0.40 + (combat.atkScore / (combat.defScore + 1)) * 0.15);

            this.applyCasualties(attacker, lossAtk);
            this.applyCasualties(defender, lossDef);

            const lootMoney = Math.round(defender.money * 0.30);
            defender.money -= lootMoney;
            attacker.money += lootMoney;

            for (const res in defender.resources) {
                const lootRes = Math.round(defender.resources[res] * 0.25);
                defender.resources[res] -= lootRes;
                attacker.resources[res] += lootRes;
            }

            defender.stability = Math.max(0, defender.stability - 15);
            attacker.stability = Math.min(100, attacker.stability + 5);
            defender.color = attacker.color;
            defender.flag = attacker.flag;
            if (!defender.name.includes("تحت کنترل")) {
                defender.name = `${defender.name} (تحت کنترل ${attacker.name})`;
            }

            return {
                success: true,
                message: `⚔️ پیروزی در نبرد! ${combat.reason} (قدرت حمله ${combat.atkScore} در برابر دفاع ${combat.defScore}) | غنیمت: ${lootMoney}M$`
            };
        } else {
            const lossAtk = Math.min(0.65, 0.35 + (combat.defScore / (combat.atkScore + 1)) * 0.15);
            const lossDef = Math.min(0.25, (combat.atkScore / combat.defScore) * 0.18);

            this.applyCasualties(attacker, lossAtk);
            this.applyCasualties(defender, lossDef);
            attacker.stability = Math.max(0, attacker.stability - 10);

            return {
                success: true,
                message: `🛡️ شکست در حمله! ${combat.reason} (حمله ${combat.atkScore} در برابر دفاع ${combat.defScore})`
            };
        }
    }

    launchNuclearStrike(attackerId, targetId) {
        if (attackerId === targetId) return { success: false, message: "هدف نامعتبر است!" };
        const attacker = this.countries[attackerId];
        const target = this.countries[targetId];

        if (attacker.military.nuclear <= 0) {
            return { success: false, message: "کلاهک هسته‌ای ندارید! ابتدا رآکتور هسته‌ای بسازید و اورانیوم تولید کنید." };
        }

        attacker.military.nuclear -= 1;
        target.population = Math.floor(target.population * 0.75);
        target.stability = Math.max(0, target.stability - 40);
        for (const res in target.production) {
            target.production[res] = Math.max(1, Math.floor(target.production[res] * 0.5));
        }
        this.applyCasualties(target, 0.60);
        attacker.stability = Math.max(0, attacker.stability - 10);

        return {
            success: true,
            message: `☢️ انفجار هسته‌ای در ${target.name}! ۶۰٪ ارتش و نیمی از کارخانه‌های دشمن نابود شد.`
        };
    }

    // بستن یا لغو پیمان اتحاد
    toggleAlliance(playerId, targetId) {
        if (playerId === targetId) return { success: false, message: "نامعتبر!" };
        const player = this.countries[playerId];
        const target = this.countries[targetId];

        if (player.allies.includes(targetId)) {
            player.allies = player.allies.filter(id => id !== targetId);
            target.allies = target.allies.filter(id => id !== playerId);
            return { success: true, message: `💔 پیمان اتحاد با ${target.name} لغو شد.` };
        } else {
            // اگر کشور هدف را تحریم کرده باشید ابتدا تحریم برداشته می‌شود
            target.sanctionedBy = target.sanctionedBy.filter(id => id !== playerId);
            player.allies.push(targetId);
            target.allies.push(playerId);
            return { success: true, message: `🤝 پیمان اتحاد نظامی و تجاری با ${target.name} امضا شد!` };
        }
    }

    // تحریم یا رفع تحریم اقتصادی
    toggleSanction(playerId, targetId) {
        if (playerId === targetId) return { success: false, message: "نامعتبر!" };
        const player = this.countries[playerId];
        const target = this.countries[targetId];

        if (target.sanctionedBy.includes(playerId)) {
            target.sanctionedBy = target.sanctionedBy.filter(id => id !== playerId);
            return { success: true, message: `🔓 تحریم‌های اقتصادی علیه ${target.name} لغو شد.` };
        } else {
            if (player.allies.includes(targetId)) {
                return { success: false, message: "نمی‌توانید متحد خود را تحریم کنید!" };
            }
            target.sanctionedBy.push(playerId);
            target.stability = Math.max(0, target.stability - 4);
            return { success: true, message: `🚫 ${target.name} تحت تحریم شدید اقتصادی قرار گرفت! درآمدش کاهش یافت.` };
        }
    }

    applyCasualties(country, ratio) {
        for (const unit of ['militia', 'infantry', 'apc', 'tank', 'airforce']) {
            country.military[unit] = Math.max(0, Math.floor(country.military[unit] * (1 - ratio)));
        }
    }
}
