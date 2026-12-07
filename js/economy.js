// js/economy.js - موتور اقتصاد پویا، نوسان قیمت بازار جهانی و زیرساخت‌ها

class EconomyEngine {
    constructor(countries) {
        this.countries = countries;
        // کپی قیمت‌های پایه به عنوان قیمت زنده بازار جهانی
        this.marketPrices = { ...GAME_CONFIG.basePrices };
        // تقاضای لحظه‌ای بازار برای محاسبه نوسان قیمت
        this.marketDemand = {
            oil: 0,
            gas: 0,
            electricity: 0,
            uranium: 0,
            food: 0
        };
    }

    // پردازش یک روز اقتصادی برای همه کشورها
    processDailyEconomy() {
        for (const id in this.countries) {
            const c = this.countries[id];

            // 1. درآمد مالیاتی بر اساس جمعیت و ثبات کشور
            const taxIncome = (c.population / 1000000) * c.taxRate * (c.stability / 100) * 15;
            c.money += taxIncome;

            // 2. تولید و مصرف منابع استراتژیک
            for (const res in c.resources) {
                const netChange = c.production[res] - c.consumption[res];
                c.resources[res] += netChange;

                // اگر منبعی تمام شود، روی ثبات مردم تاثیر منفی می‌گذارد
                if (c.resources[res] < 0) {
                    c.resources[res] = 0;
                    if (res === 'food' || res === 'electricity') {
                        c.stability = Math.max(0, c.stability - 1.5); // کمبود برق و غذا باعث نارضایتی شدید می‌شود
                    } else {
                        c.stability = Math.max(0, c.stability - 0.5);
                    }
                }
            }

            // 3. تعدیل ثبات کشور بر اساس نرخ مالیات
            if (c.taxRate > 0.30) {
                c.stability = Math.max(0, c.stability - 0.5); // مالیات سنگین مردم را عصبانی می‌کند
            } else if (c.taxRate <= 0.15 && c.resources.food > 50 && c.resources.electricity > 30) {
                c.stability = Math.min(100, c.stability + 0.2); // رفاه باعث افزایش محبوبیت می‌شود
            }
        }

        // 4. به‌روزرسانی قیمت‌های بازار جهانی بر اساس عرضه و تقاضا
        this.updateMarketPrices();
    }

    // خرید منبع از بازار جهانی
    buyResource(countryId, resource, amount) {
        const c = this.countries[countryId];
        const totalCost = this.marketPrices[resource] * amount;

        if (c.money >= totalCost && amount > 0) {
            c.money -= totalCost;
            c.resources[resource] += amount;
            this.marketDemand[resource] += amount * 0.05; // افزایش تقاضا قیمت جهانی را بالا می‌برد
            return { success: true, message: `${amount} واحد ${resource} به قیمت ${Math.round(totalCost)}M$ خریداری شد.` };
        }
        return { success: false, message: "بودجه خزانه کافی نیست!" };
    }

    // فروش منبع در بازار جهانی
    sellResource(countryId, resource, amount) {
        const c = this.countries[countryId];
        // قیمت فروش 5 درصد کمتر از قیمت خرید بازار است (کارمزد تجارت جهانی)
        const totalGain = this.marketPrices[resource] * amount * 0.95;

        if (c.resources[resource] >= amount && amount > 0) {
            c.resources[resource] -= amount;
            c.money += totalGain;
            this.marketDemand[resource] -= amount * 0.05; // عرضه زیاد قیمت جهانی را کاهش می‌دهد
            return { success: true, message: `${amount} واحد ${resource} به ارزش ${Math.round(totalGain)}M$ صادر شد.` };
        }
        return { success: false, message: "موجودی انبار کافی نیست!" };
    }

    // ساخت زیرساخت برای افزایش تولید روزانه
    buildInfrastructure(countryId, type) {
        const c = this.countries[countryId];
        const infraSpecs = {
            oilRefinery: { name: "پالایشگاه نفت", cost: 3000, resource: "oil", bonus: 15 },
            gasField: { name: "میدان گازی", cost: 2500, resource: "gas", bonus: 18 },
            powerPlant: { name: "نیروگاه برق", cost: 2000, resource: "electricity", bonus: 20 },
            nuclearPlant: { name: "سایت غنی‌سازی اورانیوم", cost: 8000, resource: "uranium", bonus: 4 },
            farmComplex: { name: "مجتمع کشاورزی مکانیزه", cost: 1500, resource: "food", bonus: 25 }
        };

        const spec = infraSpecs[type];
        if (!spec) return { success: false, message: "زیرساخت نامعتبر است." };

        if (c.money >= spec.cost) {
            c.money -= spec.cost;
            c.production[spec.resource] += spec.bonus;
            return { success: true, message: `${spec.name} ساخته شد! تولید روزانه +${spec.bonus}` };
        }
        return { success: false, message: `بودجه کافی نیست! (نیاز به ${spec.cost}M$)` };
    }

    // محاسبه نوسان قیمت‌ها
    updateMarketPrices() {
        for (const res in this.marketPrices) {
            const base = GAME_CONFIG.basePrices[res];
            // نوسان تصادفی جزئی + تاثیر عرضه و تقاضا
            const randomFluctuation = (Math.random() - 0.5) * 1.5;
            let newPrice = this.marketPrices[res] + this.marketDemand[res] + randomFluctuation;

            // جلوگیری از سقوط به صفر یا انفجار فضایی قیمت‌ها (بین 40% تا 300% قیمت پایه)
            newPrice = Math.max(base * 0.4, Math.min(base * 3.0, newPrice));
            this.marketPrices[res] = Number(newPrice.toFixed(1));

            // تعدیل تدریجی تقاضای انباشته به سمت صفر
            this.marketDemand[res] *= 0.85;
        }
    }
}
