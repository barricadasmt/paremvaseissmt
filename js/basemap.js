/* Σκούρο γκρι υπόβαθρο: οικοδομημένη περιοχή, πράσινο, θάλασσα, όλοι οι δρόμοι και τα ονόματά τους.
   Δεδομένα από το OpenFreeMap (OpenStreetMap), χωρίς κλειδί. Τα χρώματα αλλάζουν εδώ. */
var BASEMAP_COLORS = {
    land: '#3d3d3d',      // στεριά
    built: '#373737',     // οικοδομημένη περιοχή
    green: '#36403a',     // πάρκα και δάση
    water: '#25292b',     // θάλασσα
    street: '#4e4e4e',    // μικροί δρόμοι
    road: '#6b6b6b',      // κύριοι δρόμοι
    label: '#dcdcdc',     // περιοχές
    roadLabel: '#bdbdbd'  // ονόματα δρόμων
};

function basemapLayer() {
    var c = BASEMAP_COLORS;
    var NAME = ['coalesce', ['get', 'name:el'], ['get', 'name']];
    function among(classes) { return ['in', ['get', 'class'], ['literal', classes]]; }
    function area(id, source, classes, color) {
        return { id: id, type: 'fill', source: 'osm', 'source-layer': source, filter: among(classes), paint: { 'fill-color': color } };
    }
    function road(id, classes, minzoom, color, width) {
        return {
            id: id, type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: minzoom, filter: among(classes),
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: { 'line-color': color, 'line-width': ['interpolate', ['exponential', 1.5], ['zoom']].concat(width) }
        };
    }
    function roadName(id, classes, minzoom, size) {
        return {
            id: id, type: 'symbol', source: 'osm', 'source-layer': 'transportation_name', minzoom: minzoom, filter: among(classes),
            layout: { 'symbol-placement': 'line', 'symbol-spacing': 350, 'text-field': NAME, 'text-font': ['Noto Sans Regular'], 'text-size': size },
            paint: { 'text-color': c.roadLabel, 'text-halo-color': c.built, 'text-halo-width': 1.4 }
        };
    }
    function place(classes, minzoom, maxzoom, size, font) {
        return {
            id: 'place-' + classes[0], type: 'symbol', source: 'osm', 'source-layer': 'place', minzoom: minzoom, maxzoom: maxzoom, filter: among(classes),
            layout: {
                'text-field': NAME, 'text-font': [font || 'Noto Sans Regular'], 'text-size': size, 'text-max-width': 8,
                'text-anchor': 'top', 'text-offset': [0, 0.6], 'text-padding': 6, 'symbol-sort-key': ['coalesce', ['get', 'rank'], 99]
            },
            paint: { 'text-color': c.label, 'text-halo-color': c.built, 'text-halo-width': 1.5 }
        };
    }
    var MINOR = ['minor', 'service'], MAIN = ['primary', 'secondary', 'tertiary'], BIG = ['motorway', 'trunk'];
    return L.maplibreGL({
        style: {
            version: 8,
            glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
            sources: { osm: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
            layers: [
                { id: 'land', type: 'background', paint: { 'background-color': c.land } },
                area('built', 'landuse', ['residential', 'suburb', 'neighbourhood'], c.built),
                area('wood', 'landcover', ['wood'], c.green),
                { id: 'park', type: 'fill', source: 'osm', 'source-layer': 'landcover', filter: ['in', ['get', 'subclass'], ['literal', ['park', 'garden', 'village_green', 'recreation_ground']]], paint: { 'fill-color': c.green } },
                { id: 'water', type: 'fill', source: 'osm', 'source-layer': 'water', paint: { 'fill-color': c.water } },
                road('streets', MINOR, 12, c.street, [12, 0.5, 14, 1.8, 18, 11]),
                road('roads', MAIN, 8, c.road, [8, 0.3, 11, 1, 14, 3.4, 18, 16]),
                road('highways', BIG, 5, c.road, [5, 0.5, 11, 2, 14, 4.5, 18, 20]),
                roadName('street-names', MINOR, 15, 11.5),
                roadName('road-names', MAIN.concat(BIG), 12.5, 12.5),
                place(['neighbourhood', 'quarter'], 13.5, 17, 12),
                place(['suburb'], 11, 17, 13),
                place(['village'], 10.5, 15, 12.5),
                place(['town'], 8.5, 15, 13.5),
                place(['city'], 4, 14, ['interpolate', ['linear'], ['zoom'], 5, 14, 12, 21], 'Noto Sans Bold')
            ]
        },
        attributionControl: {
            customAttribution: '<a href="https://openfreemap.org">OpenFreeMap</a> &copy; <a href="https://www.openmaptiles.org/">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        }
    });
}
