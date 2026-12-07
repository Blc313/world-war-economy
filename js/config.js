// js/config.js - قوانین کامل اقتصاد، کارخانه‌ها و سیستم برتری نظامی

const GAME_CONFIG = {
    tickRate: 3000,
    startingDate: new Date(2026, 0, 1),

    basePrices: {
        oil: 75,
        gas: 45,
        electricity: 30,
        steel: 60,       // فولاد و قطعات صنعتی (تولید کارخانه‌ها)
        uranium: 500,
        food: 20
    },

    // ۵ رده نیروی نظامی با سیستم برتری تاکتیکی (Rock-Paper-Scissors)
    militaryUnits: {
        militia: {
            name: "نیروی نامنظم (چریک)",
            cost: { money: 4, food: 1 },
            maintenance: { money: 0.5, food: 0.5 },
            attack: 5,
            defense: 9,
            counters: null,
            bonusMultiplier: 1.0
        },
        infantry: {
            name: "پیاده‌نظام مسلح",
            cost: { money: 12, food: 2, steel: 1 },
            maintenance: { money: 1, food: 1 },
            attack: 14,
            defense: 16,
            counters: "militia", // برتری شدید روی نیروی نامنظم
            bonusMultiplier: 2.5
        },
        apc: {
            name: "نفربر زرهی",
            cost: { money: 35, oil: 5, steel: 4 },
            maintenance: { money: 3, oil: 2 },
            attack: 32,
            defense: 30,
            counters: "infantry", // برتری شدید روی پیاده‌نظام
            bonusMultiplier: 2.0
        },
        tank: {
            name: "تانک سنگین",
            cost: { money: 70, oil: 12, steel: 10 },
            maintenance: { money: 6, oil: 4 },
            attack: 65,
            defense: 55,
            counters: "apc", // شکارچی نفربر زرهی
            bonusMultiplier: 2.2
        },
        airforce: {
            name: "جنگنده شکاری",
            cost: { money: 150, oil: 25, steel: 18, electricity: 15 },
            maintenance: { money: 14, oil: 8 },
            attack: 120,
            defense: 70,
            counters: "tank", // شکارچی تانک از آسمان
            bonusMultiplier: 2.5
        },
        nuclear: {
            name: "کلاهک هسته‌ای",
            cost: { money: 1200, uranium: 50, electricity: 100, steel: 40 },
            maintenance: { money: 35, uranium: 2 },
            attack: 2000,
            defense: 0,
            counters: null,
            bonusMultiplier: 1.0
        }
    }
};
