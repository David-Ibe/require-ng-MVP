export interface CurrencyInfo {
  code: string;
  name: string;
  symbol: string;
  country: string; // ISO 2-letter for flags
  color: string;
  popular?: boolean;
  region?: "Africa" | "Asia" | "Europe" | "Americas" | "Middle East" | "Oceania";
}

export const currencies: CurrencyInfo[] = [
  // Popular/Major Currencies
  { code: "NGN", name: "Nigerian Naira", symbol: "₦", country: "NG", color: "#008000", popular: true },
  { code: "USD", name: "US Dollar", symbol: "$", country: "US", color: "#0A3161", popular: true },
  { code: "EUR", name: "Euro", symbol: "€", country: "EU", color: "#003399", popular: true },
  { code: "GBP", name: "British Pound", symbol: "£", country: "GB", color: "#C8102E", popular: true },
  { code: "CAD", name: "Canadian Dollar", symbol: "C$", country: "CA", color: "#FF0000", popular: true },
  { code: "AUD", name: "Australian Dollar", symbol: "A$", country: "AU", color: "#00008B", popular: true },
  { code: "INR", name: "Indian Rupee", symbol: "₹", country: "IN", color: "#FF9933", popular: true },
  { code: "CNY", name: "Chinese Yuan", symbol: "¥", country: "CN", color: "#DE2910", popular: true },

  // African Currencies
  { code: "ZAR", name: "South African Rand", symbol: "R", country: "ZA", color: "#007749", region: "Africa" },
  { code: "KES", name: "Kenyan Shilling", symbol: "KSh", country: "KE", color: "#000000", region: "Africa" },
  { code: "GHS", name: "Ghanaian Cedi", symbol: "₵", country: "GH", color: "#006B3C", region: "Africa" },
  { code: "EGP", name: "Egyptian Pound", symbol: "£", country: "EG", color: "#CE1126", region: "Africa" },

  // Asian Currencies
  { code: "JPY", name: "Japanese Yen", symbol: "¥", country: "JP", color: "#BC002D", region: "Asia" },
  { code: "SGD", name: "Singapore Dollar", symbol: "S$", country: "SG", color: "#ED2939", region: "Asia" },
  { code: "HKD", name: "Hong Kong Dollar", symbol: "HK$", country: "HK", color: "#DE2910", region: "Asia" },
  { code: "KRW", name: "South Korean Won", symbol: "₩", country: "KR", color: "#003478", region: "Asia" },
  { code: "THB", name: "Thai Baht", symbol: "฿", country: "TH", color: "#A51931", region: "Asia" },
  { code: "MYR", name: "Malaysian Ringgit", symbol: "RM", country: "MY", color: "#010066", region: "Asia" },
  { code: "PHP", name: "Philippine Peso", symbol: "₱", country: "PH", color: "#0038A8", region: "Asia" },

  // European Currencies
  { code: "CHF", name: "Swiss Franc", symbol: "Fr", country: "CH", color: "#DA020E", region: "Europe" },
  { code: "SEK", name: "Swedish Krona", symbol: "kr", country: "SE", color: "#006AA7", region: "Europe" },
  { code: "NOK", name: "Norwegian Krone", symbol: "kr", country: "NO", color: "#EF2B2D", region: "Europe" },
  { code: "DKK", name: "Danish Krone", symbol: "kr", country: "DK", color: "#C60C30", region: "Europe" },
  { code: "PLN", name: "Polish Zloty", symbol: "zł", country: "PL", color: "#DC143C", region: "Europe" },

  // Americas
  { code: "MXN", name: "Mexican Peso", symbol: "$", country: "MX", color: "#006847", region: "Americas" },
  { code: "BRL", name: "Brazilian Real", symbol: "R$", country: "BR", color: "#009739", region: "Americas" },
  { code: "CLP", name: "Chilean Peso", symbol: "$", country: "CL", color: "#0039A6", region: "Americas" },
  { code: "NZD", name: "New Zealand Dollar", symbol: "NZ$", country: "NZ", color: "#002868", region: "Oceania" },

  // Middle East
  { code: "AED", name: "UAE Dirham", symbol: "د.إ", country: "AE", color: "#00732F", region: "Middle East" },
  { code: "SAR", name: "Saudi Riyal", symbol: "﷼", country: "SA", color: "#006C35", region: "Middle East" },
  { code: "QAR", name: "Qatari Riyal", symbol: "﷼", country: "QA", color: "#8D1B3D", region: "Middle East" },
];

export const getCurrencySymbol = (code: string): string => {
  return currencies.find(c => c.code === code)?.symbol || code;
};

export const getCurrencyInfo = (code: string): CurrencyInfo => {
  return currencies.find(c => c.code === code) || currencies[0];
};

export const getCurrencyGroups = () => {
  const popular = currencies.filter(c => c.popular);
  const africa = currencies.filter(c => c.region === "Africa");
  const asia = currencies.filter(c => c.region === "Asia");
  const europe = currencies.filter(c => c.region === "Europe");
  const americas = currencies.filter(c => c.region === "Americas");
  const middleEast = currencies.filter(c => c.region === "Middle East");
  const oceania = currencies.filter(c => c.region === "Oceania");
  return { popular, africa, asia, europe, americas, middleEast, oceania };
};


