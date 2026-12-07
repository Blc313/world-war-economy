// js/global_news_sync.js - خبرگزاری زنده مشترک بین همه پلیرها و قفل سرعت عادلانه MMO

// 1. یکسان‌سازی ساعت بازی برای همه پلیرها (بر اساس زمان واقعی سرور، نه سرعت دلخواه فردی)
WorldStrategyGame.prototype.setSpeed = function(speed) {
    if (this.mmo) {
        alert("⚖️ در دنیای آنلاین مشترک، سرعت گذر زمان برای همه بازیکنان یکسان (۱x) است.");
        return;
    }
};

// همگام‌سازی تاریخ بازی بر اساس ساعت واقعی جهان (هر ۱ دقیقه واقعی = ۱ روز بازی از مبدأ 2026-01-01)
WorldStrategyGame.prototype.syncGlobalServerClock = function() {
    const epochStart = new Date("2026-12-01T00:00:00Z").getTime();
    const now = Date.now();
    const elapsedMinutes = Math.floor((now - epochStart) / 60000);
    const serverDate = new Date("2026-01-01T00:00:00Z");
    serverDate.setDate(serverDate.getDate() + Math.max(0, elapsedMinutes));
    this.currentDate = serverDate;
    this.secondsLeftInDay = 60 - (Math.floor(now / 1000) % 60);
};

// 2. ارسال اخبار مهم به سرور تا همه پلیرها همزمان ببینند
OnlineWorldEngine.prototype.broadcastGlobalNews = async function(msg, category = 'war') {
    const id = `${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const newsObj = {
        id,
        time: Date.now(),
        dateStr: this.game.currentDate.toLocaleDateString('fa-IR'),
        author: this.userName,
        msg,
        category
    };
    await this.dbPut(`global_news/${id}`, newsObj);
};

// دریافت اخبار زنده از سرور
OnlineWorldEngine.prototype.fetchGlobalNews = async function() {
    const data = await this.dbGet('global_news');
    if (!data) return;
    const list = Object.values(data)
        .sort((a, b) => b.time - a.time)
        .slice(0, 45);
    this.game.newsHistory = list;
    this.game.renderSavedNews();
};
