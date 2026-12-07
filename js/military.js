// js/military.js - سیستم ارتش، هزینه نگهداری نیروها، نبرد متعارف و حمله هسته‌ای

class MilitaryEngine {
    constructor(countries) {
        this.countries = countries;
    }

    // پردازش هزینه نگهداری روزانه ارتش
    processDailyMaintenance() {
        for (const id in this.countries) {
            const c = this.countries[id];

            for (const unitType in c.military) {
                const count = c.military[unitType];
                if (count <= 0) continue;

                const maint = GAME_CONFIG.militaryUnits[unitType].maintenance;
                // به ازای هر 10 واحد نظامی، هزینه نگهداری محاسبه می‌شود
                const factor = count / 10;

                for (const res in maint) {
                    const cost = maint[res] * factor;
                    if (res === 'money') {
                        c.money = Math.max(0, c.money - cost);
                    } else {
                        if (c.resources[res] >= cost) {
                            c.resources[res] -= cost;
                        } else {
                            // اگر سوخت یا غذا برای ارتش نباشد، نیروها فرسوده و کم می‌شوند
                            c.resources[res] = 0;
                            c.military[unitType] = Math.max(0, Math.floor(c.military[unitType] * 0.98));
                        }
                    }
                }
            }
        }
    }

    // ساخت واحد نظامی جدید
    recruitUnit(countryId, unitType, amount = 1) {
        const c = this.countries[countryId];
        const spec = GAME_CONFIG.militaryUnits[unitType];
        if (!spec || amount <= 0) return { success: false, message: "واحد نظامی نامعتبر است." };

        // بررسی موجودی پول و منابع مورد نیاز
        for (const res in spec.cost) {
            const needed = spec.cost[res] * amount;
            if (res === 'money') {
                if (c.money < needed) return { success: false, message: `بودجه کافی نیست! (نیاز به ${needed}M$)` };
            } else {
                if (c.resources[res] < needed) return { success: false, message: `منبع ${res} کافی نیست! (نیاز به ${needed})` };
            }
        }

        // کسر هزینه و اضافه کردن نیرو
        for (const res in spec.cost) {
            const needed = spec.cost[res] * amount;
            if (res === 'money') c.money -= needed;
            else c.resources[res] -= needed;
        }

        c.military[unitType] += amount;
        return { success: true, message: `${amount} واحد ${spec.name} به ارتش اضافه شد.` };
    }

    // محاسبه کل قدرت حمله یا دفاع یک کشور
    calculatePower(countryId, mode = 'attack') {
        const c = this.countries[countryId];
        let totalPower = 0;
        for (const unitType of ['infantry', 'tank', 'airforce']) {
            const count = c.military[unitType] || 0;
            totalPower += count * GAME_CONFIG.militaryUnits[unitType][mode];
        }
        // تاثیر ثبات داخلی بر روحیه ارتش
        const moraleMultiplier = 0.7 + (c.stability / 100) * 0.3;
        return Math.round(totalPower * moraleMultiplier);
    }

    // حمله نظامی متعارف به کشور دیگر
    attackCountry(attackerId, defenderId) {
        if (attackerId === defenderId) return { success: false, message: "نمی‌توانید به خودتان حمله کنید!" };

        const attacker = this.countries[attackerId];
        const defender = this.countries[defenderId];

        const atkPower = this.calculatePower(attackerId, 'attack') * (0.85 + Math.random() * 0.3);
        const defPower = this.calculatePower(defenderId, 'defense') * (0.85 + Math.random() * 0.3);

        if (atkPower <= 0) return { success: false, message: "شما هیچ نیروی تهاجمی ندارید!" };

        if (atkPower > defPower) {
            // پیروزی مهاجم
            const lossRatioAttacker = Math.min(0.4, (defPower / atkPower) * 0.3);
            const lossRatioDefender = Math.min(0.7, 0.35 + (atkPower / (defPower + 1)) * 0.15);

            this.applyCasualties(attacker, lossRatioAttacker);
            this.applyCasualties(defender, lossRatioDefender);

            // غنیمت جنگی (25% خزانه و منابع مدافع)
            const lootMoney = Math.round(defender.money * 0.25);
            defender.money -= lootMoney;
            attacker.money += lootMoney;

            for (const res in defender.resources) {
                const lootRes = Math.round(defender.resources[res] * 0.20);
                defender.resources[res] -= lootRes;
                attacker.resources[res] += lootRes;
            }

            defender.stability = Math.max(0, defender.stability - 15);
            attacker.stability = Math.min(100, attacker.stability + 5);

            return {
                success: true,
                victory: true,
                message: `پیروزی! ارتش ${attacker.name} خطوط دفاعی ${defender.name} را شکست. غنیمت جنگی: ${lootMoney}M$ و ۲۰٪ منابع!`
            };
        } else {
            // شکست مهاجم
            const lossRatioAttacker = Math.min(0.65, 0.35 + (defPower / (atkPower + 1)) * 0.15);
            const lossRatioDefender = Math.min(0.3, (atkPower / defPower) * 0.2);

            this.applyCasualties(attacker, lossRatioAttacker);
            this.applyCasualties(defender, lossRatioDefender);

            attacker.stability = Math.max(0, attacker.stability - 10);

            return {
                success: true,
                victory: false,
                message: `شکست! حمله ${attacker.name} به ${defender.name} دفع شد و ارتش شما تلفات سنگینی داد.`
            };
        }
    }

    // شلیک کلاهک هسته‌ای
    launchNuclearStrike(attackerId, targetId) {
        if (attackerId === targetId) return { success: false, message: "هدف نامعتبر است!" };
        const attacker = this.countries[attackerId];
        const target = this.countries[targetId];

        if (attacker.military.nuclear <= 0) {
            return { success: false, message: "شما هیچ کلاهک هسته‌ای آماده شلیک ندارید!" };
        }

        attacker.military.nuclear -= 1;

        // تخریب گسترده در کشور هدف
        target.population = Math.floor(target.population * 0.80);
        target.stability = Math.max(0, target.stability - 35);
        for (const res in target.production) {
            target.production[res] = Math.max(1, Math.floor(target.production[res] * 0.6));
        }
        this.applyCasualties(target, 0.50);

        // واکنش منفی جهانی و کاهش ثبات مهاجم به دلیل استفاده از سلاح هسته‌ای
        attacker.stability = Math.max(0, attacker.stability - 12);

        return {
            success: true,
            message: `☢️ هشدار قرمز! ${attacker.name} یک کلاهک هسته‌ای به ${target.name} شلیک کرد! زیرساخت‌ها و ارتش هدف ویران شد.`
        };
    }

    // اعمال تلفات درصدی به نیروها
    applyCasualties(country, ratio) {
        for (const unit of ['infantry', 'tank', 'airforce']) {
            country.military[unit] = Math.max(0, Math.floor(country.military[unit] * (1 - ratio)));
        }
    }
}
