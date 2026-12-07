// js/map.js - مدیریت نقشه تعاملی جهان و انتخاب کشورها

class WorldMap {
    constructor(countries, onCountrySelect) {
        this.countries = countries;
        this.onCountrySelect = onCountrySelect;
        this.selectedCountryId = null;
        this.geoJsonLayer = null;
        this.map = null;
    }

    async init() {
        // ساخت نقشه پایه با محدودیت اسکرول عمودی تا نقشه تکرار نشود
        this.map = L.map('world-map', {
            center: [28, 30],
            zoom: 2.3,
            minZoom: 2,
            maxZoom: 6,
            zoomControl: false,
            attributionControl: false
        });

        // پس‌زمینه اقیانوس‌ها با تم تاریک نظامی
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png', {
            subdomains: 'abcd',
            maxZoom: 19
        }).addTo(this.map);

        // دریافت مرزهای دقیق کشورهای جهان از منبع معتبر GeoJSON
        try {
            const response = await fetch('https://raw.githubusercontent.com/johan/world.geo.json/master/countries.geo.json');
            const geoData = await response.json();

            this.geoJsonLayer = L.geoJSON(geoData, {
                style: (feature) => this.getCountryStyle(feature),
                onEachFeature: (feature, layer) => this.bindCountryEvents(feature, layer)
            }).addTo(this.map);
        } catch (error) {
            console.error("خطا در بارگذاری نقشه:", error);
        }
    }

    // تعیین رنگ هر کشور روی نقشه
    getCountryStyle(feature) {
        const isoCode = feature.id; // کد 3 حرفی مثل IRN, USA, RUS
        const country = this.countries[isoCode];
        const isSelected = (this.selectedCountryId === isoCode);

        if (country) {
            return {
                fillColor: country.color,
                weight: isSelected ? 2.5 : 1,
                opacity: 1,
                color: isSelected ? '#ffffff' : '#1e272e',
                fillOpacity: isSelected ? 0.85 : 0.55
            };
        }

        // کشورهای بی‌طرف (که هنوز به لیست قدرت‌ها اضافه نشده‌اند)
        return {
            fillColor: '#2f3640',
            weight: 0.7,
            opacity: 0.8,
            color: '#1e272e',
            fillOpacity: 0.4
        };
    }

    // رویدادهای کلیک و هاور روی کشورها
    bindCountryEvents(feature, layer) {
        const isoCode = feature.id;
        const country = this.countries[isoCode];

        layer.on({
            mouseover: (e) => {
                const target = e.target;
                target.setStyle({
                    weight: 2,
                    color: '#00d2d3',
                    fillOpacity: 0.8
                });
            },
            mouseout: (e) => {
                if (this.geoJsonLayer) {
                    this.geoJsonLayer.resetStyle(e.target);
                }
            },
            click: () => {
                if (country) {
                    this.selectedCountryId = isoCode;
                    this.refreshStyles();
                    this.onCountrySelect(isoCode);
                } else {
                    // نمایش پیام برای کشورهای بی‌طرف
                    this.onCountrySelect(null, feature.properties.name);
                }
            }
        });

        // نمایش نام کشور در Tooltip
        const label = country ? `${country.flag} ${country.name}` : feature.properties.name;
        layer.bindTooltip(label, { sticky: true, className: 'map-tooltip' });
    }

    // به‌روزرسانی رنگ‌های نقشه پس از انتخاب یا تغییر
    refreshStyles() {
        if (this.geoJsonLayer) {
            this.geoJsonLayer.setStyle((feature) => this.getCountryStyle(feature));
        }
    }
}
