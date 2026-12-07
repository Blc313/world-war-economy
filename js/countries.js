// js/countries.js - دیتابیس کشورها، منابع استراتژیک، جمعیت و نیروهای نظامی

const COUNTRIES_DATA = {
    IRN: {
        id: "IRN",
        name: "ایران",
        flag: "🇮🇷",
        color: "#2ecc71",
        population: 89000000,
        stability: 75, // درصد ثبات و رضایت مردم (زیر 30 شورش می‌شود)
        taxRate: 0.15, // نرخ مالیات (15%)
        money: 15000,  // خزانه (میلیون دلار)
        resources: {
            oil: 500,
            gas: 800,
            electricity: 300,
            uranium: 60,
            food: 400
        },
        // تولید روزانه منهای مصرف داخلی
        production: {
            oil: 45,
            gas: 65,
            electricity: 25,
            uranium: 3,
            food: 30
        },
        consumption: {
            oil: 20,
            gas: 35,
            electricity: 22,
            uranium: 0,
            food: 32 // نیاز به واردات جزئی یا ساخت مزرعه دارد
        },
        military: {
            infantry: 400,
            tank: 80,
            airforce: 30,
            nuclear: 0
        }
    },
    USA: {
        id: "USA",
        name: "ایالات متحده",
        flag: "🇺🇸",
        color: "#3498db",
        population: 335000000,
        stability: 82,
        taxRate: 0.22,
        money: 85000,
        resources: {
            oil: 900,
            gas: 950,
            electricity: 1200,
            uranium: 200,
            food: 1500
        },
        production: {
            oil: 90,
            gas: 85,
            electricity: 110,
            uranium: 8,
            food: 120
        },
        consumption: {
            oil: 85,
            gas: 75,
            electricity: 105,
            uranium: 4,
            food: 95
        },
        military: {
            infantry: 600,
            tank: 200,
            airforce: 150,
            nuclear: 15
        }
    },
    RUS: {
        id: "RUS",
        name: "روسیه",
        flag: "🇷🇺",
        color: "#e74c3c",
        population: 144000000,
        stability: 78,
        taxRate: 0.18,
        money: 40000,
        resources: {
            oil: 1100,
            gas: 1400,
            electricity: 600,
            uranium: 350,
            food: 800
        },
        production: {
            oil: 80,
            gas: 95,
            electricity: 55,
            uranium: 12,
            food: 65
        },
        consumption: {
            oil: 40,
            gas: 50,
            electricity: 48,
            uranium: 5,
            food: 50
        },
        military: {
            infantry: 550,
            tank: 250,
            airforce: 110,
            nuclear: 18
        }
    },
    CHN: {
        id: "CHN",
        name: "چین",
        flag: "🇨🇳",
        color: "#f1c40f",
        population: 1410000000,
        stability: 85,
        taxRate: 0.20,
        money: 75000,
        resources: {
            oil: 400,
            gas: 350,
            electricity: 1400,
            uranium: 150,
            food: 1200
        },
        production: {
            oil: 35,
            gas: 30,
            electricity: 140,
            uranium: 6,
            food: 130
        },
        consumption: {
            oil: 95, // وابستگی شدید به واردات نفت
            gas: 65,
            electricity: 135,
            uranium: 3,
            food: 145
        },
        military: {
            infantry: 900,
            tank: 180,
            airforce: 120,
            nuclear: 8
        }
    },
    DEU: {
        id: "DEU",
        name: "آلمان",
        flag: "🇩🇪",
        color: "#9b59b6",
        population: 84000000,
        stability: 84,
        taxRate: 0.25,
        money: 55000,
        resources: {
            oil: 150,
            gas: 120,
            electricity: 500,
            uranium: 30,
            food: 500
        },
        production: {
            oil: 5,
            gas: 8,
            electricity: 48,
            uranium: 1,
            food: 42
        },
        consumption: {
            oil: 35,
            gas: 40, // وابستگی شدید به واردات گاز
            electricity: 45,
            uranium: 0,
            food: 38
        },
        military: {
            infantry: 200,
            tank: 70,
            airforce: 45,
            nuclear: 0
        }
    },
    SAU: {
        id: "SAU",
        name: "عربستان سعودی",
        flag: "🇸🇦",
        color: "#1abc9c",
        population: 36000000,
        stability: 80,
        taxRate: 0.10,
        money: 60000,
        resources: {
            oil: 1500,
            gas: 600,
            electricity: 250,
            uranium: 10,
            food: 150
        },
        production: {
            oil: 95,
            gas: 40,
            electricity: 22,
            uranium: 0,
            food: 10
        },
        consumption: {
            oil: 25,
            gas: 20,
            electricity: 20,
            uranium: 0,
            food: 25 // نیاز شدید به واردات غذا
        },
        military: {
            infantry: 180,
            tank: 65,
            airforce: 55,
            nuclear: 0
        }
    }
};
