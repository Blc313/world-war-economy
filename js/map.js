// js/map.js - نقشه تعاملی جهان با رفع قطعی مشکل سایز و نمایش

class WorldMap {
    constructor(countries, onCountrySelect) {
        this.countries = countries;
        this.onCountrySelect = onCountrySelect;
        this.selectedCountryId = null;
        this.geoJsonLayer = null;
        this.map = null;
    }

    async init() {
        this.map = L.map('world-map', {
            center: [28, 45],
            zoom: 2.3,
            minZoom: 2,
            maxZoom: 6,
            zoomControl: true,
            attributionControl: false
        });

        try {
            const response = await fetch('./data/world.json');
            if (!response.ok) throw new Error("خطا در خواندن فایل نقشه");
            const geoData = await response.json();

            geoData.features.forEach(f => {
                // پشتیبانی از فرمت‌های مختلف کد کشور در فایل GeoJSON
                const iso = f.id || (f.properties && (f.properties.ISO_A3 || f.properties['ISO3166-1-Alpha-3']));
                const name = f.properties && (f.properties.name || f.properties.ADMIN || iso);
                if (iso && iso !== "-99") {
                    f.id = iso;
                    ensureCountryExists(iso, name);
                    if (!this.countries[iso]) {
                        this.countries[iso] = JSON.parse(JSON.stringify(COUNTRIES_DATA[iso]));
                    }
                }
            });

            this.geoJsonLayer = L.geoJSON(geoData, {
                style: (feature) => this.getCountryStyle(feature),
                onEachFeature: (feature, layer) => this.bindCountryEvents(feature, layer)
            }).addTo(this.map);

        } catch (error) {
            console.error("خطای نقشه:", error);
        }
    }

    getCountryStyle(feature) {
        const isoCode = feature.id;
        const country = this.countries[isoCode];
        const isSelected = (this.selectedCountryId === isoCode);

        return {
            fillColor: country ? country.color : '#334155',
            weight: isSelected ? 2.5 : 1,
            opacity: 1,
            color: isSelected ? '#ffffff' : '#090d14',
            fillOpacity: isSelected ? 0.95 : 0.75
        };
    }

    bindCountryEvents(feature, layer) {
        const isoCode = feature.id;
        const country = this.countries[isoCode];

        layer.on({
            mouseover: (e) => {
                e.target.setStyle({ weight: 2.5, color: '#38bdf8', fillOpacity: 0.9 });
            },
            mouseout: (e) => {
                if (this.geoJsonLayer) this.geoJsonLayer.resetStyle(e.target);
            },
            click: () => {
                if (country) {
                    this.selectedCountryId = isoCode;
                    this.refreshStyles();
                    this.onCountrySelect(isoCode);
                }
            }
        });

        const label = country ? `${country.flag} ${country.name}` : (feature.properties.name || isoCode);
        layer.bindTooltip(label, { sticky: true, className: 'map-tooltip' });
    }

    refreshStyles() {
        if (this.map) this.map.invalidateSize();
        if (this.geoJsonLayer) {
            this.geoJsonLayer.setStyle((feature) => this.getCountryStyle(feature));
        }
    }
}
