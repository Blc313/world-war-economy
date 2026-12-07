// js/covert_tech.js - سیستم جاسوسی، کودتا، جنگ سایبری و درخت فناوری (R&D)

class CovertAndTechEngine {
    constructor(countries) {
        this.countries = countries;
        // سطح فناوری‌های بازیکن
        this.techLevels = {
            missileDefense: 0, // پدافند ضداتمی (هر سطح 30% شانس رهگیری بمب اتم، حداکثر 90%)
            droneWarfare: 0,   // فناوری پهپاد (هر سطح +15% قدرت تهاجمی ارتش)
            cleanFusion: 0     // همجوشی هسته‌ای (هر سطح +30 برق روزانه رایگان)
        };
    }

    // انجام عملیات جاسوسی علیه کشور هدف
    executeCovertOp(attackerId, targetId, opType) {
        if (attackerId === targetId) return { success: false, message: "هدف نامعتبر!" };
        const attacker = this.countries[attackerId];
        const target = this.countries[targetId];
        const targetName = target.name.split(" (")[0];

        const ops = {
            coup: { name: "تحریک شورش و کودتا", cost: 2500, successChance: 0.65 },
            sabotage: { name: "خرابکاری در زیرساخت‌ها", cost: 1800, successChance: 0.75 },
            cyber: { name: "حمله سایبری به پدافند", cost: 1500, successChance: 0.80 }
        };

        const op = ops[opType];
        if (!op) return { success: false, message: "عملیات نامعتبر." };
        if (attacker.money < op.cost) {
            return { success: false, message: `بودجه اطلاعاتی کافی نیست! (نیاز به ${op.cost}M$)` };
        }

        attacker.money -= op.cost;

        // بررسی موفقیت عملیات
        if (Math.random() > op.successChance) {
            attacker.stability = Math.max(0, attacker.stability - 4);
            return {
                success: true,
                message: `🕵️ عملیات لو رفت! جاسوسان شما در ${targetName} دستگیر شدند و رسوایی دیپلماتیک به بار آمد.`
            };
        }

        if (opType === 'coup') {
            target.stability = Math.max(0, target.stability - 22);
            if (target.stability <= 15) {
                // سقوط دولت هدف و الحاق بدون جنگ!
                target.ownerId = attackerId;
                target.color = attacker.color;
                target.flag = attacker.flag;
                target.name = `${targetName} (دولت دست‌نشانده ${attacker.name.split(" (")[0]})`;
                target.stability = 55;
                return {
                    success: true,
                    coupSuccess: true,
                    message: `🔥 کودتای موفق! دولت ${targetName} سرنگون شد و بدون جنگ به قلمرو شما پیوست!`
                };
            }
            return {
                success: true,
                message: `🕵️ شورش خیابانی در ${targetName}! ثبات داخلی دشمن ۲۲٪ سقوط کرد (ثبات فعلی: ${Math.round(target.stability)}%).`
            };
        }

        if (opType === 'sabotage') {
            for (const res of ['oil', 'steel', 'electricity']) {
                target.production[res] = Math.max(1, Math.floor(target.production[res] * 0.70));
            }
            return {
                success: true,
                message: `💣 انفجار در تاسیسات ${targetName}! ۳۰٪ از ظرفیت تولید نفت، برق و فولاد دشمن نابود شد.`
            };
        }

        if (opType === 'cyber') {
            target.military.airforce = Math.floor(target.military.airforce * 0.75);
            target.stability = Math.max(0, target.stability - 6);
            return {
                success: true,
                message: `💻 حمله سایبری موفق به ${targetName}! ۲۵٪ ناوگان هوایی و پدافند دشمن از کار افتاد.`
            };
        }
    }

    // تحقیق و ارتقای فناوری
    researchTech(countryId, techKey) {
        const c = this.countries[countryId];
        const specs = {
            missileDefense: { name: "سامانه پدافند ضداتمی", cost: 4500, maxLevel: 3 },
            droneWarfare: { name: "فناوری پهپاد رزمی", cost: 3500, maxLevel: 4 },
            cleanFusion: { name: "رآکتور همجوشی انرژی", cost: 4000, maxLevel: 3 }
        };

        const spec = specs[techKey];
        if (!spec) return { success: false, message: "فناوری نامعتبر." };
        if (this.techLevels[techKey] >= spec.maxLevel) {
            return { success: false, message: "این فناوری به حداکثر سطح رسیده است!" };
        }
        if (c.money < spec.cost) {
            return { success: false, message: `بودجه تحقیقاتی کافی نیست! (${spec.cost}M$)` };
        }

        c.money -= spec.cost;
        this.techLevels[techKey] += 1;

        if (techKey === 'cleanFusion') {
            c.production.electricity += 35;
        }

        return {
            success: true,
            message: `🔬 دستاورد علمی: ${spec.name} به سطح ${this.techLevels[techKey]} ارتقا یافت!`
        };
    }
}
