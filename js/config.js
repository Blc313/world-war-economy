// js/config.js - قوانین پایه اقتصاد، منابع و ارتش بازی

const GAME_CONFIG = {
    tickRate: 3000, // هر 3 ثانیه معادل 1 روز در بازی است
    startingDate: new Date(2026, 0, 1),

    // قیمت پایه منابع در بازار جهانی (به میلیون دلار)
    basePrices: {
        oil: 75,         // نفت (بشکه)
        gas: 45,         // گاز طبیعی
        electricity: 30, // برق (مگاوات)
        uranium: 500,    // اورانیوم غنی‌شده (هسته‌ای)
        food: 20         // مواد غذایی (برای کنترل شورش مردم)
    },

    // هزینه ساخت و نگهداری هر واحد نظامی
    militaryUnits: {
        infantry: {
            name: "پیاده‌نظام",
            cost: { money: 10, food: 2, electricity: 1 },
            maintenance: { money: 1, food: 1 },
            attack: 10,
            defense: 15
        },
        tank: {
            name: "لشکر زرهی (تانک)",
            cost: { money: 50, oil: 10, electricity: 5 },
            maintenance: { money: 5, oil: 3 },
            attack: 45,
            defense: 35
        },
        airforce: {
            name: "نیروی هوایی (جنگنده)",
            cost: { money: 120, oil: 25, electricity: 15 },
            maintenance: { money: 12, oil: 8 },
            attack: 90,
            defense: 50
        },
        nuclear: {
            name: "کلاهک هسته‌ای",
            cost: { money: 1000, uranium: 50, electricity: 100 },
            maintenance: { money: 30, uranium: 2 },
            attack: 1000,
            defense: 0
        }
    }
};
