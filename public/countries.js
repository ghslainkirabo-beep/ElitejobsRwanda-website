// Elite Jobs Rwanda — the countries a job can be in. Shared by the website, its back-end and the Hub.
// code: ISO 3166 letters · cur: the money people are paid in there · ll: [latitude, longitude] of the main city (for the route map)
(function (root) {
  'use strict';
  const LIST = [
    ['RW', 'Rwanda', 'Rwanda', 'U Rwanda', 'RWF', 'Kigali', [-1.95, 30.06]],
    ['AE', 'United Arab Emirates', 'Émirats arabes unis', 'Leta Zunze Ubumwe z’Abarabu', 'AED', 'Dubai', [25.2, 55.27]],
    ['QA', 'Qatar', 'Qatar', 'Katari', 'QAR', 'Doha', [25.29, 51.53]],
    ['SA', 'Saudi Arabia', 'Arabie saoudite', 'Arabiya Sawudite', 'SAR', 'Riyadh', [24.71, 46.68]],
    ['KW', 'Kuwait', 'Koweït', 'Koweti', 'KWD', 'Kuwait City', [29.38, 47.99]],
    ['OM', 'Oman', 'Oman', 'Omani', 'OMR', 'Muscat', [23.59, 58.41]],
    ['BH', 'Bahrain', 'Bahreïn', 'Bahereyini', 'BHD', 'Manama', [26.23, 50.59]],
    ['JO', 'Jordan', 'Jordanie', 'Yorudaniya', 'JOD', 'Amman', [31.95, 35.93]],
    ['IL', 'Israel', 'Israël', 'Isirayeli', 'ILS', 'Tel Aviv', [32.09, 34.78]],
    ['TR', 'Türkiye', 'Turquie', 'Turukiya', 'TRY', 'Istanbul', [41.01, 28.98]],
    ['PL', 'Poland', 'Pologne', 'Polonye', 'PLN', 'Warsaw', [52.23, 21.01]],
    ['DE', 'Germany', 'Allemagne', 'Ubudage', 'EUR', 'Berlin', [52.52, 13.4]],
    ['FR', 'France', 'France', 'Ubufaransa', 'EUR', 'Paris', [48.86, 2.35]],
    ['BE', 'Belgium', 'Belgique', 'Ububiligi', 'EUR', 'Brussels', [50.85, 4.35]],
    ['NL', 'Netherlands', 'Pays-Bas', 'Ubuholandi', 'EUR', 'Amsterdam', [52.37, 4.9]],
    ['GB', 'United Kingdom', 'Royaume-Uni', 'Ubwongereza', 'GBP', 'London', [51.51, -0.13]],
    ['IE', 'Ireland', 'Irlande', 'Irilande', 'EUR', 'Dublin', [53.35, -6.26]],
    ['CA', 'Canada', 'Canada', 'Kanada', 'CAD', 'Toronto', [43.65, -79.38]],
    ['US', 'United States', 'États-Unis', 'Leta Zunze Ubumwe z’Amerika', 'USD', 'New York', [40.71, -74.01]],
    ['AU', 'Australia', 'Australie', 'Ositaraliya', 'AUD', 'Sydney', [-33.87, 151.21]],
    ['JP', 'Japan', 'Japon', 'Ubuyapani', 'JPY', 'Tokyo', [35.68, 139.69]],
    ['KR', 'South Korea', 'Corée du Sud', 'Koreya y’Epfo', 'KRW', 'Seoul', [37.57, 126.98]],
    ['CN', 'China', 'Chine', 'Ubushinwa', 'CNY', 'Beijing', [39.9, 116.4]],
    ['KE', 'Kenya', 'Kenya', 'Kenya', 'KES', 'Nairobi', [-1.29, 36.82]],
    ['UG', 'Uganda', 'Ouganda', 'Uganda', 'UGX', 'Kampala', [0.35, 32.58]],
    ['TZ', 'Tanzania', 'Tanzanie', 'Tanzaniya', 'TZS', 'Dar es Salaam', [-6.79, 39.21]],
    ['BI', 'Burundi', 'Burundi', 'Uburundi', 'BIF', 'Bujumbura', [-3.38, 29.36]],
    ['CD', 'DR Congo', 'RD Congo', 'Kongo (RDC)', 'USD', 'Goma', [-1.68, 29.22]],
    ['ZA', 'South Africa', 'Afrique du Sud', 'Afurika y’Epfo', 'ZAR', 'Johannesburg', [-26.2, 28.05]]
  ];
  const BY = {}; LIST.forEach(([code, en, fr, rw, cur, city, ll]) => { BY[code] = { code, en, fr, rw, cur, city, ll } });
  const CURS = ['RWF', 'USD', 'EUR'].concat(LIST.map(x => x[4])).filter((c, i, a) => a.indexOf(c) === i);
  const code = c => { c = String(c || '').toUpperCase().trim(); return BY[c] ? c : '' };
  const api = { LIST: LIST.map(x => BY[x[0]]), BY, CURS, code, cur: c => (BY[code(c)] || BY.RW).cur, name: (c, l) => { const x = BY[code(c)]; return x ? (x[l] || x.en) : '' } };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.EJCTRY = api;
})(typeof window !== 'undefined' ? window : this);
