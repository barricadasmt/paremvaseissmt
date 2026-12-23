/* Χάρτης και λίστα. Τα δεδομένα διαβάζονται από το data/data.js (json__1). */
(function () {
    'use strict';

    var $ = function (id) { return document.getElementById(id); };
    var mobile = window.matchMedia('(max-width: 760px)');
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var ATTICA = L.latLngBounds([37.86, 23.52], [38.14, 23.92]);
    var NO_YEAR = 'Χωρίς έτος';

    // πεζά, χωρίς τόνους, για την αναζήτηση
    function plain(s) {
        return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ς/g, 'σ');
    }
    function el(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text) n.textContent = text;
        return n;
    }

    /* ---------- Τα μπλοκ του χάρτη: αξονομετρικά, όπως τα γράμματα του λογότυπου ---------- */
    function block(half, height, count, on) {
        var d = half / 2, w = half * 2, h = height + d * 2, courses = '', label = '';
        var pt = function (x, y) { return x + ' ' + y; };
        var top = 'M' + pt(half, 0) + 'L' + pt(w, d) + 'L' + pt(half, 2 * d) + 'L' + pt(0, d) + 'Z';
        var left = 'M' + pt(0, d) + 'L' + pt(half, 2 * d) + 'V' + h + 'L' + pt(0, d + height) + 'Z';
        var right = 'M' + pt(half, 2 * d) + 'L' + pt(w, d) + 'V' + (d + height) + 'L' + pt(half, h) + 'Z';
        if (count) {
            // σειρές από μπλοκ στη δεξιά πλευρά· ο αριθμός στην αριστερή
            for (var y = 11; y < height - 4; y += 11) {
                courses += '<path class="course" d="M' + pt(half, 2 * d + y) + 'L' + pt(w, d + y) + '"/>';
            }
            label = '<text transform="matrix(1 .5 0 1 ' + half / 2 + ' ' + (d * 1.5 + height / 2 + 6.5) + ')">' + count + '</text>';
        }
        return L.divIcon({
            className: 'block' + (on ? ' on' : ''),
            html: '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true"><path d="' + left + '"/><path d="' + right + '"/><path d="' + top + '"/>' + courses + label + '</svg>',
            iconSize: [w, h],
            iconAnchor: [half, h - d],
            tooltipAnchor: [0, -h + d]
        });
    }
    var ICON = block(12, 13, 0, false), ICON_ON = block(15, 17, 0, true);

    /* ---------- Δεδομένα ---------- */
    var companies = json__1.features.filter(function (f) { return f.geometry; }).map(function (f, i) {
        var p = f.properties, c = f.geometry.coordinates;
        return {
            i: i,
            name: String(p.Name || '').trim(),
            text: String(p.info_description || '').trim(),
            links: String(p.info_link || '').match(/https?:\/\/\S+/g) || [],
            year: String(p.info_etos || '').trim() || NO_YEAR,
            outcome: String(p.ekvasi || '').trim(),
            search: plain(p.Name + ' ' + p.info_description),
            latlng: L.latLng(c[1], c[0])
        };
    });
    companies.sort(function (a, b) {
        if (a.year !== b.year) {
            if (a.year === NO_YEAR) return 1;
            if (b.year === NO_YEAR) return -1;
            return b.year.localeCompare(a.year, 'el', { numeric: true });
        }
        return a.name.localeCompare(b.name, 'el');
    });
    var ALL = L.latLngBounds(companies.map(function (c) { return c.latlng; }));

    /* ---------- Χάρτης ---------- */
    var map = L.map('map', { zoomControl: false, minZoom: 5, maxZoom: 19 });
    map.fitBounds(ALL, { padding: [70, 70] });
    new L.Hash(map);
    map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        className: 'basemap',
        maxZoom: 19
    }).addTo(map);
    L.control.zoom({ position: 'topright', zoomInTitle: 'Μεγέθυνση', zoomOutTitle: 'Σμίκρυνση' }).addTo(map);
    new L.Control.Geocoder({
        collapsed: true, position: 'topright',
        placeholder: 'Περιοχή ή διεύθυνση', errorMessage: 'Δεν βρέθηκε. Δοκίμασε άλλη διεύθυνση.'
    }).addTo(map);
    var geo = document.querySelector('.leaflet-control-geocoder-icon');
    if (geo) { geo.title = 'Αναζήτηση περιοχής'; geo.setAttribute('aria-label', geo.title); }

    var selected = null;
    var cluster = L.markerClusterGroup({
        showCoverageOnHover: false,
        maxClusterRadius: 48,
        spiderfyDistanceMultiplier: 2,
        animate: !calm,
        iconCreateFunction: function (c) {
            var n = c.getChildCount();
            var on = !!selected && c.getAllChildMarkers().indexOf(selected.marker) > -1;
            return block(n > 9 ? 20 : 16, 22 + Math.min(48, Math.round(Math.sqrt(n) * 6)), n, on);
        }
    }).addTo(map);
    companies.forEach(function (c) {
        c.marker = L.marker(c.latlng, { icon: ICON, alt: c.name })
            .bindTooltip(el('span', '', c.name), { className: 'name', direction: 'top' })
            .on('click', function () { select(c, 'map'); });
    });

    $('viewAttica').onclick = function () { map.fitBounds(ATTICA); };
    $('viewAll').onclick = function () { map.fitBounds(ALL, { padding: [70, 70] }); };

    /* ---------- Λίστα ---------- */
    companies.forEach(function (c) {
        var item = el('article', 'item'), h = el('h3'), b = el('button', '', c.name), d = el('div', 'details');
        b.type = 'button';
        b.setAttribute('aria-expanded', 'false');
        b.setAttribute('aria-controls', 'd' + c.i);
        b.onclick = function () { select(selected === c ? null : c, 'list'); };
        h.append(b);
        d.id = 'd' + c.i;
        d.hidden = true;
        if (c.text) d.append(el('p', 'text', c.text));
        if (c.outcome) d.append(el('p', 'outcome', 'Έκβαση: ' + c.outcome));
        var links = el('div', 'links');
        c.links.forEach(function (url) {
            var a = el('a', '', 'Ανακοινώσεις Σωματείου');
            a.href = url; a.target = '_blank'; a.rel = 'noopener';
            links.append(a);
        });
        var show = el('button', 'show-map', 'Δες στον χάρτη');
        show.type = 'button';
        show.onclick = function () { $('mapWrap').scrollIntoView(); };
        links.append(show);
        d.append(links);
        item.append(h, d);
        c.item = item; c.button = b; c.details = d;
    });

    function mark(c, on) {
        c.item.classList.toggle('open', on);
        c.button.setAttribute('aria-expanded', String(on));
        c.details.hidden = !on;
        c.marker.setIcon(on ? ICON_ON : ICON).setZIndexOffset(on ? 1000 : 0);
    }

    function select(c, from) {
        var before = c && from === 'list' ? c.button.getBoundingClientRect().top : 0;
        if (selected) mark(selected, false);
        selected = c;
        if (c) mark(c, true);
        cluster.refreshClusters();

        var picked = $('picked');
        picked.hidden = !c;
        if (!c) return;
        picked.replaceChildren(c.name, el('span', '', 'Διάβασε τι έγινε'));

        if (from === 'map') {
            if (!mobile.matches) c.item.scrollIntoView({ block: 'start' });
            return;
        }
        // αν έκλεισε κάτι πιο πάνω, η εταιρεία μένει εκεί που πατήθηκε
        (mobile.matches ? window : $('panel')).scrollBy({ top: c.button.getBoundingClientRect().top - before, behavior: 'instant' });
        map.setView(c.latlng, Math.max(map.getZoom(), 15), { animate: !calm });
        map.once('moveend', function () {
            if (selected === c && !c.marker._icon) cluster.zoomToShowLayer(c.marker);
        });
    }
    $('picked').onclick = function () { if (selected) selected.item.scrollIntoView({ block: 'start' }); };

    /* ---------- Φίλτρα ---------- */
    var years = [];
    companies.forEach(function (c) { if (years.indexOf(c.year) < 0) years.push(c.year); });
    years.forEach(function (y) { $('year').append(new Option(y, y)); });

    function render() {
        var words = plain($('q').value).split(/\s+/).filter(Boolean), year = $('year').value;
        var found = companies.filter(function (c) {
            return (!year || c.year === year) && words.every(function (w) { return c.search.indexOf(w) > -1; });
        });
        if (selected && found.indexOf(selected) < 0) select(null);

        var out = document.createDocumentFragment(), last = null;
        found.forEach(function (c) {
            if (c.year !== last) { out.append(el('h2', 'year', c.year)); last = c.year; }
            out.append(c.item);
        });
        if (!found.length) {
            var box = el('div', 'empty'), clear = el('button', '', 'Δείξε όλες τις εταιρείες');
            clear.type = 'button';
            clear.onclick = function () { $('q').value = ''; $('year').value = ''; render(); $('q').focus(); };
            box.append(el('p', '', 'Καμία εταιρεία δεν ταιριάζει με την αναζήτηση.'), clear);
            out.append(box);
        }
        $('list').replaceChildren(out);
        $('count').textContent = found.length === 1 ? '1 εταιρεία' : found.length + ' εταιρείες';
        cluster.clearLayers();
        cluster.addLayers(found.map(function (c) { return c.marker; }));
    }
    $('q').addEventListener('input', render);
    $('year').addEventListener('change', render);
    render();
})();
