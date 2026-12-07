// js/economy.js - اقتصاد پویا و ثبت سفارش ساخت کارخانه در صف زمان‌بر

class EconomyEngine {
    constructor(countries) {
        this.countries = countries;
        this.marketPrices = { ...GAME_CONFIG.basePrices };
        this.marketDemand = { oil: 0, gas: 0, electricity: 0, steel: 0, uranium: 0, food: 0 };
    }

    processDailyEconomy() {
        for (const id in this.countries) {
            const c = this.countries[id];
            const sanctionPenalty = Math.max(0.3, 1 - (c.sanctionedBy.length * 0.12));
            const taxIncome = (c.population / 1000000) * c.taxRate * (c.stability / 100) * 16 * sanctionPenalty;
            c.money += taxIncome;

            for (const res in c.resources) {
                const netChange = c.production[res] - c.consumption[res];
                c.resources[res] += netChange;

                if (c.resources[res] < 0) {
                    c.resources[res] = 0;
                    if (res === 'food' || res === 'electricity') {
                        c.stability = Math.max(0, c.stability - 1.5);
                    } else {
                        c.stability = Math.max(0, c.stability - 0.4);
                    }
                }
            }

            if (c.taxRate > 0.30) {
                c.stability = Math.max(0, c.stability - 0.5);
            } else if (c.taxRate <= 0.15 && c.resources.food > 50 && c.resources.electricity > 30) {
                c.stability = Math.min(100, c.stability + 0.2);
            }
        }
        this.updateMarketPrices();
    }

    buyResource(countryId, resource, amount) {
        const c = this.countries[countryId];
        const sanctionMarkup = 1 + (c.sanctionedBy.length * 0.25);
        const totalCost = this.marketPrices[resource] * amount * sanctionMarkup;

        if (c.money >= totalCost && amount > 0) {
            c.money -= totalCost;
            c.resources[resource] += amount;
            this.marketDemand[resource] += amount * 0.05;
            return { success: true, message: `${amount} واحد ${resource} به قیمت ${Math.round(totalCost)}M$ خریداری شد.` };
        }
        return { success: false, message: "بودجه خزانه کافی نیست!" };
    }

    sellResource(countryId, resource, amount) {
        const c = this.countries[countryId];
        const allyBonus = 1 + (c.allies.length * 0.05);
        const sanctionCut = Math.max(0.5, 1 - (c.sanctionedBy.length * 0.15));
        const totalGain = this.marketPrices[resource] * amount * 0.95 * allyBonus * sanctionCut;

        if (c.resources[resource] >= amount && amount > 0) {
            c.resources[resource] -= amount;
            c.money += totalGain;
            this.marketDemand[resource] -= amount * 0.05;
            return { success: true, message: `${amount} واحد ${resource} به ارزش ${Math.round(totalGain)}M$ صادر شد.` };
        }
        return { success: false, message: "موجودی انبار کافی نیست!" };
    }

    // شروع پروژه ساخت زیرساخت (زمان‌بر)
    startInfrastructureProject(countryId, type, queueArray) {
        const c = this.countries[countryId];
        const spec = GAME_CONFIG.infrastructureSpecs[type];
        if (!spec) return { success: false, message: "پروژه نامعتبر است." };

        if (c.money < spec.cost) {
            return { success: false, message: `بودجه کافی نیست! (نیاز به ${spec.cost}M$)` };
        }

        c.money -= spec.cost;
        if (queueArray) {
            queueArray.push({
                category: 'infra',
                subType: type,
                title: spec.name,
                daysLeft: spec.buildDays,
                totalDays: spec.buildDays,
                resource: spec.resource,
                bonus: spec.bonus
            });
            return { success: true, message: `🏗️ ساخت ${spec.name} آغاز شد (تحویل تا ${spec.buildDays} روز دیگر).` };
        } else {
            // برای هوش مصنوعی
            c.production[spec.resource] += spec.bonus;
            return { success: true };
        }
    }

    updateMarketPrices() {
        for (const res in this.marketPrices) {
            const base = GAME_CONFIG.basePrices[res];
            const randomFluctuation = (Math.random() - 0.5) * 1.5;
            let newPrice = this.marketPrices[res] + this.marketDemand[res] + randomFluctuation;
            newPrice = Math.max(base * 0.4, Math.min(base * 3.0, newPrice));
            this.marketPrices[res] = Number(newPrice.toFixed(1));
            this.marketDemand[res] *= 0.85;
        }
    }
}
