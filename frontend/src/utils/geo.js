// A fixed list of major US airports used for the map.
// Coordinates are public geographic facts. This list is NOT the set of airports
// the ML model supports; that needs a backend endpoint.
export const AIRPORTS = [
  { code: "ATL", name: "Hartsfield–Jackson Atlanta", lat: 33.6407, lng: -84.4277 },
  { code: "BOS", name: "Boston Logan", lat: 42.3656, lng: -71.0096 },
  { code: "CLT", name: "Charlotte Douglas", lat: 35.2144, lng: -80.9473 },
  { code: "DEN", name: "Denver International", lat: 39.8561, lng: -104.6737 },
  { code: "DFW", name: "Dallas/Fort Worth", lat: 32.8998, lng: -97.0403 },
  { code: "DTW", name: "Detroit Metropolitan", lat: 42.2162, lng: -83.3554 },
  { code: "EWR", name: "Newark Liberty", lat: 40.6895, lng: -74.1745 },
  { code: "IAH", name: "Houston George Bush", lat: 29.9902, lng: -95.3368 },
  { code: "JFK", name: "New York John F. Kennedy", lat: 40.6413, lng: -73.7781 },
  { code: "LAS", name: "Las Vegas Harry Reid", lat: 36.084, lng: -115.1537 },
  { code: "LAX", name: "Los Angeles International", lat: 33.9416, lng: -118.4085 },
  { code: "MCO", name: "Orlando International", lat: 28.4312, lng: -81.3081 },
  { code: "MIA", name: "Miami International", lat: 25.7959, lng: -80.287 },
  { code: "MSP", name: "Minneapolis–St. Paul", lat: 44.8848, lng: -93.2223 },
  { code: "ORD", name: "Chicago O’Hare", lat: 41.9742, lng: -87.9073 },
  { code: "PHX", name: "Phoenix Sky Harbor", lat: 33.4342, lng: -112.0116 },
  { code: "SEA", name: "Seattle–Tacoma", lat: 47.4502, lng: -122.3088 },
  { code: "SFO", name: "San Francisco International", lat: 37.6213, lng: -122.379 }
];

export const AIRPORT_BY_CODE = Object.fromEntries(
  AIRPORTS.map(airport => [airport.code, airport])
);

const toRad = degrees => (degrees * Math.PI) / 180;

// Great-circle distance in statute miles (haversine formula).
export function distanceMiles(a, b) {
  const R = 3958.8;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

// Coordinates for airports beyond the built-in list, filled in from the backend's
// airport list when it provides latitude and longitude.
const extraCoordinates = new Map(
  Object.entries({
    // Approximate public coordinates for other well-known US airports. They are used
    // only to estimate route distance, and the backend's list overrides them.
    ABQ: [35.0402, -106.6092], ANC: [61.1744, -149.9961], AUS: [30.1945, -97.6699],
    BDL: [41.9389, -72.6832], BNA: [36.1245, -86.6782], BUR: [34.2007, -118.359],
    BWI: [39.1754, -76.6683], CLE: [41.4117, -81.8499], CMH: [39.998, -82.8919],
    CVG: [39.0488, -84.6678], DAL: [32.8471, -96.8518], DCA: [38.8512, -77.0402],
    FLL: [26.0726, -80.1527], HNL: [21.3187, -157.9224], HOU: [29.6454, -95.2789],
    IAD: [38.9445, -77.4558], IND: [39.7173, -86.2944], JAX: [30.4941, -81.6879],
    LGA: [40.7769, -73.874], MCI: [39.2976, -94.7139], MDW: [41.7868, -87.7522],
    MKE: [42.9472, -87.8966], MSY: [29.9934, -90.258], OAK: [37.7213, -122.2208],
    OGG: [20.8986, -156.4305], OMA: [41.3032, -95.8941], ONT: [34.056, -117.6012],
    PBI: [26.6832, -80.0956], PDX: [45.5887, -122.5975], PHL: [39.8744, -75.2424],
    PIT: [40.4915, -80.2329], RDU: [35.8776, -78.7875], RSW: [26.5362, -81.7552],
    SAN: [32.7336, -117.1897], SAT: [29.5337, -98.4698], SJC: [37.3626, -121.929],
    SJU: [18.4394, -66.0018], SLC: [40.7884, -111.9778], SMF: [38.6954, -121.5908],
    SNA: [33.6757, -117.8682], STL: [38.7487, -90.3664], TPA: [27.9755, -82.5332]
  }).map(([code, [lat, lng]]) => [code, { code, lat, lng }])
);

export function registerAirportCoordinates(airports) {
  airports.forEach(airport => {
    if (Number.isFinite(airport.lat) && Number.isFinite(airport.lng)) {
      extraCoordinates.set(airport.code, {
        code: airport.code,
        lat: airport.lat,
        lng: airport.lng
      });
    }
  });
}

// Estimated distance between two airport codes, or null if either is unknown.
export function routeDistance(originCode, destinationCode) {
  const a = AIRPORT_BY_CODE[originCode] || extraCoordinates.get(originCode);
  const b = AIRPORT_BY_CODE[destinationCode] || extraCoordinates.get(destinationCode);
  if (!a || !b || a.code === b.code) return null;
  return distanceMiles(a, b);
}

// A gentle curve between two points, drawn as a quadratic Bézier.
// Fine for the continental US. It does not handle routes crossing the antimeridian.
export function arcPoints(from, to, steps = 80) {
  const [lat1, lng1] = from;
  const [lat2, lng2] = to;
  const dLat = lat2 - lat1;
  const dLng = lng2 - lng1;

  let offsetLat = -dLng * 0.18;
  let offsetLng = dLat * 0.18;
  if (offsetLat < 0) {
    offsetLat = -offsetLat;
    offsetLng = -offsetLng;
  }

  const cLat = (lat1 + lat2) / 2 + offsetLat;
  const cLng = (lng1 + lng2) / 2 + offsetLng;

  const points = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const u = 1 - t;
    points.push([
      u * u * lat1 + 2 * u * t * cLat + t * t * lat2,
      u * u * lng1 + 2 * u * t * cLng + t * t * lng2
    ]);
  }
  return points;
}