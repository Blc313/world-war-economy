// js/countries.js - دیتابیس قدرت‌ها + مساحت واقعی + تولید خودکار کل کشورهای جهان

const COUNTRIES_DATA = {
    IRN: { id: "IRN", name: "ایران", flag: "🇮🇷", color: "#2ecc71", area: 1648, population: 89000000, stability: 78, taxRate: 0.15, money: 22000, resources: { oil: 600, gas: 900, electricity: 350, steel: 200, uranium: 80, food: 400 }, production: { oil: 50, gas: 70, electricity: 30, steel: 18, uranium: 5, food: 35 }, consumption: { oil: 20, gas: 35, electricity: 25, steel: 10, uranium: 0, food: 30 }, military: { militia: 300, infantry: 350, apc: 120, tank: 80, airforce: 35, nuclear: 0 }, allies: [], sanctionedBy: [], ownerId: "IRN" },
    USA: { id: "USA", name: "ایالات متحده", flag: "🇺🇸", color: "#3498db", area: 9833, population: 335000000, stability: 82, taxRate: 0.22, money: 90000, resources: { oil: 900, gas: 950, electricity: 1200, steel: 800, uranium: 200, food: 1500 }, production: { oil: 90, gas: 85, electricity: 110, steel: 75, uranium: 8, food: 120 }, consumption: { oil: 85, gas: 75, electricity: 105, steel: 55, uranium: 4, food: 95 }, military: { militia: 100, infantry: 500, apc: 250, tank: 200, airforce: 150, nuclear: 15 }, allies: [], sanctionedBy: [], ownerId: "USA" },
    RUS: { id: "RUS", name: "روسیه", flag: "🇷🇺", color: "#e74c3c", area: 17098, population: 144000000, stability: 78, taxRate: 0.18, money: 48000, resources: { oil: 1100, gas: 1400, electricity: 600, steel: 650, uranium: 350, food: 800 }, production: { oil: 80, gas: 95, electricity: 55, steel: 60, uranium: 12, food: 65 }, consumption: { oil: 40, gas: 50, electricity: 48, steel: 40, uranium: 5, food: 50 }, military: { militia: 200, infantry: 450, apc: 220, tank: 250, airforce: 110, nuclear: 18 }, allies: [], sanctionedBy: [], ownerId: "RUS" },
    CHN: { id: "CHN", name: "چین", flag: "🇨🇳", color: "#f1c40f", area: 9596, population: 1410000000, stability: 85, taxRate: 0.20, money: 80000, resources: { oil: 400, gas: 350, electricity: 1400, steel: 1100, uranium: 150, food: 1200 }, production: { oil: 35, gas: 30, electricity: 140, steel: 110, uranium: 6, food: 130 }, consumption: { oil: 95, gas: 65, electricity: 135, steel: 80, uranium: 3, food: 145 }, military: { militia: 400, infantry: 700, apc: 240, tank: 180, airforce: 120, nuclear: 8 }, allies: [], sanctionedBy: [], ownerId: "CHN" },
    DEU: { id: "DEU", name: "آلمان", flag: "🇩🇪", color: "#9b59b6", area: 357, population: 84000000, stability: 84, taxRate: 0.25, money: 58000, resources: { oil: 150, gas: 120, electricity: 500, steel: 450, uranium: 30, food: 500 }, production: { oil: 5, gas: 8, electricity: 48, steel: 45, uranium: 1, food: 42 }, consumption: { oil: 35, gas: 40, electricity: 45, steel: 30, uranium: 0, food: 38 }, military: { militia: 50, infantry: 180, apc: 90, tank: 70, airforce: 45, nuclear: 0 }, allies: [], sanctionedBy: [], ownerId: "DEU" },
    SAU: { id: "SAU", name: "عربستان سعودی", flag: "🇸🇦", color: "#1abc9c", area: 2149, population: 36000000, stability: 80, taxRate: 0.10, money: 65000, resources: { oil: 1500, gas: 600, electricity: 250, steel: 120, uranium: 10, food: 150 }, production: { oil: 95, gas: 40, electricity: 22, steel: 10, uranium: 0, food: 10 }, consumption: { oil: 25, gas: 20, electricity: 20, steel: 12, uranium: 0, food: 25 }, military: { militia: 60, infantry: 150, apc: 80, tank: 65, airforce: 55, nuclear: 0 }, allies: [], sanctionedBy: [], ownerId: "SAU" },
    TUR: { id: "TUR", name: "ترکیه", flag: "🇹🇷", color: "#e67e22", area: 783, population: 85000000, stability: 74, taxRate: 0.18, money: 25000, resources: { oil: 120, gas: 100, electricity: 320, steel: 280, uranium: 5, food: 450 }, production: { oil: 8, gas: 6, electricity: 28, uranium: 0, food: 38 }, consumption: { oil: 25, gas: 24, electricity: 26, uranium: 0, food: 35 }, military: { militia: 150, infantry: 320, apc: 110, tank: 85, airforce: 40, nuclear: 0 }, allies: [], sanctionedBy: [], ownerId: "TUR" },
    IRQ: { id: "IRQ", name: "عراق", flag: "🇮🇶", color: "#16a085", area: 438, population: 44000000, stability: 65, taxRate: 0.12, money: 16000, resources: { oil: 800, gas: 300, electricity: 150, steel: 80, uranium: 0, food: 180 }, production: { oil: 55, gas: 20, electricity: 12, steel: 6, uranium: 0, food: 14 }, consumption: { oil: 15, gas: 12, electricity: 15, uranium: 0, food: 18 }, military: { militia: 180, infantry: 160, apc: 50, tank: 40, airforce: 15, nuclear: 0 }, allies: [], sanctionedBy: [], ownerId: "IRQ" }
};

function ensureCountryExists(isoCode, englishName) {
    if (!isoCode || COUNTRIES_DATA[isoCode]) return;
    const palette = ["#34495e", "#2c3e50", "#4b6584", "#3867d6", "#20bf6b", "#eb3b5a", "#fa8231", "#8854d0", "#0fb9b1", "#a55eea"];
    const randomColor = palette[Math.floor(Math.random() * palette.length)];

    COUNTRIES_DATA[isoCode] = {
        id: isoCode,
        name: englishName || isoCode,
        flag: "🏳️",
        color: randomColor,
        area: Math.floor(80 + Math.random() * 900), // هزار کیلومتر مربع
        population: Math.floor(8000000 + Math.random() * 45000000),
        stability: 70,
        taxRate: 0.15,
        money: Math.floor(10000 + Math.random() * 20000),
        resources: { oil: 150, gas: 150, electricity: 200, steel: 120, uranium: 10, food: 250 },
        production: { oil: 12, gas: 12, electricity: 18, steel: 12, uranium: 1, food: 22 },
        consumption: { oil: 10, gas: 10, electricity: 16, steel: 8, uranium: 0, food: 20 },
        military: {
            militia: Math.floor(60 + Math.random() * 100),
            infantry: Math.floor(70 + Math.random() * 120),
            apc: Math.floor(20 + Math.random() * 40),
            tank: Math.floor(15 + Math.random() * 35),
            airforce: Math.floor(5 + Math.random() * 20),
            nuclear: 0
        },
        allies: [],
        sanctionedBy: [],
        ownerId: isoCode
    };
}
