// js/config.js - قوانین پایه، زمان‌بندی پروژه‌ها و سیستم برتری نظامی

const GAME_CONFIG = {
    baseTickSeconds: 60, // سرعت عادی: هر 60 ثانیه (1 دقیقه) = 1 روز در بازی
    startingDate: new Date(2026, 0, 1),

    basePrices: {
        oil: 75,
        gas: 45,
        electricity: 30,
        steel: 60,
        uranium: 500,
        food: 20
    },

    // زمان ساخت زیرساخت‌ها (به روز بازی)
    infrastructureSpecs: {
        farmComplex: { name: "مجتمع غذاسازی", cost: 1500, resource: "food", bonus: 30, buildDays: 2 },
        steelFactory: { name: "کارخانه فولاد", cost: 2200, resource: "steel", bonus: 22, buildDays: 3 },
        powerPlant: { name: "نیروگاه برق", cost: 2000, resource: "electricity", bonus: 25, buildDays: 2 },
        oilRefinery: { name: "پالایشگاه نفت", cost: 3000, resource: "oil", bonus: 20, buildDays: 3 },
        gasField: { name: "میدان گازی", cost: 2500, resource: "gas", bonus: 22, buildDays: 3 },
        nuclearPlant: { name: "سایت غنی‌سازی هسته‌ای", cost: 7500, resource: "uranium", bonus: 6, buildDays: 6 }
    },

    // رده‌های نظامی + زمان آموزش و تولید (buildDays)
    militaryUnits: {
        militia: {
            name: "نیروی نامنظم (چریک)",
            cost: { money: 4, food: 1 },
            maintenance: { money: 0.5, food: 0.5 },
            attack: 5, defense: 9, counters: null, bonusMultiplier: 1.0,
            buildDays: 1
        },
        infantry: {
            name: "پیاده‌نظام مسلح",
            cost: { money: 12, food: 2, steel: 1 },
            maintenance: { money: 1, food: 1 },
            attack: 14, defense: 16, counters: "militia", bonusMultiplier: 2.5,
            buildDays: 1
        },
        apc: {
            name: "نفربر زرهی",
            cost: { money: 35, oil: 5, steel: 4 },
            maintenance: { money: 3, oil: 2 },
            attack: 32, defense: 30, counters: "infantry", bonusMultiplier: 2.0,
            buildDays: 2
        },
        tank: {
            name: "تانک سنگین",
            cost: { money: 70, oil: 12, steel: 10 },
            maintenance: { money: 6, oil: 4 },
            attack: 65, defense: 55, counters: "apc", bonusMultiplier: 2.2,
            buildDays: 2
        },
        airforce: {
            name: "جنگنده شکاری",
            cost: { money: 150, oil: 25, steel: 18, electricity: 15 },
            maintenance: { money: 14, oil: 8 },
            attack: 120, defense: 70, counters: "tank", bonusMultiplier: 2.5,
            buildDays: 3
        },
        nuclear: {
            name: "کلاهک هسته‌ای",
            cost: { money: 1200, uranium: 50, electricity: 100, steel: 40 },
            maintenance: { money: 35, uranium: 2 },
            attack: 2000, defense: 0, counters: null, bonusMultiplier: 1.0,
            buildDays: 7
        }
    }
};
