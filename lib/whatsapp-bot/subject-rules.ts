/**
 * lib/whatsapp-bot/subject-rules.ts
 *
 * Common-sense educational domain knowledge and validation for ApnaTutorHub chatbot.
 * Enforces realistic subject-grade boundaries across Indian school curricula (CBSE / ICSE / State Boards).
 * Prevents illogical combinations (e.g. Physics for Class 5, Accounts for Class 4, French for KG, etc.)
 * both in quick-reply suggestions and user input validation.
 */

import { INDIAN_CITY_COORDINATES } from "@/lib/geocoding";
import { GEO_LOCALITIES } from "@/lib/dummy-lead-engine";
import {
  ALL_CANONICAL_SUBJECTS,
  normalizeTaxonomySubject,
  searchTaxonomySubjects,
} from "@/lib/subject-taxonomy";
import { normalizeSubjectsForClassRule, parseClassGradesFromText } from "../subject-normalization";

export interface ValidationResult {
  isValid: boolean;
  reason?: string;
  suggestedReplies?: string[];
  switchedSubject?: string[];
  switchedClass?: string;
}

// ── Universal Indian Locality & City Database ──────────────────────────────────
export const KNOWN_INDIAN_CITIES: Record<string, string> = {
  delhi: "Delhi",
  "new delhi": "Delhi",
  noida: "Noida",
  "greater noida": "Greater Noida",
  gurgaon: "Gurgaon",
  gurugram: "Gurgaon",
  ghaziabad: "Ghaziabad",
  gaziyabad: "Ghaziabad",
  gaziabad: "Ghaziabad",
  faridabad: "Faridabad",
  mumbai: "Mumbai",
  "navi mumbai": "Navi Mumbai",
  thane: "Thane",
  kalyan: "Mumbai",
  bangalore: "Bangalore",
  bengaluru: "Bangalore",
  pune: "Pune",
  hyderabad: "Hyderabad",
  secunderabad: "Hyderabad",
  chennai: "Chennai",
  kolkata: "Kolkata",
  howrah: "Kolkata",
  jaipur: "Jaipur",
  jodhpur: "Jodhpur",
  kota: "Kota",
  lucknow: "Lucknow",
  kanpur: "Kanpur",
  varanasi: "Varanasi",
  agra: "Agra",
  prayagraj: "Prayagraj",
  meerut: "Meerut",
  chandigarh: "Chandigarh",
  mohali: "Chandigarh",
  panchkula: "Chandigarh",
  ludhiana: "Ludhiana",
  amritsar: "Amritsar",
  ahmedabad: "Ahmedabad",
  surat: "Surat",
  vadodara: "Vadodara",
  rajkot: "Rajkot",
  indore: "Indore",
  bhopal: "Bhopal",
  patna: "Patna",
  ranchi: "Ranchi",
  dehradun: "Dehradun",
  nagpur: "Nagpur",
  nashik: "Nashik",
  bhubaneswar: "Bhubaneswar",
  cuttack: "Bhubaneswar",
  raipur: "Raipur",
  guwahati: "Guwahati",
  kochi: "Kochi",
  coimbatore: "Coimbatore",
  visakhapatnam: "Visakhapatnam",
  vizag: "Visakhapatnam",
  vijayawada: "Vijayawada",
  gwalior: "Gwalior",
  jabalpur: "Jabalpur",
  bareilly: "Bareilly",
  aligarh: "Aligarh",
  moradabad: "Moradabad",
  gorakhpur: "Gorakhpur",
  udaipur: "Udaipur",
  bikaner: "Bikaner",
  ajmer: "Ajmer",
  dhanbad: "Dhanbad",
  jamshedpur: "Jamshedpur",
  muzaffarpur: "Muzaffarpur",
  gaya: "Gaya",
  bhagalpur: "Bhagalpur",
  asansol: "Asansol",
  siliguri: "Siliguri",
  durgapur: "Durgapur",
  aurangabad: "Aurangabad",
  "chhatrapati sambhajinagar": "Aurangabad",
  solapur: "Solapur",
  kolhapur: "Kolhapur",
  amravati: "Amravati",
  nanded: "Nanded",
  hubli: "Hubli",
  dharwad: "Hubli",
  mangalore: "Mangalore",
  mangaluru: "Mangalore",
  belgaum: "Belgaum",
  belagavi: "Belgaum",
  mysore: "Mysore",
  mysuru: "Mysore",
  warangal: "Warangal",
  karimnagar: "Karimnagar",
  nizamabad: "Nizamabad",
  guntur: "Guntur",
  nellore: "Nellore",
  kurnool: "Kurnool",
  rajahmundry: "Rajahmundry",
  tirupati: "Tirupati",
  madurai: "Madurai",
  tiruchirappalli: "Tiruchirappalli",
  trichy: "Tiruchirappalli",
  salem: "Salem",
  tirunelveli: "Tirunelveli",
  kozhikode: "Kozhikode",
  thrissur: "Thrissur",
  kollam: "Kollam",
  jalandhar: "Jalandhar",
  bathinda: "Bathinda",
  rohtak: "Rohtak",
  panipat: "Panipat",
  karnal: "Karnal",
  sonipat: "Sonipat",
  hisar: "Hisar",
  haridwar: "Haridwar",
  haldwani: "Haldwani",
  bilaspur: "Bilaspur",
  bijnor: "Bijnor",
  bahadurgarh: "Bahadurgarh",
  sahibabad: "Ghaziabad",
  mirzapur: "Mirzapur",
};

export const CITY_SAMPLE_LOCALITIES: Record<string, string> = {
  Delhi: "Rohini, Dwarka, Janakpuri, Saket, Laxmi Nagar",
  Noida: "Sector 62, Sector 15, Sector 50, Sector 137",
  "Greater Noida": "Pari Chowk, Knowledge Park, Gaur City",
  Gurgaon: "DLF Phase 4, Sector 56, Sector 14, Sohna Road",
  Ghaziabad: "Indirapuram, Vaishali, Vasundhara, Raj Nagar",
  Faridabad: "Sector 15, Sector 21, NIT, Greenfield",
  Mumbai: "Andheri West, Bandra, Borivali, Dadar, Powai",
  "Navi Mumbai": "Vashi, Nerul, Kharghar, Panvel",
  Thane: "Ghodbunder Road, Majiwada, Vartak Nagar",
  Bangalore: "Koramangala, Indiranagar, HSR Layout, Whitefield",
  Pune: "Kothrud, Baner, Wakad, Hinjewadi, Viman Nagar",
  Hyderabad: "Madhapur, Gachibowli, Kukatpally, Banjara Hills",
  Chennai: "Anna Nagar, T Nagar, Adyar, Velachery",
  Kolkata: "Salt Lake, New Town, Ballygunge, Jadavpur",
  Jaipur: "Malviya Nagar, Mansarovar, Vaishali Nagar, C-Scheme",
  Lucknow: "Gomti Nagar, Hazratganj, Aliganj, Indira Nagar",
  Patna: "Kankarbagh, Boring Road, Bailey Road, Danapur",
  Chandigarh: "Sector 17, Sector 35, Mohali Phase 7, Panchkula Sec 20",
  Ahmedabad: "Satellite, Vastrapur, Bodakdev, SG Highway",
  Bhopal: "MP Nagar, Arera Colony, Kolar Road",
  Indore: "Vijay Nagar, Palasia, Bhanwarkuan",
  Ranchi: "Lalpur, Doranda, Harmu, Morabadi",
  Dehradun: "Rajpur Road, Jakhan, Ballupur, Clement Town",
  Varanasi: "Lanka, Sigra, Bhelupur, Cantt",
  Kanpur: "Swaroop Nagar, Kakadeo, Kidwai Nagar",
  Agra: "Sanjay Place, Kamla Nagar, Dayalbagh",
};

const NON_LOCALITY_WORDS = new Set([
  "hi", "hello", "hey", "namaste", "halo", "salaam", "pranam",
  "ok", "okay", "ha", "haan", "theek", "thik", "yes", "no", "nahi", "done", "skip", "default", "reply",
  "hai", "hain", "ho", "hoon", "tha", "thi", "the", "ka", "ki", "ke", "ko", "se", "me", "mein", "par", "pe", "aur", "ya", "to", "bhi", "kuch", "ji",
  "kya", "kyun", "kaise", "kab", "kahan", "kitna", "kitne", "fees", "rate", "charge",
  "price", "cost", "payment", "free", "demo", "lead", "leads", "rules", "rule",
  "bhai", "yaar", "sir", "madam", "acha", "achha", "batayein", "bolo", "bol",
  "call", "help", "support", "please", "tutor", "teacher", "student", "parent",
  "bachcha", "child", "sirji", "mam", "padhana", "chahiye", "padhna", "sikhna",
  "contact", "number", "phone", "pass", "password", "pwd", "email", "registration", "login", "account", "profile", "test", "admin", "user", "username",
  "koi", "batao", "bhejo", "karo", "dekh", "update", "cancel", "stop", "menu", "start",
  "kindly", "send", "english", "hindi", "none", "null", "non", "pata", "dont", "know", "forgot", "bhool",
  "mere", "paas", "pass", "job", "kr", "kro", "lo", "mai", "main", "mera", "meri", "aap", "aapka", "aapki", "tum", "tumhara", "tumhari", "hum", "humara",
  "mujhe", "mujhko", "bola", "boli", "raha", "rahi", "rahe", "pagal", "salary", "paisa", "paise", "de", "do", "dena", "lena", "provide", "karta", "karti", "karte",
  "who", "what", "where", "how", "why", "when", "can", "could", "will", "would", "is", "am", "are", "have", "has", "give", "send", "tell", "teach", "work", "looking", "interested",
  "my", "home", "ghar", "house", "makaan", "anywhere", "kahin", "everywhere", "any", "all", "sab", "sabhi", "pure", "poore", "poora", "city", "state", "desh", "india",
  "pay", "paying", "arrange", "arranging", "pl", "plz", "pls", "cant", "can't", "cannot", "didn't", "won't", "don't", "this", "one", "that", "these", "those", "bato", "nah", "nh", "okie", "k", "anything", "something", "everything", "scam", "scammer", "scammers", "invalid", "ready", "tomorrow", "today", "yesterday", "check", "checking", "later", "fine", "sure", "xyz", "busy", "study", "tuition", "tution", "nothing", "wait", "waiting", "soon", "morning", "evening", "night", "good", "bad", "fake", "fraud", "true", "false", "correct", "wrong", "change", "new",
  "ncr", "trust", "aata", "aati", "nhi", "diya", "liye"
]);

// Words that can never (by themselves) be a locality — subject/class chatter.
const SUBJECT_LOCALITY_WORDS = new Set([
  "math", "maths", "mathematics", "mathmatic", "mathmatics", "ganit",
  "science", "sci", "vigyan", "physics", "phy", "chemistry", "chem", "biology", "bio", "botany", "zoology",
  "english", "hindi", "sanskrit", "urdu", "french", "german", "spanish",
  "account", "accounts", "accountancy", "commerce", "business", "studies", "economics", "economic", "eco",
  "sst", "social", "history", "geography", "political", "polity", "psychology", "sociology", "civics",
  "computer", "computers", "coding", "python", "java", "it", "informatics", "evs", "environmental",
  "gk", "knowledge", "jee", "neet", "iit", "cuet", "cat",
  "class", "classes", "grade", "grades", "std", "standard", "subject", "subjects", "all", "core", "combo",
  "and", "aur", "or", "ya", "for", "to", "upto", "till", "only", "sirf",
]);

/** "Maths, Science", "Class 10 Maths", "All Subjects" → true (not a locality). */
function looksLikeSubjectOnlyText(text: string): boolean {
  const words = String(text || "").toLowerCase().split(/[\s,./&+\-–—]+/).filter(Boolean);
  if (!words.length) return false;
  return words.every((w) => SUBJECT_LOCALITY_WORDS.has(w) || /^\d{1,2}(?:st|nd|rd|th)?$/.test(w));
}

export const PLACE_INDICATORS = /\b(nagar|vihar|colony|enclave|sector|sec\b|phase|block|road|street|marg|bazaar|bazar|market|park|heights|apartments|extension|ext\b|pur\b|pura\b|ganj\b|gaon\b|halli\b|pet\b|peth\b|wadi\b|layout|kunj|chowk|cantt|tola|basti|para|palli|guda|hills|estate|town|society|complex|cross|main|line|lines|gali|mohalla|mandir|metro)\b/i;

const PROMINENT_LOCALITIES: Array<{ name: string; city: string }> = [
  { name: "mukundpur", city: "Delhi" },
  { name: "karawal nagar", city: "Delhi" },
  { name: "jahangirpuri", city: "Delhi" },
  { name: "yamuna vihar", city: "Delhi" },
  { name: "bhajanpura", city: "Delhi" },
  { name: "mukherjee nagar", city: "Delhi" },
  { name: "karol bagh", city: "Delhi" },
  { name: "rohini", city: "Delhi" },
  { name: "dwarka", city: "Delhi" },
  { name: "janakpuri", city: "Delhi" },
  { name: "uttam nagar", city: "Delhi" },
  { name: "vikaspuri", city: "Delhi" },
  { name: "paschim vihar", city: "Delhi" },
  { name: "pitampura", city: "Delhi" },
  { name: "shalimar bagh", city: "Delhi" },
  { name: "model town", city: "Delhi" },
  { name: "ashok vihar", city: "Delhi" },
  { name: "sangam vihar", city: "Delhi" },
  { name: "saket", city: "Delhi" },
  { name: "hauz khas", city: "Delhi" },
  { name: "malviya nagar", city: "Delhi" },
  { name: "greater kailash", city: "Delhi" },
  { name: "kalkaji", city: "Delhi" },
  { name: "nehru place", city: "Delhi" },
  { name: "lajpat nagar", city: "Delhi" },
  { name: "vasant kunj", city: "Delhi" },
  { name: "vasant vihar", city: "Delhi" },
  { name: "laxmi nagar", city: "Delhi" },
  { name: "mayur vihar", city: "Delhi" },
  { name: "shahdara", city: "Delhi" },
  { name: "burari", city: "Delhi" },
  { name: "sant nagar", city: "Delhi" },
  { name: "patel nagar", city: "Delhi" },
  { name: "rajouri garden", city: "Delhi" },
  { name: "tilak nagar", city: "Delhi" },
  { name: "najafgarh", city: "Delhi" },
  { name: "narela", city: "Delhi" },
  { name: "bawana", city: "Delhi" },
  { name: "badarpur", city: "Delhi" },
  { name: "sarita vihar", city: "Delhi" },
  { name: "okhla", city: "Delhi" },
  { name: "jasola", city: "Delhi" },
  { name: "indirapuram", city: "Ghaziabad" },
  { name: "vaishali", city: "Ghaziabad" },
  { name: "kaushambi", city: "Ghaziabad" },
  { name: "vasundhara", city: "Ghaziabad" },
  { name: "raj nagar", city: "Ghaziabad" },
  { name: "sanjay nagar", city: "Ghaziabad" },
  { name: "loni", city: "Ghaziabad" },
  { name: "crossings republik", city: "Ghaziabad" },
  { name: "kashmere gate", city: "Delhi" },
  { name: "tis hazari", city: "Delhi" },
  { name: "chirag delhi", city: "Delhi" },
  { name: "derawal nagar", city: "Delhi" },
  { name: "paharganj", city: "Delhi" },
  { name: "ramesh nagar", city: "Delhi" },
  { name: "kirti nagar", city: "Delhi" },
  { name: "moti nagar", city: "Delhi" },
  { name: "sarojini nagar", city: "Delhi" },
  { name: "mandir marg", city: "Delhi" },
  { name: "north campus", city: "Delhi" },
  { name: "south campus", city: "Delhi" },
  { name: "rani bagh", city: "Delhi" },
  { name: "mukharjee nagar", city: "Delhi" },
  { name: "gtb nagar", city: "Delhi" },
  { name: "south extension", city: "Delhi" },
  { name: "south ex", city: "Delhi" },
  { name: "chhatarpur", city: "Delhi" },
  { name: "chattarpur", city: "Delhi" },
  { name: "cr park", city: "Delhi" },
  { name: "munirka", city: "Delhi" },
  { name: "green park", city: "Delhi" },
  { name: "dwarka mor", city: "Delhi" },
  { name: "uttam ngr", city: "Delhi" },
  { name: "pari chowk", city: "Greater Noida" },
  { name: "alpha 1", city: "Greater Noida" },
  { name: "indira nagar", city: "Lucknow" },
  { name: "gomti nagar", city: "Lucknow" },
  { name: "infocity", city: "Ahmedabad" },
  { name: "bandra west", city: "Mumbai" },
  { name: "bandra", city: "Mumbai" },
  { name: "andheri west", city: "Mumbai" },
  { name: "andheri east", city: "Mumbai" },
  { name: "andheri", city: "Mumbai" },
  { name: "borivali", city: "Mumbai" },
  { name: "dadar", city: "Mumbai" },
  { name: "powai", city: "Mumbai" },
  { name: "juhu", city: "Mumbai" },
  { name: "whitefield", city: "Bangalore" },
  { name: "koramangala", city: "Bangalore" },
  { name: "indiranagar", city: "Bangalore" },
  { name: "hsr layout", city: "Bangalore" },
  { name: "jayanagar", city: "Bangalore" },
  { name: "kothrud", city: "Pune" },
  { name: "wakad", city: "Pune" },
  { name: "hinjewadi", city: "Pune" },
  { name: "baner", city: "Pune" },
  { name: "viman nagar", city: "Pune" },
  { name: "jubilee hills", city: "Hyderabad" },
  { name: "banjara hills", city: "Hyderabad" },
  { name: "gachibowli", city: "Hyderabad" },
  { name: "madhapur", city: "Hyderabad" },
  { name: "gomti nagar", city: "Lucknow" },
  { name: "aliganj", city: "Lucknow" },
  { name: "hazratganj", city: "Lucknow" },
  { name: "indira nagar", city: "Lucknow" },
  { name: "mansarovar", city: "Jaipur" },
  { name: "vaishali nagar", city: "Jaipur" },
  { name: "salt lake", city: "Kolkata" },
  { name: "new town", city: "Kolkata" },
  { name: "park street", city: "Kolkata" },
  { name: "boring road", city: "Patna" },
  { name: "kankarbagh", city: "Patna" },
  { name: "sector 17", city: "Chandigarh" },
  { name: "civil lines", city: "Delhi" },
  { name: "connaught place", city: "Delhi" },
  // Mumbai
  { name: "andheri", city: "Mumbai" },
  { name: "andheri west", city: "Mumbai" },
  { name: "andheri east", city: "Mumbai" },
  { name: "bandra", city: "Mumbai" },
  { name: "bandra west", city: "Mumbai" },
  { name: "bandra east", city: "Mumbai" },
  { name: "borivali", city: "Mumbai" },
  { name: "borivali west", city: "Mumbai" },
  { name: "borivali east", city: "Mumbai" },
  { name: "malad", city: "Mumbai" },
  { name: "malad west", city: "Mumbai" },
  { name: "kandivali", city: "Mumbai" },
  { name: "goregaon", city: "Mumbai" },
  { name: "vile parle", city: "Mumbai" },
  { name: "dadar", city: "Mumbai" },
  { name: "powai", city: "Mumbai" },
  { name: "juhu", city: "Mumbai" },
  { name: "kurla", city: "Mumbai" },
  { name: "ghatkopar", city: "Mumbai" },
  { name: "mulund", city: "Mumbai" },
  { name: "chembur", city: "Mumbai" },
  { name: "vashi", city: "Navi Mumbai" },
  { name: "nerul", city: "Navi Mumbai" },
  { name: "kharghar", city: "Navi Mumbai" },
  { name: "panvel", city: "Navi Mumbai" },
  { name: "mira road", city: "Mumbai" },
  // Bangalore
  { name: "whitefield", city: "Bangalore" },
  { name: "koramangala", city: "Bangalore" },
  { name: "indiranagar", city: "Bangalore" },
  { name: "hsr layout", city: "Bangalore" },
  { name: "btm layout", city: "Bangalore" },
  { name: "jayanagar", city: "Bangalore" },
  { name: "jp nagar", city: "Bangalore" },
  { name: "marathahalli", city: "Bangalore" },
  { name: "electronic city", city: "Bangalore" },
  { name: "bellandur", city: "Bangalore" },
  { name: "hebbal", city: "Bangalore" },
  { name: "yelahanka", city: "Bangalore" },
  { name: "malleshwaram", city: "Bangalore" },
  { name: "rajajinagar", city: "Bangalore" },
  { name: "banashankari", city: "Bangalore" },
  { name: "sarjapur road", city: "Bangalore" },
  // Pune
  { name: "kothrud", city: "Pune" },
  { name: "wakad", city: "Pune" },
  { name: "hinjewadi", city: "Pune" },
  { name: "baner", city: "Pune" },
  { name: "viman nagar", city: "Pune" },
  { name: "hadapsar", city: "Pune" },
  { name: "magarpatta", city: "Pune" },
  { name: "pimple saudagar", city: "Pune" },
  { name: "pimpri", city: "Pune" },
  { name: "chinchwad", city: "Pune" },
  { name: "kharadi", city: "Pune" },
  { name: "aundh", city: "Pune" },
  { name: "kalyani nagar", city: "Pune" },
  { name: "bavdhan", city: "Pune" },
  { name: "katraj", city: "Pune" },
  // Hyderabad
  { name: "jubilee hills", city: "Hyderabad" },
  { name: "banjara hills", city: "Hyderabad" },
  { name: "gachibowli", city: "Hyderabad" },
  { name: "madhapur", city: "Hyderabad" },
  { name: "kondapur", city: "Hyderabad" },
  { name: "kukatpally", city: "Hyderabad" },
  { name: "kphb", city: "Hyderabad" },
  { name: "ameerpet", city: "Hyderabad" },
  { name: "dilsukhnagar", city: "Hyderabad" },
  { name: "lb nagar", city: "Hyderabad" },
  { name: "secunderabad", city: "Hyderabad" },
  { name: "uppal", city: "Hyderabad" },
  { name: "miyapur", city: "Hyderabad" },
  { name: "manikonda", city: "Hyderabad" },
  // Lucknow
  { name: "gomti nagar", city: "Lucknow" },
  { name: "aliganj", city: "Lucknow" },
  { name: "hazratganj", city: "Lucknow" },
  { name: "indira nagar", city: "Lucknow" },
  { name: "alambagh", city: "Lucknow" },
  { name: "jankipuram", city: "Lucknow" },
  { name: "mahanagar", city: "Lucknow" },
  { name: "ashiyana", city: "Lucknow" },
  { name: "rajajipuram", city: "Lucknow" },
  { name: "vikas nagar", city: "Lucknow" },
  // Jaipur
  { name: "mansarovar", city: "Jaipur" },
  { name: "vaishali nagar", city: "Jaipur" },
  { name: "c scheme", city: "Jaipur" },
  { name: "c-scheme", city: "Jaipur" },
  { name: "jagatpura", city: "Jaipur" },
  { name: "tonk road", city: "Jaipur" },
  { name: "raja park", city: "Jaipur" },
  { name: "bani park", city: "Jaipur" },
  { name: "sodala", city: "Jaipur" },
  { name: "jhotwara", city: "Jaipur" },
  { name: "vidhyadhar nagar", city: "Jaipur" },
  // Kolkata
  { name: "salt lake", city: "Kolkata" },
  { name: "new town", city: "Kolkata" },
  { name: "park street", city: "Kolkata" },
  { name: "rajarhat", city: "Kolkata" },
  { name: "ballygunge", city: "Kolkata" },
  { name: "jadavpur", city: "Kolkata" },
  { name: "tollygunge", city: "Kolkata" },
  { name: "behala", city: "Kolkata" },
  { name: "dum dum", city: "Kolkata" },
  { name: "garia", city: "Kolkata" },
  { name: "howrah", city: "Kolkata" },
  // Patna
  { name: "boring road", city: "Patna" },
  { name: "kankarbagh", city: "Patna" },
  { name: "bailey road", city: "Patna" },
  { name: "danapur", city: "Patna" },
  { name: "rajendra nagar", city: "Patna" },
  { name: "patliputra", city: "Patna" },
  { name: "fraser road", city: "Patna" },
  { name: "ashiana nagar", city: "Patna" },
  { name: "anisabad", city: "Patna" },
  // Chennai
  { name: "anna nagar", city: "Chennai" },
  { name: "t nagar", city: "Chennai" },
  { name: "adyar", city: "Chennai" },
  { name: "velachery", city: "Chennai" },
  { name: "tambaram", city: "Chennai" },
  { name: "nungambakkam", city: "Chennai" },
  { name: "mylapore", city: "Chennai" },
  { name: "porur", city: "Chennai" },
  { name: "guindy", city: "Chennai" },
  // Ahmedabad
  { name: "satellite", city: "Ahmedabad" },
  { name: "vastrapur", city: "Ahmedabad" },
  { name: "bodakdev", city: "Ahmedabad" },
  { name: "sg highway", city: "Ahmedabad" },
  { name: "maninagar", city: "Ahmedabad" },
  { name: "bopal", city: "Ahmedabad" },
  { name: "chandkheda", city: "Ahmedabad" },
  // Bhopal & Indore
  { name: "mp nagar", city: "Bhopal" },
  { name: "arera colony", city: "Bhopal" },
  { name: "kolar road", city: "Bhopal" },
  { name: "vijay nagar", city: "Indore" },
  { name: "palasia", city: "Indore" },
  { name: "bhanwarkuan", city: "Indore" },
  // Chandigarh / Mohali / Panchkula
  { name: "sector 17", city: "Chandigarh" },
  { name: "sector 35", city: "Chandigarh" },
  { name: "zirakpur", city: "Chandigarh" },
  { name: "kharar", city: "Chandigarh" },
  // Ranchi, Dehradun, Varanasi, Kanpur
  { name: "lalpur", city: "Ranchi" },
  { name: "doranda", city: "Ranchi" },
  { name: "harmu", city: "Ranchi" },
  { name: "morabadi", city: "Ranchi" },
  { name: "rajpur road", city: "Dehradun" },
  { name: "jakhan", city: "Dehradun" },
  { name: "clement town", city: "Dehradun" },
  { name: "ballupur", city: "Dehradun" },
  { name: "lanka", city: "Varanasi" },
  { name: "sigra", city: "Varanasi" },
  { name: "bhelupur", city: "Varanasi" },
  { name: "swaroop nagar", city: "Kanpur" },
  { name: "kakadeo", city: "Kanpur" },
  { name: "kidwai nagar", city: "Kanpur" }
];

/**
 * Universally validates and sanitizes any user-entered locality or area across India.
 * Distinguishes genuine locations from conversational noise, questions, or fees queries.
 */
export function validateAndCleanLocality(
  raw: unknown,
  defaultCity = "Delhi",
  allowCityOnly = false
): { isValid: boolean; area: string; city: string; errorPrompt?: string } {
  if (!raw || typeof raw !== "string") {
    return { isValid: false, area: "", city: defaultCity, errorPrompt: `📍 Please share your teaching area — for example: *Rohini Delhi*, *Dwarka*, *Bandra Mumbai*, or *Sector 62 Noida* (or type *Online*).` };
  }

  let clean = raw.trim();

  // If multi-line structured onboarding text (e.g. "Location South Delhi, Saket\nSubjects: ..."), focus on the location line first
  if (clean.includes("\n")) {
    const lines = clean.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const labeled = lines.find((l) => /^(?:1[).]\s*)?(?:my\s+)?(?:location|area|locality|address|city)\b/i.test(l));
    if (labeled) {
      clean = labeled.replace(/^1[).]\s*/i, "");
    }
  }

  // Normalize common phonetic / spaceless Indian locality & city spellings before lookup
  clean = clean
    .replace(/\bkarol\s*bagh\b|\bkarolbagh\b/gi, "karol bagh")
    .replace(/\blaxmi\s*nagar\b|\blaxminagar\b/gi, "laxmi nagar")
    .replace(/\bpatel\s*nagar\b|\bpatelnagar\b/gi, "patel nagar")
    .replace(/\btilak\s*nagar\b|\btilaknagar\b/gi, "tilak nagar")
    .replace(/\buttam\s*nagar\b|\buttamnagar\b/gi, "uttam nagar")
    .replace(/\bmalviya\s*nagar\b|\bmalviyanagar\b/gi, "malviya nagar")
    .replace(/\blajpat\s*nagar\b|\blajpatnagar\b/gi, "lajpat nagar")
    .replace(/\bnehru\s*place\b|\bnehruplace\b/gi, "nehru place")
    .replace(/\bmodel\s*town\b|\bmodeltown\b/gi, "model town")
    .replace(/\bvasant\s*kunj\b|\bvasantkunj\b/gi, "vasant kunj")
    .replace(/\bjanak\s*puri\b/gi, "janakpuri")
    .replace(/\bvikas\s*puri\b/gi, "vikaspuri")
    .replace(/\bindr?apuram\b/gi, "indirapuram")
    .replace(/\bmukhar?jee\s*nagar\b/gi, "mukherjee nagar")
    .replace(/\bkashm[ie]re?\s*gate\b/gi, "kashmere gate")
    .replace(/\bgaziy?abad\b/gi, "ghaziabad");

  // Strip conversational wrappers (Hinglish + English) without truncating mid-sentence locations like "Noida me Sector 62"
  clean = clean.replace(
    /^(?:mai|main|hum|me|i\s*(?:am|'m)?\s*(?:from|live\s*in|stay\s*in|living\s*in|staying\s*in|based\s*in)|currently\s*(?:in|at|living\s*in)|current\s*residence|my\s*(?:new\s+)?(?:area|location|locality|city)\s*(?:is|hai)?|mera\s+(?:area|location|locality|city)|meri\s+(?:location|jagah)|near|nearby|opposite|opp|area|location|locality)[:\s-]+/i,
    ""
  );
  clean = clean.replace(
    /\s+(?:se\s+hu|se\s+hoon|se\s+hai|mein\s+rehta\s+hu|me\s+rehta\s+hu|mein\s+rehti\s+hu|me\s+rehti\s+hu|rehta\s+hu|rehta\s+hoon|rehti\s+hu|rehti\s+hoon)\b.*$/i,
    ""
  );
  clean = clean.replace(/\b(?:se\s+hu|se\s+hoon|se\s+hai|rehta\s+hu|rehti\s+hu)\b/gi, " ");
  // Strip leading prepositions/conjunctions like "and Dwarka" -> "Dwarka"
  clean = clean.replace(/^(?:and|or|aur|ya|in|at)\s+/i, "");
  clean = clean.replace(/^[,.\s-]+|[,.\s-]+$/g, "").trim();
  // A trailing question mark is a question, not part of a locality name.
  clean = clean.replace(/[?？]+$/g, "").trim();

  // Bot-bug guard: short acknowledgements / form answers are NOT localities.
  if (
    /^(?:(?:i\s+)?(?:want|need|know|confirm|confirmed|interested|available|comfortable|oky|okk|okay|ok|fine|good|great|sure|yes|done|thanks|thank\s*you|nothing|wait|school|hii?|hello|ji|theek|haan|ha|invalid|btara\s*h?|hn\s*reset|ky\s*pass(?:\.\s*h)?|was\s+calling|not\s+login|login\s+n(?:ahi|hi)\s*hori|pl\s*arrange|please\s*arrange|plans?|leads?|payment|inter|scam|scammers?|dudee)\b[\s,!.]*)+$/i.test(clean) ||
    /^(?:aftr\s+confirmation|after\s+confirmation|without\s+pay|pay\s+after)\b/i.test(clean)
  ) {
    return {
      isValid: false,
      area: "",
      city: defaultCity,
      errorPrompt: `📍 That doesn't look like a locality. Please share your *neighbourhood / sector and city* — for example:\n• *Rohini, Delhi*\n• *Bandra, Mumbai*\n• *Sector 62, Noida*\n• *Online*`,
    };
  }

  // Reject passwords, bot commands, defaults, conversational sentences, or tokens with letters+numbers directly attached
  if (
    /^(default|skip|password|pwd|pass|reply\s*default|none|null|undefined|test|admin|login|non\s*of|none\s*of|dont\s*know|pata\s*nahi|no\s*idea|qwerty|asdf|zxcv|123456|pass123|password123)$/i.test(clean) ||
    /\b(kindly|send|in\s+english|in\s+hindi|please|call\s+me)\b/i.test(clean) ||
    (!PLACE_INDICATORS.test(clean) && /\b[a-zA-Z]+[0-9]{2,}\b/i.test(clean)) ||
    (!PLACE_INDICATORS.test(clean) && /\b[0-9]{2,}[a-zA-Z]+\b/i.test(clean))
  ) {
    return {
      isValid: false,
      area: "",
      city: defaultCity,
      errorPrompt: `📍 I couldn't recognize that as a locality. Please share your *area and city* — for example:\n• *Rohini, Delhi*\n• *Bandra, Mumbai*\n• *Sector 62, Noida*\n• *Online*`,
    };
  }

  // Online / Remote / All-India tuition preference -> Route to Online Classes
  const ONLINE_PLACES = /\b(?:online\s*(?:only|mode|class|classes|tuition|tutions?|chahiye|hi|h|lena)?|sirf\s*online|pan\s*india|all\s*india|remote|work\s*from\s*home|wfh|no\s*offline|ghar\s*se\s*online)\b/i;
  if (ONLINE_PLACES.test(clean) && !/\b(nagar|vihar|sector|colony|enclave|pur|bagh)\b/i.test(clean)) {
    return {
      isValid: true,
      area: "Online (Pan-India)",
      city: "Online",
    };
  }

  // Foreign / International Locations -> Route to Online Classes
  const FOREIGN_PLACES = /\b(dubai|uae|sharjah|abu\s*dhabi|london|uk|united\s*kingdom|usa|united\s*states|america|canada|toronto|vancouver|australia|sydney|melbourne|singapore|germany|qatar|doha|kuwait|oman|muscat|saudi|riyadh|jeddah|abroad|overseas|foreign)\b/i;
  if (FOREIGN_PLACES.test(clean)) {
    return {
      isValid: true,
      area: "International (Online)",
      city: "Online",
    };
  }

  // 6-digit Indian Pincode recognition
  const pincodeMatch = clean.match(/\b([1-8]\d{5})\b/);
  if (pincodeMatch) {
    const pin = pincodeMatch[1];
    const isDummyPin = /^(123456|111111|222222|333333|444444|555555|666666|777777|888888)$/.test(pin);
    if (!isDummyPin) {
      const prefix2 = pin.slice(0, 2);
      const prefix3 = pin.slice(0, 3);
      let pinCity = defaultCity;

      if (prefix2 === "11") pinCity = "Delhi";
      else if (prefix3.startsWith("121")) pinCity = "Faridabad";
      else if (prefix3.startsWith("122")) pinCity = "Gurgaon";
      else if (prefix3.startsWith("201")) pinCity = "Noida";
      else if (prefix2 === "40") pinCity = "Mumbai";
      else if (prefix3.startsWith("411")) pinCity = "Pune";
      else if (prefix3.startsWith("560")) pinCity = "Bangalore";
      else if (prefix3.startsWith("700")) pinCity = "Kolkata";
      else if (prefix3.startsWith("500")) pinCity = "Hyderabad";
      else if (prefix3.startsWith("600")) pinCity = "Chennai";
      else if (prefix3.startsWith("302")) pinCity = "Jaipur";
      else if (prefix3.startsWith("226")) pinCity = "Lucknow";
      else if (prefix3.startsWith("800")) pinCity = "Patna";
      else if (prefix3.startsWith("380")) pinCity = "Ahmedabad";
      else if (prefix3.startsWith("160")) pinCity = "Chandigarh";

      return {
        isValid: true,
        area: `Pincode ${pin}`,
        city: pinCity,
      };
    }
  }

  // 1. Check known GEO_LOCALITIES database FIRST (e.g. Whitefield -> Bangalore, Kothrud -> Pune, Rohini -> Delhi)
  for (const loc of GEO_LOCALITIES) {
    const pureName = loc.name.split(" (")[0];
    const rx = new RegExp(`\\b${pureName}\\b`, "i");
    if (rx.test(clean)) {
      return {
        isValid: true,
        area: pureName,
        city: loc.city || defaultCity,
      };
    }
  }

  // 2. Check if a known city is explicitly mentioned (e.g. "Bandra West, Mumbai", "Sector 62 Noida", "Salt Lake Sector 5, Kolkata")
  const sortedCities = Object.keys(KNOWN_INDIAN_CITIES).sort((a, b) => b.length - a.length);
  for (const cKey of sortedCities) {
    const rx = new RegExp(`\\b${cKey}\\b`, "i");
    if (rx.test(clean)) {
      const detectedCity = KNOWN_INDIAN_CITIES[cKey];
      let remainingArea = clean
        .replace(rx, "")
        .replace(/\b(?:in|at|near|from|mein|me|mai|se|ka|ki|ke)\b/gi, " ")
        .replace(/^[,.\s-]+|[,.\s-]+$/g, "")
        .replace(/\s+/g, " ")
        .trim();

      // Convert bare sector number with NCR/sector cities (e.g. "Noida 135" -> "Sector 135")
      if (/^\d{1,3}(?:\s*[a-zA-Z])?$/.test(remainingArea) && /^(Noida|Greater Noida|Gurgaon|Faridabad|Chandigarh|Ghaziabad)$/i.test(detectedCity)) {
        remainingArea = `Sector ${remainingArea.toUpperCase()}`;
      }

      const remWords = remainingArea.toLowerCase().split(/[\s,.-]+/).filter(Boolean);
      const isFillerOnly = remWords.length === 0 || remWords.every((w) => NON_LOCALITY_WORDS.has(w));
      const isSubjectOnly = looksLikeSubjectOnlyText(remainingArea);
      const hasPlaceKeyword = PLACE_INDICATORS.test(remainingArea);
      const hasStopWord = remWords.some((w) => NON_LOCALITY_WORDS.has(w));

      if (remainingArea.length >= 2 && !isFillerOnly && !isSubjectOnly && (!hasStopWord || hasPlaceKeyword)) {
        const capArea = remainingArea
          .split(/\s+/)
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          .join(" ");
        return {
          isValid: true,
          area: capArea,
          city: detectedCity,
        };
      }

      // If user only gave city name or city + subject (e.g. "Delhi", "Class 10 Maths Noida")
      if (isSubjectOnly || isFillerOnly || !remainingArea) {
        return {
          isValid: true,
          area: detectedCity,
          city: detectedCity,
        };
      }

      if (allowCityOnly) {
        return {
          isValid: true,
          area: detectedCity,
          city: detectedCity,
        };
      }

      // Before returning city-only prompt, check if the full text contains a known locality (e.g. "South Delhi, Saket\nSubjects: ...")
      for (const loc of PROMINENT_LOCALITIES) {
        if (new RegExp(`\\b${loc.name}\\b`, "i").test(clean)) {
          const cap = loc.name.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
          return {
            isValid: true,
            area: cap,
            city: detectedCity || loc.city || defaultCity,
          };
        }
      }

      // If user only gave the city name (e.g. "Delhi", "Mumbai"), ask for specific area
      const sampleLocs = CITY_SAMPLE_LOCALITIES[detectedCity] || `your sector/locality, ${detectedCity}`;
      return {
        isValid: false,
        area: "",
        city: detectedCity,
        errorPrompt: `📍 Got *${detectedCity}* — please also share your specific *sector or locality*.\n\nFor example: *${sampleLocs}*`,
      };
    }
  }

  // 3. Check PROMINENT_LOCALITIES (when city wasn't explicitly named e.g. "Mukundpur", "Kothrud", "Bandra")
  for (const loc of PROMINENT_LOCALITIES) {
    const rx = new RegExp(`\\b${loc.name}\\b`, "i");
    if (rx.test(clean)) {
      const cap = loc.name.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
      return {
        isValid: true,
        area: cap,
        city: loc.city || defaultCity,
      };
    }
  }

  // 4. Check against INDIAN_CITY_COORDINATES
  for (const [key] of Object.entries(INDIAN_CITY_COORDINATES)) {
    const rx = new RegExp(`\\b${key}\\b`, "i");
    if (rx.test(clean)) {
      const matchedCity = KNOWN_INDIAN_CITIES[key];
      if (matchedCity) {
        const remainingArea = clean.replace(rx, "").replace(/^[,.\s-]+|[,.\s-]+$/g, "").trim();
        if (remainingArea.length >= 2) {
          const capArea = remainingArea.split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
          return {
            isValid: true,
            area: capArea,
            city: matchedCity,
          };
        }
        const sampleLocs = CITY_SAMPLE_LOCALITIES[matchedCity] || `your sector/locality, ${matchedCity}`;
        return {
          isValid: false,
          area: "",
          city: matchedCity,
          errorPrompt: `📍 Got *${matchedCity}* — please also share your specific *sector or locality*.\n\nFor example: *${sampleLocs}*`,
        };
      }

      const capArea = key.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
      return {
        isValid: true,
        area: capArea,
        city: defaultCity,
      };
    }
  }

  // Negative checks: questions, queries, numbers, gibberish (when no known locality was identified)
  if (clean.length < 2 || /^\d+$/.test(clean) || /\?|^(kya|kyun|kaise|kitna|kitne|fees|free)\b/i.test(clean)) {
    return {
      isValid: false, area: "", city: defaultCity,
      errorPrompt: `📍 I couldn't understand that locality. Please write your *area and city* — for example:\n• *Rohini, Delhi*\n• *Bandra, Mumbai*\n• *Sector 62, Noida*\n• *Online*`,
    };
  }

  // Tokenize words
  const words = clean.toLowerCase().split(/[\s,.-]+/).filter(Boolean);
  if (words.length === 0) {
    return {
      isValid: false, area: "", city: defaultCity,
      errorPrompt: `📍 No area detected. Please enter your *locality and city* — for example:\n• *Rohini, Delhi*\n• *Bandra, Mumbai*\n• *Sector 62, Noida*`,
    };
  }

  // 4. General place validation across India
  const hasPlaceKeyword = PLACE_INDICATORS.test(clean);
  const hasStopWord = words.some((w) => NON_LOCALITY_WORDS.has(w));

  // Reject sentences or conversational text containing stop words when no explicit place keyword exists
  if (hasStopWord && !hasPlaceKeyword) {
    return {
      isValid: false, area: "", city: defaultCity,
      errorPrompt: `📍 That sounds like a sentence rather than a locality. Please type only your *neighbourhood / sector* — e.g., *Dwarka*, *Rohini*, or *Andheri West*.`,
    };
  }

  // Reject multi-word phrases (> 3 words) without explicit place keywords
  if (words.length > 3 && !hasPlaceKeyword) {
    return {
      isValid: false, area: "", city: defaultCity,
      errorPrompt: `📍 Too many words — please enter just your *locality and city* (e.g., *Vasant Kunj, Delhi*, *Koramangala, Bangalore*, *Hazratganj, Lucknow*).`,
    };
  }

  // If it contains conversational intent words (job, salary, call, etc.), reject as a sentence
  if (words.some((w) => ["job", "salary", "pagal", "call", "chahiye", "padhana", "padhna", "free", "demo", "lead", "leads", "contact", "pass", "kr", "lo", "mera", "meri", "hum", "know", "dikhta", "dikhti", "but", "bhi", "rahti", "rehti", "raha", "available", "want", "wait", "school", "nothing", "confirm", "oky", "pay", "payment", "arrange", "pl", "please", "scam", "scammer", "scammers", "login", "reset", "password", "invalid", "ready", "tomorrow", "check", "later", "fine", "sure", "cancel", "stop", "test", "comfortable"].includes(w))) {
    return {
      isValid: false, area: "", city: defaultCity,
      errorPrompt: `📍 That doesn't look like a locality. Please share only your *neighbourhood and city* — e.g., *Janakpuri, Delhi*, *Bandra, Mumbai*, or *Sector 15, Noida*.`,
    };
  }

  // Proper name validation without place keyword (e.g. "Saket", "Bandra", "Civil Lines")
  // Reject gibberish: must have vowels and no consonant jam (e.g. "asdfghjk")
  const hasVowels = /[aeiouy]/i.test(clean);
  const hasConsonantJam = /[^aeiouy\s]{5,}/i.test(clean);
  const isGibberish = !hasVowels || hasConsonantJam;

  // Words with numbers attached (e.g. Meenu123, test99) are never valid standalone proper names for localities
  const hasEmbeddedDigits = words.some((w) => /[a-zA-Z]/.test(w) && /\d/.test(w) && !/^(b|c|d|e|f|g|h|p|q|s|m|l)\d{1,3}$/i.test(w));
  // Reject person titles and names when no place indicator is present (e.g. "Dr Rakesh", "Afzal Alam", "Priya Sharma", "Ishu Mittal")
  const hasPersonTitle = !hasPlaceKeyword && words.some((w) => /^(dr|doctor|prof|professor|mr|mrs|ms|er|adv|ca|sir|madam|mam)$/i.test(w));
  const hasPersonSurname = !hasPlaceKeyword && words.some((w) =>
    /^(sharma|verma|gupta|singh|kumar|chauhan|mishra|alam|ali|khan|yadav|tiwari|tripathi|pandey|shukla|bhatnagar|chadha|chawla|lalwani|lakshmi|bhatia|kaur|saxena|mathur|joshi|agarwal|agrawal|jain|dubey|malhotra|kapoor|khanna|arora|sethi|sood|mehta|shah|patel|reddy|nair|rao|das|banerjee|mukherjee|mittal|tanwar|jatav|pahuja|singhal|rawat|vashisht|thakur|sevak|prasad|garg|goel|bansal|khandelwal|agarwala)$/i.test(w)
  );
  const hasPersonGivenName = !hasPlaceKeyword && words.some((w) =>
    /^(rakesh|ramesh|suresh|mahesh|mukesh|rajesh|dinesh|anil|sunil|amit|rahul|rohit|vikas|vikram|vinay|vijay|sanjay|ajay|deepak|manoj|pankaj|ashok|alok|sachin|gaurav|saurabh|priya|pooja|neha|anjali|swati|shweta|divya|kavita|sunita|anita|rekha|meena|charu|somya|vakeel|sajid|afzal|arun|varun|tarun|neeraj|dheeraj|suraj|akash|aakash|vivek|abhishek|manish|ashish|mohit|sumit|nisha|sneha|preeti|priti|shilpa|richa|jyoti|ritu|monika|poonam|rashmi|bhavna|arti|aarti)$/i.test(w)
  );
  const isPasswordOrJunkWord = words.some((w) => /^(qwerty|asdf|zxcv|123456|pass123|password123|password|testing|default)$/i.test(w));

  // If clean has a genuine Indian place indicator (nagar, vihar, sector, colony, road, etc.)
  if (hasPlaceKeyword && !looksLikeSubjectOnlyText(clean) && !isGibberish && !hasEmbeddedDigits && !isPasswordOrJunkWord) {
    const nonPlaceWords = clean.replace(PLACE_INDICATORS, "").toLowerCase().split(/[\s,.-]+/).filter(Boolean);
    const isOnlyPlaceKeyword = nonPlaceWords.length === 0 && !/\d/.test(clean);
    const hasOnlyStopWordsWithPlace = nonPlaceWords.length > 0 && nonPlaceWords.every((w) => NON_LOCALITY_WORDS.has(w));
    if (!isOnlyPlaceKeyword && !hasOnlyStopWordsWithPlace) {
      const formatted = clean
        .split(/\s+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(" ");
      return {
        isValid: true,
        area: formatted,
        city: defaultCity,
      };
    }
  }

  // If clean does NOT have a place keyword, it MUST match a recognized Indian locality from our databases!
  // Arbitrary random words (e.g. "Ready", "Pl arrange", "Scammers", "How to pay", "Tomorrow") are strictly rejected!
  const cleanLower = clean.toLowerCase();
  const recognizedCandidate =
    PROMINENT_LOCALITIES.find((l) => cleanLower === l.name || cleanLower.includes(l.name)) ||
    GEO_LOCALITIES.find((l) => cleanLower === l.name.toLowerCase() || cleanLower.includes(l.name.toLowerCase().split(" (")[0]));

  if (recognizedCandidate && !looksLikeSubjectOnlyText(clean) && !hasPersonSurname && !hasPersonGivenName) {
    const formatted = (recognizedCandidate.name.split(" (")[0])
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");
    return {
      isValid: true,
      area: formatted,
      city: recognizedCandidate.city || defaultCity,
    };
  }

  return {
    isValid: false, area: "", city: defaultCity,
    errorPrompt: `📍 That locality was not recognized. Please enter a valid *area and city* — for example:\n• *Rohini, Delhi*\n• *Sector 62, Noida*\n• *Bandra, Mumbai*\n• *Koramangala, Bangalore*\n• *Online*`,
  };
}

/**
 * Checks whether a given location string is an authentic, available/recognized locality or city in India.
 * Rejects conversational sentences, questions, action words, and arbitrary random words.
 */
export function isAvailableOrKnownLocation(rawArea?: string | null, cityHint?: string): boolean {
  if (!rawArea || typeof rawArea !== "string") return false;
  const res = validateAndCleanLocality(rawArea, cityHint || "Delhi", true);
  return Boolean(res.isValid && res.area);
}

/**
 * Extracts ONLY the location segment from structured multi-line / pipe messages,
 * e.g. "1. Location | Laxminagar, Nirman Vihar" -> "Laxminagar, Nirman Vihar".
 * Never returns subject/class lines. Returns null when no labeled location found,
 * so callers can fall back to the whole message for simple single-area inputs.
 */
export function extractLocationSegment(raw: string): string | null {
  if (!raw || typeof raw !== "string") return null;

  const lines = raw.split(/\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return null;

  const INDIAN_CITY_RE = /\b(delhi|mumbai|noida|greater\s*noida|gurgaon|gurugram|faridabad|ghaziabad|bangalore|pune|kolkata|chennai|hyderabad)\b/i;

  // Same-line label + value: "1. Location | Laxminagar, Nirman Vihar" / "Area: Sector 62"
  const locLabelWithValRe = /^(?:[\s\d\.\)\u{1F3FB}-\u{1F3FF}\u200d\u2640-\u2642\u2700-\u27bf]*?)(?:location|area|locality|city|address|teaching\s+area)\b\s*[:\|=\-\/]\s*(.+)$/iu;
  // Label-ish line containing a location keyword (value on next line): "1️⃣ Your Location / Area"
  const locKeywordRe = /\b(?:location|area|locality|city|address)\b/i;
  // Embedded statement within a single line: "my location is X" / "i live in X" / "location: X"
  const embeddedLocRe = /(?:my\s+(?:new\s+)?(?:location|area|locality|city)\s+(?:is|hai)|i\s+(?:live|stay|am\s+staying|am\s+living)\s+(?:in|at)|i\s+am\s+from|currently\s+(?:in|at)|location\s*:)\s*(.+)$/i;

  const takeFirstSegment = (s: string) =>
    s.split(/\s*\|\s*/)[0].trim().replace(/^[,.\s-]+|[,.\s-]+$/g, "");

  // 1. Same-line label + value
  for (const line of lines) {
    const m = line.match(locLabelWithValRe);
    if (m) {
      const val = takeFirstSegment(m[1]);
      if (val.length > 0) return val;
    }
  }

  // 2. Embedded statement within a single line (capture only that line's tail)
  for (const line of lines) {
    const m = line.match(embeddedLocRe);
    if (m) {
      const val = takeFirstSegment(m[1]);
      if (val.length > 0) return val;
    }
  }

  // 3. Short label-ish line containing a location keyword -> next line is the value
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].length <= 50 && locKeywordRe.test(lines[i]) && i + 1 < lines.length) {
      const val = takeFirstSegment(lines[i + 1]);
      if (val.length > 0) return val;
    }
  }

  // 4. Multi-line message with subject/class content -> first line if it looks like a place
  const hasSubjectWords = /\b(math|maths|mathematics|science|subject|subjects|class|grade|all\s*subject|teach|hindi|english|biology|physics|chemistry|accounts|commerce|economics|computer)\b/i.test(raw);
  if (hasSubjectWords && lines.length > 1) {
    const first = lines[0];
    if (
      first.length > 0 &&
      first.length <= 70 &&
      (PLACE_INDICATORS.test(first) || INDIAN_CITY_RE.test(first))
    ) {
      return first;
    }
  }

  // 5. Single line with pipe/dash separators -> first segment if it looks like a place
  if (lines.length === 1) {
    const parts = lines[0].split(/\s*\|\s*|\s*-\s*/);
    if (parts.length > 1) {
      const first = takeFirstSegment(parts[0]);
      if (
        first.length > 0 &&
        first.length <= 70 &&
        (PLACE_INDICATORS.test(first) || INDIAN_CITY_RE.test(first))
      ) {
        return first;
      }
    }
  }

  return null;
}

/**
 * Validates and aligns raw subject input to canonical platform taxonomy.
 * Enforces critical educational rules:
 * - Class 1 to 8: strictly NO Physics, Chemistry, Biology! Normalizes to "Science" and "All Subjects (Class 1-8)".
 * - Rejects non-academic or unsupported subjects (cooking, driving, dance, etc.).
 * - Ensures 100% overlap with platform matching engine so lead notifications are dispatched.
 */
const CANONICAL_SET = new Set(ALL_CANONICAL_SUBJECTS);

const ROMAN_MAP: Record<number, string> = {
  1: "I", 2: "II", 3: "III", 4: "IV", 5: "V", 6: "VI",
  7: "VII", 8: "VIII", 9: "IX", 10: "X", 11: "XI", 12: "XII",
};

const COMBO_SUBJECTS_BY_GRADE: Record<number, string> = {
  1: "All Subjects For Class I",
  2: "All Subjects For Class II",
  3: "All Subjects For Class III",
  4: "All Subjects For Class IV",
  5: "All Subjects For Class V",
  6: "All Subjects For Class VI",
  7: "All Subjects For Class VII",
  8: "All Subjects For Class VIII",
  9: "All Subjects For Class IX",
  10: "All Subjects For Class X",
};

/**
 * Validates and aligns raw subject input to official platform taxonomy (lib/subject-taxonomy.ts).
 * Only accepts inputs that successfully match canonical subjects.
 * Rejects non-matching or arbitrary inputs so that tutor-lead notifications are 100% dispatchable.
 */
export function validateAndAlignSubjects(
  rawInput: unknown,
  classLevel?: string
): { isValid: boolean; subjects: string[]; humanLabel: string; errorPrompt?: string } {
  if (!rawInput) {
    return {
      isValid: false,
      subjects: [],
      humanLabel: "",
      errorPrompt: `📚 Which subjects do you teach? Examples:\n• *All Subjects* (for Classes 1–8)\n• *Mathematics, Science* (for Classes 9–10)\n• *Physics, Chemistry* or *Accountancy, Economics* (for Classes 11–12)`,
    };
  }

  // Capture raw text for use in error messages
  const rawInputStr = Array.isArray(rawInput) ? rawInput.join(", ") : String(rawInput);
  const displayInput = rawInputStr.trim().slice(0, 30) + (rawInputStr.trim().length > 30 ? "..." : "");

  const rawList: string[] = Array.isArray(rawInput)
    ? rawInput.flatMap((s) => String(s).split(/[,&+\/\n]|(?:\band\b)|(?:\baur\b)/i))
    : String(rawInput).split(/[,&+\/\n]|(?:\band\b)|(?:\baur\b)/i);

  const cleanTokens = rawList.map((t) => t.trim()).filter((t) => t.length > 0);
  if (cleanTokens.length === 0) {
    return {
      isValid: false,
      subjects: [],
      humanLabel: "",
      errorPrompt: `📚 No valid subjects detected. Please enter subject names like:\n• *All Subjects* (Classes 1–8)\n• *Mathematics, Science*\n• *Physics, Chemistry*`,
    };
  }

  const classGradeList = parseClassGradesFromText(classLevel || "").filter((g) => g >= 1 && g <= 12);
  // For a RANGE (e.g. "Class 11-12") naming a single grade would be wrong — keep
  // the subject bare so dedupe attaches the tutor's full class span.
  const grade = classGradeList.length === 1 ? classGradeList[0] : classGradeList.length > 1 ? null : parseGrade(classLevel);
  const isPrimary = (grade !== null && grade <= 5) || /primary|kg|nursery|1\s*[-–to]\s*5/i.test(classLevel || "");
  const isMiddle = (grade !== null && grade >= 6 && grade <= 8) || /middle|6\s*[-–to]\s*8/i.test(classLevel || "");
  const hasSenior = /\b(9|10|11|12|ix|x|xi|xii|neet|jee|senior|secondary|6\s*[-–to]\s*10|9\s*[-–to]\s*10|9\s*[-–to]\s*12|1\s*[-–to]\s*10|1\s*[-–to]\s*12)\b/i.test(classLevel || "");
  const isBelow9 = !hasSenior && ((grade !== null && grade <= 8) || isPrimary || isMiddle || /1\s*[-–to]\s*8|upto\s*8|till\s*8/i.test(classLevel || ""));
  const isBelow11 = (grade !== null && grade <= 10) || /9\s*[-–to]\s*10|secondary|6\s*[-–to]\s*10/i.test(classLevel || "") || (!hasSenior && isBelow9);

  const matchedSubjects = new Set<string>();
  let hasUnsupportedHobby = false;
  let seniorAllSubjectsRequested = false;

  for (const token of cleanTokens) {
    let t = token.toLowerCase();

    // Ignore pure conversational greetings or non-subject filler
    if (/^(hi|hello|hey|namaste|sir|madam|ji|ok|okay|yes|haan|theek|thik|batao|karo|plz|please|call|number|no|nahi)$/i.test(t)) {
      continue;
    }
    const strippedAck = t.replace(/^(yes|ok|okay|no|nahi)\s+/i, "").trim();
    if (strippedAck && strippedAck !== t) {
      t = strippedAck;
    }

    if (
      /\b(acoustical|chess|engineering|mechanical|civil\s*eng|electrical\s*eng)\b/i.test(t) &&
      !/computer|software/i.test(t)
    ) {
      hasUnsupportedHobby = true;
      continue;
    }

    // Ignore pure class level tokens (e.g. "Class 10", "Class 9-10", "10th", "Class X", "All Classes")
    if (
      /^(?:class|grade|std|standard)\s*(?:\d{1,2}|[ivx]+)(?:\s*(?:to|-|and|&)\s*(?:class|grade|std|standard)?\s*(?:\d{1,2}|[ivx]+))?$/i.test(t) ||
      /^\b(\d{1,2}(?:st|nd|rd|th)?|\b[ivx]+\b)(?:\s*(?:to|-|and|&)\s*(?:\d{1,2}(?:st|nd|rd|th)?|\b[ivx]+\b))?$/i.test(t) ||
      /^(all classes|all grades|primary|middle|senior|secondary|nursery|kg|lkg|ukg)$/i.test(t)
    ) {
      continue;
    }

    // Ignore pure locality / place tokens (e.g. "Dwarka Delhi", "Rohini", "Delhi NCR")
    if (
      !/math|science|english|hindi|sanskrit|social|sst|physics|chem|biology|account|commerce|computer|coding|business|studies|econom|history|geograph|political|psycholog|sociolog|french|german|spanish|urdu|evs|environmental|gk|botany|zoology|informatics|it\b/i.test(t) &&
      (validateAndCleanLocality(t).isValid || /vihar|nagar|road|enclave|colony|delhi|noida|gurgaon|sector|pur\b|ext\b|saket|dwarka|rohini/i.test(t))
    ) {
      continue;
    }

    // Reject non-academic hobbies, lifestyle or unsupported activities (cooking, driving, dance, gym, makeup, etc.)
    if (/\b(cooking|cookery|driving|driver|car\s*driving|gym|gymnasium|fitness|workout|bridal|makeup|groom\s*training|bride\s*training|nanny|babysitter|cricket|swimming|crypto|bitcoin|trading|dance|dancing|kathak|bharatanatyam|guitar|drums|piano|saxophone|harmonium|singing|opera|jazz|vocal\s*music|magic|skating)\b/i.test(t)) {
      hasUnsupportedHobby = true;
      continue;
    }

    // 1. Stream Combos: PCMB, PCM, PCB
    if (/\b(pcmb)\b/i.test(t)) {
      if (isBelow9) {
        matchedSubjects.add("All Subjects (Class 1-8)");
      } else if (grade && grade >= 9 && grade <= 10) {
        matchedSubjects.add(ROMAN_MAP[grade] ? `Maths for Class ${ROMAN_MAP[grade]}` : "Mathematics");
        matchedSubjects.add(ROMAN_MAP[grade] ? `Science for Class ${ROMAN_MAP[grade]}` : "Science");
      } else {
        matchedSubjects.add(grade && grade >= 11 && ROMAN_MAP[grade] ? `Physics For Class ${ROMAN_MAP[grade]}` : "Physics");
        matchedSubjects.add(grade && grade >= 11 && ROMAN_MAP[grade] ? `Chemistry For Class ${ROMAN_MAP[grade]}` : "Chemistry");
        matchedSubjects.add(grade && grade >= 11 && ROMAN_MAP[grade] ? `Maths for Class ${ROMAN_MAP[grade]}` : "Mathematics");
        matchedSubjects.add(grade && grade >= 11 && ROMAN_MAP[grade] ? `Biology for Class ${ROMAN_MAP[grade]}` : "Biology");
      }
      continue;
    }
    if (/\b(pcm)\b/i.test(t)) {
      if (isBelow9) {
        matchedSubjects.add("All Subjects (Class 1-8)");
      } else if (grade && grade >= 9 && grade <= 10) {
        matchedSubjects.add(ROMAN_MAP[grade] ? `Maths for Class ${ROMAN_MAP[grade]}` : "Mathematics");
        matchedSubjects.add(ROMAN_MAP[grade] ? `Science for Class ${ROMAN_MAP[grade]}` : "Science");
      } else {
        matchedSubjects.add(grade && grade >= 11 && ROMAN_MAP[grade] ? `Physics For Class ${ROMAN_MAP[grade]}` : "Physics");
        matchedSubjects.add(grade && grade >= 11 && ROMAN_MAP[grade] ? `Chemistry For Class ${ROMAN_MAP[grade]}` : "Chemistry");
        matchedSubjects.add(grade && grade >= 11 && ROMAN_MAP[grade] ? `Maths for Class ${ROMAN_MAP[grade]}` : "Mathematics");
      }
      continue;
    }
    if (/\b(pcb)\b/i.test(t)) {
      if (isBelow9) {
        matchedSubjects.add("All Subjects (Class 1-8)");
      } else if (grade && grade >= 9 && grade <= 10) {
        matchedSubjects.add(ROMAN_MAP[grade] ? `Science for Class ${ROMAN_MAP[grade]}` : "Science");
      } else {
        matchedSubjects.add(grade && grade >= 11 && ROMAN_MAP[grade] ? `Physics For Class ${ROMAN_MAP[grade]}` : "Physics");
        matchedSubjects.add(grade && grade >= 11 && ROMAN_MAP[grade] ? `Chemistry For Class ${ROMAN_MAP[grade]}` : "Chemistry");
        matchedSubjects.add(grade && grade >= 11 && ROMAN_MAP[grade] ? `Biology for Class ${ROMAN_MAP[grade]}` : "Biology");
      }
      continue;
    }

    // 2. Streams: Commerce, Humanities / Arts
    if (/\b(commerce|commerce\s*stream)\b/i.test(t)) {
      if (isBelow9) {
        matchedSubjects.add("All Subjects (Class 1-8)");
      } else if (!isBelow11) {
        matchedSubjects.add(grade && grade >= 11 && ROMAN_MAP[grade] ? `Accountancy for Class ${ROMAN_MAP[grade]}` : "Accountancy");
        matchedSubjects.add("Business Studies");
        matchedSubjects.add("Economics");
      }
      continue;
    }
    if (/\b(humanities|arts\s*stream)\b/i.test(t)) {
      if (isBelow9) {
        matchedSubjects.add("All Subjects (Class 1-8)");
      } else {
        matchedSubjects.add("Economics");
        matchedSubjects.add("History");
        matchedSubjects.add("Geography");
        matchedSubjects.add("Political Science");
      }
      continue;
    }

    // 3. All Subjects / Combo / General
    if (/all\s*subjects?|combo|sabhi|har\s*subject|general/i.test(t)) {
      const juniorBand = isBelow9 || classGradeList.some((g) => g >= 1 && g <= 8);
      const senior910 = classGradeList.filter((g) => g >= 9 && g <= 10);
      const senior1112 = classGradeList.filter((g) => g >= 11);
      if (juniorBand) {
        matchedSubjects.add("All Subjects (Class 1-8)");
      }
      if (senior910.length) {
        // Class 9-10: derive concrete core subjects instead of a combo label.
        // Per-class canonical labels ("Maths for Class IX/X") are taxonomy-valid.
        for (const g of senior910) {
          if (!ROMAN_MAP[g]) continue;
          matchedSubjects.add(`Maths for Class ${ROMAN_MAP[g]}`);
          matchedSubjects.add(`Science for Class ${ROMAN_MAP[g]}`);
        }
      }
      if (senior1112.length) {
        // Class 11-12 must never store "All Subjects" — ask for specific subjects.
        seniorAllSubjectsRequested = true;
      }
      if (!juniorBand && !senior910.length && !senior1112.length) {
        matchedSubjects.add("All Subjects");
      }
      continue;
    }

    // 4. Science & Maths duo (check before single Maths / Science)
    if (/science\s*(&|and|\+)\s*math|math\s*(&|and|\+)\s*science/i.test(t)) {
      if (isBelow9) {
        matchedSubjects.add("All Subjects (Class 1-8)");
      } else if (grade && grade >= 9 && grade <= 10 && ROMAN_MAP[grade]) {
        matchedSubjects.add(`Maths for Class ${ROMAN_MAP[grade]}`);
        matchedSubjects.add(`Science for Class ${ROMAN_MAP[grade]}`);
      } else {
        matchedSubjects.add("Mathematics");
        matchedSubjects.add("Science");
      }
      continue;
    }

    // 5. Mathematics (with Hindi Ganit and abbreviations) — till Class 8 counts as All Subjects (Class 1-8)
    if (/\b(maths?|math[e]?matics?|algebra|calculus|geometry|trig|quant|arithmetic|mths?|ganit)\b/i.test(t)) {
      if (isBelow9) {
        matchedSubjects.add("All Subjects (Class 1-8)");
      } else if (grade && grade >= 9 && grade <= 12 && ROMAN_MAP[grade]) {
        matchedSubjects.add(`Maths for Class ${ROMAN_MAP[grade]}`);
      } else {
        matchedSubjects.add("Mathematics");
      }
      continue;
    }

    // 6. Science / EVS (with Hindi Vigyan) — till Class 8 counts as All Subjects (Class 1-8)
    if (
      /\b(science|general\s*science|sci|evs|environmental|scince|vigyan)\b/i.test(t) &&
      !/computer|comp\b|political|pol\b|social|data\s*science/i.test(t)
    ) {
      if (isBelow9) {
        matchedSubjects.add("All Subjects (Class 1-8)");
      } else if (grade && grade >= 9 && grade <= 10 && ROMAN_MAP[grade]) {
        matchedSubjects.add(`Science for Class ${ROMAN_MAP[grade]}`);
      } else {
        matchedSubjects.add("Science");
      }
      continue;
    }

    // 7. English & Spoken English
    if (/\b(spoken\s*english|english\s*speaking|speaking)\b/i.test(t)) {
      matchedSubjects.add("Spoken English");
      continue;
    }
    if (/\b(english|grammar|literature|comprehension|eng|engish|angrezi)\b/i.test(t)) {
      if (isBelow9) {
        matchedSubjects.add("All Subjects (Class 1-8)");
      } else if (grade && grade <= 10) {
        matchedSubjects.add("English for IX - X");
      } else if (grade && grade <= 12) {
        matchedSubjects.add("English for XI - XII");
      } else {
        matchedSubjects.add("English");
      }
      continue;
    }

    // 8. Hindi & Sanskrit
    if (/\b(hindi|vyakaran)\b/i.test(t)) {
      if (isBelow9) {
        matchedSubjects.add("All Subjects (Class 1-8)");
      } else if (grade && grade <= 10) {
        matchedSubjects.add("Hindi for Class IX or X");
      } else if (grade && grade <= 12) {
        matchedSubjects.add("Hindi for Class XI or XII");
      } else {
        matchedSubjects.add("Hindi");
      }
      continue;
    }
    if (/\b(sanskrit)\b/i.test(t)) {
      if (isBelow9) {
        matchedSubjects.add("All Subjects (Class 1-8)");
      } else {
        matchedSubjects.add("Sanskrit");
      }
      continue;
    }

    // 9. Social Studies / SST / History / Geography / Civics / Pol Science
    if (/\b(social\s*studies|sst|social\s*science|samajik\s*vigyan|gk|general\s*knowledge)\b/i.test(t)) {
      if (isBelow9) {
        matchedSubjects.add("All Subjects (Class 1-8)");
      } else if (grade && grade >= 9 && grade <= 10 && ROMAN_MAP[grade]) {
        matchedSubjects.add(`Social Studies for Class ${ROMAN_MAP[grade]}`);
      } else if (grade && grade >= 11) {
        // Class 11-12 does not have Social Studies / Social Science
      } else {
        matchedSubjects.add("Social Studies");
      }
      continue;
    }
    if (/\b(history|itihas)\b/i.test(t)) {
      if (isBelow9) matchedSubjects.add("All Subjects (Class 1-8)");
      else matchedSubjects.add("History");
      continue;
    }
    if (/\b(geography|bhugol)\b/i.test(t)) {
      if (isBelow9) matchedSubjects.add("All Subjects (Class 1-8)");
      else matchedSubjects.add("Geography");
      continue;
    }
    if (/\b(political\s*science|pol\s*science|civics|polity)\b/i.test(t)) {
      if (isBelow9) matchedSubjects.add("All Subjects (Class 1-8)");
      else matchedSubjects.add("Political Science");
      continue;
    }
    if (/\b(psychology)\b/i.test(t)) { matchedSubjects.add("Psychology"); continue; }
    if (/\b(sociology)\b/i.test(t)) { matchedSubjects.add("Sociology"); continue; }
    if (/\b(philosophy)\b/i.test(t)) { matchedSubjects.add("Philosophy"); continue; }

    // 10. Computer Science / Coding / IT / Python
    if (/\b(computer\s*science|computer|cs|coding|python|java|c\+\+|programming|it\b|ai\b|robotics)\b/i.test(t)) {
      if (/python/i.test(t)) matchedSubjects.add("Python");
      else if (/coding|programming/i.test(t)) matchedSubjects.add("Coding");
      else if (/it\b|information/i.test(t)) matchedSubjects.add("Information Technology");
      else matchedSubjects.add("Computer Science");
      continue;
    }

    // 11. Senior Sciences: Physics, Chemistry, Biology
    // Class 1-8: strictly All Subjects
    // Class 9-10: mapped to Science (CBSE/ICSE school curriculum)
    // Class 11-12: stream-specific (Physics for Class XI/XII, etc.)
    if (/\b(physics|phy|phyics|bhautiki)\b/i.test(t)) {
      if (isBelow9) {
        matchedSubjects.add("All Subjects (Class 1-8)");
      } else if (grade && grade >= 9 && grade <= 10) {
        matchedSubjects.add(ROMAN_MAP[grade] ? `Science for Class ${ROMAN_MAP[grade]}` : "Science");
      } else if (grade && grade >= 11 && ROMAN_MAP[grade]) {
        matchedSubjects.add(`Physics For Class ${ROMAN_MAP[grade]}`);
      } else if (isBelow11) {
        matchedSubjects.add("Science");
      } else {
        matchedSubjects.add("Physics");
      }
      continue;
    }

    if (/\b(chemistry|chem|chemstry|rasayan)\b/i.test(t)) {
      if (isBelow9) {
        matchedSubjects.add("All Subjects (Class 1-8)");
      } else if (grade && grade >= 9 && grade <= 10) {
        matchedSubjects.add(ROMAN_MAP[grade] ? `Science for Class ${ROMAN_MAP[grade]}` : "Science");
      } else if (grade && grade >= 11 && ROMAN_MAP[grade]) {
        matchedSubjects.add(`Chemistry For Class ${ROMAN_MAP[grade]}`);
      } else if (isBelow11) {
        matchedSubjects.add("Science");
      } else {
        matchedSubjects.add("Chemistry");
      }
      continue;
    }

    if (/\b(biology|botany|zoology|bio|jeev\s*vigyan)\b/i.test(t)) {
      if (isBelow9) {
        matchedSubjects.add("All Subjects (Class 1-8)");
      } else if (grade && grade >= 9 && grade <= 10) {
        matchedSubjects.add(ROMAN_MAP[grade] ? `Science for Class ${ROMAN_MAP[grade]}` : "Science");
      } else if (grade && grade >= 11 && ROMAN_MAP[grade]) {
        matchedSubjects.add(`Biology for Class ${ROMAN_MAP[grade]}`);
      } else if (isBelow11) {
        matchedSubjects.add("Science");
      } else {
        matchedSubjects.add("Biology");
      }
      continue;
    }

    // 12. Commerce & Management (Class 11+)
    if (/\b(accounts?|accountancy|acc|bahi\s*khata)\b/i.test(t)) {
      if (!isBelow11) {
        matchedSubjects.add(grade && grade >= 11 && ROMAN_MAP[grade] ? `Accountancy for Class ${ROMAN_MAP[grade]}` : "Accountancy");
      }
      continue;
    }
    if (/\b(business\s*studies|bst)\b/i.test(t)) {
      if (!isBelow11) matchedSubjects.add("Business Studies");
      continue;
    }
    if (/\b(economics?|micro|macro|eco|arthashastra)\b/i.test(t)) {
      if (!isBelow9) matchedSubjects.add("Economics");
      continue;
    }

    // 13. Regional Indian Languages
    if (/\b(punjabi)\b/i.test(t)) { matchedSubjects.add("Punjabi"); matchedSubjects.add("Punjabi Language"); continue; }
    if (/\b(urdu)\b/i.test(t)) { matchedSubjects.add("Urdu"); matchedSubjects.add("Urdu Language"); continue; }
    if (/\b(marathi)\b/i.test(t)) { matchedSubjects.add("Marathi"); matchedSubjects.add("Marathi Language"); continue; }
    if (/\b(bengali|bangla)\b/i.test(t)) { matchedSubjects.add("Bengali"); matchedSubjects.add("Bengali Language"); continue; }
    if (/\b(gujarati)\b/i.test(t)) { matchedSubjects.add("Gujarati"); matchedSubjects.add("Gujarati Language"); continue; }
    if (/\b(tamil)\b/i.test(t)) { matchedSubjects.add("Tamil"); matchedSubjects.add("Tamil Langauge"); continue; }
    if (/\b(telugu)\b/i.test(t)) { matchedSubjects.add("Telugu"); matchedSubjects.add("Telugu Language"); continue; }
    if (/\b(kannada)\b/i.test(t)) { matchedSubjects.add("Kannada"); matchedSubjects.add("Kannada Language"); continue; }
    if (/\b(malayalam)\b/i.test(t)) { matchedSubjects.add("Malayalam"); matchedSubjects.add("Malayalam Language"); continue; }
    if (/\b(odia)\b/i.test(t)) { matchedSubjects.add("Odia"); matchedSubjects.add("Odia language"); continue; }

    // 14. International / Foreign Languages
    if (/\b(french)\b/i.test(t)) { matchedSubjects.add("French Language"); continue; }
    if (/\b(german)\b/i.test(t)) { matchedSubjects.add("German Language"); continue; }
    if (/\b(spanish)\b/i.test(t)) { matchedSubjects.add("Spanish Language"); continue; }
    if (/\b(japanese)\b/i.test(t)) { matchedSubjects.add("Japanese Language"); continue; }
    if (/\b(chinese|mandarin)\b/i.test(t)) { matchedSubjects.add("Chinese Language (Mandarin)"); continue; }
    if (/\b(russian)\b/i.test(t)) { matchedSubjects.add("Russian Language"); continue; }
    if (/\b(arabic)\b/i.test(t)) { matchedSubjects.add("Arabic Language"); continue; }
    if (/\b(italian)\b/i.test(t)) { matchedSubjects.add("Italian Language"); continue; }

    // 15. Specialized Skills / Early Education
    if (/\b(abacus)\b/i.test(t)) { matchedSubjects.add("Abacus"); continue; }
    if (/\b(vedic\s*maths?)\b/i.test(t)) { matchedSubjects.add("Vedic Maths"); continue; }
    if (/\b(phonics|jolly\s*phonics)\b/i.test(t)) { matchedSubjects.add("Jolly Phonics"); matchedSubjects.add("Phonetics"); continue; }
    if (/\b(nursery|playgroup|kindergarten|kg)\b/i.test(t)) {
      matchedSubjects.add("Nursery");
      matchedSubjects.add("All Subjects For KG (Kindergarten)");
      matchedSubjects.add("All Subjects for Preparatory");
      continue;
    }
    if (/\b(drawing|painting|sketching|art|fine\s*arts)\b/i.test(t)) { matchedSubjects.add("Drawing"); matchedSubjects.add("Painting"); continue; }
    if (/\b(yoga)\b/i.test(t)) { matchedSubjects.add("Yoga"); continue; }
    if (/\b(chess)\b/i.test(t)) { matchedSubjects.add("Chess"); continue; }

    // 16. Competitive Exams
    if (/\b(iit|jee|iit-jee)\b/i.test(t)) {
      matchedSubjects.add("Maths for IITJEE");
      matchedSubjects.add("Physics for IITJEE");
      matchedSubjects.add("Chemistry for IITJEE");
      continue;
    }
    if (/\b(neet|medical\s*entrance)\b/i.test(t)) {
      matchedSubjects.add("Biology for NEET");
      matchedSubjects.add("Physics for NEET");
      matchedSubjects.add("Chemistry for NEET");
      continue;
    }
    if (/\b(cuet)\b/i.test(t)) { matchedSubjects.add("CUET"); continue; }
    if (/\b(cat)\b/i.test(t)) { matchedSubjects.add("Maths for CAT"); continue; }
    if (/\b(upsc|upse|civil\s*services)\b/i.test(t)) { matchedSubjects.add("Civil Services"); continue; }

    // 17. Taxonomy Direct Search Fallback:
    // Try exact or normalized search against ALL_CANONICAL_SUBJECTS
    const norm = normalizeTaxonomySubject(token);
    if (norm && CANONICAL_SET.has(norm)) {
      matchedSubjects.add(norm);
      continue;
    }

    const exactMatch = ALL_CANONICAL_SUBJECTS.find((s) => s.toLowerCase() === t);
    if (exactMatch) {
      matchedSubjects.add(exactMatch);
      continue;
    }

    // Try multi-token search from taxonomy
    const searchHits = searchTaxonomySubjects(token, classLevel);
    if (searchHits.length > 0) {
      matchedSubjects.add(searchHits[0].subject);
      continue;
    }
  }

  // Tutors teaching Class 1-8 get clean canonical "All Subjects (Class 1-8)" without duplicates
  if (isBelow9 && matchedSubjects.size > 0) {
    matchedSubjects.add("All Subjects (Class 1-8)");
  }

  // Strict Validation: Every single subject accepted MUST exist in the canonical platform taxonomy!
  const rawCanonical = Array.from(matchedSubjects).filter((s) => CANONICAL_SET.has(s));
  const strictlyCanonical = deduplicateAndNormalizeSubjects(
    rawCanonical,
    classLevel ? [classLevel] : undefined
  );

  if (strictlyCanonical.length === 0) {
    if (seniorAllSubjectsRequested) {
      return {
        isValid: false,
        subjects: [],
        humanLabel: "",
        errorPrompt: `⚠️ For Classes 9–12, please share *specific subjects* — e.g., *Mathematics, Science, SST, English* (for 9–10) or *Physics, Chemistry, Accountancy, Economics* (for 11–12).\n\n"All Subjects" is strictly for Classes 1–8.`,
      };
    }
    if (hasUnsupportedHobby) {
      const hobbyMatch = rawInputStr.match(/\b(cooking|cookery|driving|cricket|swimming|dance|dancing|gym|fitness|yoga(?!\s*class)|guitar|drums|piano|singing|chess|skating|makeup|nanny)\b/i);
      const hobbyWord = hobbyMatch ? hobbyMatch[0].charAt(0).toUpperCase() + hobbyMatch[0].slice(1).toLowerCase() : "this subject";
      return {
        isValid: false,
        subjects: [],
        humanLabel: "",
        errorPrompt: `⚠️ We currently only match verified *academic school & exam subjects* (not *${hobbyWord}*).\n\nPlease share academic subjects such as:\n• *All Subjects* (Classes 1–8)\n• *Mathematics, Science, SST, English*\n• *Physics, Chemistry, Biology*\n• *Accountancy, Business Studies, Economics*`,
      };
    }
    return {
      isValid: false,
      subjects: [],
      humanLabel: "",
      errorPrompt: `📚 I couldn't recognize "*${displayInput}*" as an academic subject.\n\nPlease reply with subjects like:\n• *All Subjects* (Classes 1–8)\n• *Mathematics, Science, English*\n• *Physics, Chemistry, Biology*\n• *Accountancy, Business Studies*`,
    };
  }

  const humanLabel = strictlyCanonical.slice(0, 4).join(", ");

  return {
    isValid: true,
    subjects: strictlyCanonical,
    humanLabel,
  };
}

/**
 * Deduplicates synonymous subjects and enforces the Class 1-8 ("All Subjects")
 * vs Class 9-10 (general board subjects, no sub-branches) vs Class 11-12 (stream subjects) rules.
 */
export function deduplicateAndNormalizeSubjects(
  subjects: string[],
  classLevels?: string[]
): string[] {
  return normalizeSubjectsForClassRule(subjects, classLevels || []);
}

/**
 * Returns sensible quick-reply suggestions and prompt for a given subject.
 * Guarantees that users are never prompted with invalid grades (e.g. Class 1-8 for Physics).
 */
export function getSubjectClassSuggestions(subject: string): { prompt: string; quickReplies: string[] } {
  const s = subject.toLowerCase();

  // Senior Sciences
  if (/physic|chem|bio|neet|jee/i.test(s)) {
    const name = /chem/i.test(s) ? "Chemistry" : /bio/i.test(s) ? "Biology" : "Physics";
    return {
      prompt: `Which classes do you teach ${name} for? 📚`,
      quickReplies: ["Class 11-12", "Class 9-10 (Science)", "JEE / NEET"],
    };
  }

  // Commerce & Management
  if (
    /\b(accounts?|accountancy|b\.?\s*com|commerce|business\s*studies|\bbst\b|ca\s*foundation|\bcma\b)\b/i.test(s) &&
    !/computer|coding|python|programming/i.test(s)
  ) {
    return {
      prompt: `Which classes do you teach Commerce / Accountancy for? 📚`,
      quickReplies: ["Class 11-12", "B.Com / College", "CUET"],
    };
  }

  // Humanities / Arts Senior Electives
  if (/political\s*science|pol\s*science|sociology|psychology|legal\s*studies/i.test(s)) {
    return {
      prompt: `Which classes do you teach ${subject} for? 📚`,
      quickReplies: ["Class 11-12", "Class 9-10 (Social Science)", "CUET"],
    };
  }

  // Foreign Languages
  if (/french|german|spanish|japanese|russian|chinese|arabic|foreign\s*language/i.test(s)) {
    return {
      prompt: `Which classes do you teach ${subject} for? 🌍`,
      quickReplies: ["Class 6-8", "Class 9-10", "Class 11-12"],
    };
  }

  // Sanskrit
  if (/sanskrit/i.test(s)) {
    return {
      prompt: `Which classes do you teach Sanskrit for? 📚`,
      quickReplies: ["Class 6-8", "Class 9-10", "Class 11-12"],
    };
  }

  // All Subjects / Combo (strictly Classes 1-8)
  if (/all\s*subjects?|combo/i.test(s)) {
    return {
      prompt: `Which classes do you teach All Subjects up to? 📚`,
      quickReplies: ["Pre-Primary to Class 3", "Class 1-5", "Class 6-8", "Class 1-8"],
    };
  }

  // Mathematics
  if (/math/i.test(s)) {
    return {
      prompt: `Which classes do you teach Mathematics for? 📚`,
      quickReplies: ["Class 1-8 (All Subjects)", "Class 9-10", "Class 11-12", "JEE"],
    };
  }

  // Computer Science & Coding
  if (/computer|coding|python|java|c\+\+|programming/i.test(s)) {
    return {
      prompt: `Which classes do you teach Computer Science / Coding for? 💻`,
      quickReplies: ["Class 9-10", "Class 11-12", "Class 1-8 (All Subjects)"],
    };
  }

  // Languages: English & Hindi
  if (/english|hindi/i.test(s)) {
    return {
      prompt: `Which classes do you teach ${subject} for? 📚`,
      quickReplies: ["Class 1-8 (All Subjects)", "Class 9-10", "Class 11-12"],
    };
  }

  return {
    prompt: `Which classes do you teach ${subject} for? 📚`,
    quickReplies: ["Class 1-8", "Class 9-10", "Class 11-12"],
  };
}

const WORD_GRADES: Record<string, number> = {
  first: 1,
  second: 2,
  third: 3,
  fourth: 4,
  fifth: 5,
  sixth: 6,
  seventh: 7,
  eighth: 8,
  ninth: 9,
  tenth: 10,
  eleventh: 11,
  twelfth: 12,
};

export function parseGrade(s?: string | null): number | null {
  if (!s) return null;
  const lower = s.trim().toLowerCase();

  // 1. Check word numbers (e.g. "third class", "fifth")
  for (const [w, g] of Object.entries(WORD_GRADES)) {
    if (new RegExp(`\\b${w}\\b`, "i").test(lower)) return g;
  }

  // 2. Check Roman numerals (e.g. "Class III", "VI")
  const romanMatch = lower.match(/\b(xii|xi|viii|vii|vi|iv|ix|iii|ii|x|v|i)\b/i);
  if (romanMatch) {
    const ROMANS: Record<string, number> = {
      i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10, xi: 11, xii: 12,
    };
    const val = ROMANS[romanMatch[1].toLowerCase()];
    if (val) return val;
  }

  // 3. Check digits with optional ordinals: "3rd", "3", "3rd class", "class 3", "10th"
  const digitMatch = lower.match(/(\b1[0-2]|\b[1-9])(?:\s*(?:st|nd|rd|th))?(?!\d)/i);
  if (digitMatch) {
    return parseInt(digitMatch[1], 10);
  }

  return null;
}

/**
 * Validates if the selected class makes educational common sense for the given subjects.
 * If invalid, explains why and provides smart alternative buttons to resolve the ambiguity.
 */
export function validateSubjectClassCompatibility(
  subjects: string[],
  classInput: string,
  userType: "TUTOR" | "PARENT" = "TUTOR"
): ValidationResult {
  const cleanCls = classInput.trim();
  const lowerCls = cleanCls.toLowerCase();

  // Guard: Reject non-academic / unsupported subjects
  const nonAcademic = subjects.filter((s) => /cooking|driving|dance|cricket|makeup|gym|crypto/i.test(s));
  if (nonAcademic.length > 0 && subjects.length === nonAcademic.length) {
    return {
      isValid: false,
      reason: "We currently only provide tutors for academic school and exam subjects (All Subjects for Classes 1–8, school subjects for Classes 9–10, and stream subjects for Classes 11–12). 📚",
      suggestedReplies: ["All Subjects (Class 1-8)", "Maths & Science (9-10)", "Physics / Chem (11-12)", "Commerce (11-12)"],
    };
  }

  // If user clicked a disambiguation button like "Class 1-5 (All Subjects)"
  if (/all\s*subjects?/i.test(lowerCls)) {
    return {
      isValid: true,
      switchedSubject: ["All Subjects"],
      switchedClass: cleanCls.replace(/\(all\s*subjects?\)/i, "").trim() || "Class 1-5",
    };
  }

  // If user clicked "Class 9-10 (Science)" when previously on Physics
  if (/science/i.test(lowerCls)) {
    return {
      isValid: true,
      switchedSubject: ["Science"],
      switchedClass: cleanCls.replace(/\(science\)/i, "").trim() || "Class 9-10",
    };
  }

  // Robust grade extraction supporting 3rd, 3rd class, third, Class 3, etc.
  const grade = parseGrade(lowerCls);
  const isPrimary = (grade !== null && grade <= 5) || /primary|kg|nursery|pre|1\s*[-–to]\s*5/i.test(lowerCls);
  const isMiddle = (grade !== null && grade >= 6 && grade <= 8) || /middle|6\s*[-–to]\s*8/i.test(lowerCls);
  const isBelow9 = (grade !== null && grade < 9) || isPrimary || isMiddle || /1\s*[-–to]\s*8|upto\s*8th|till\s*8th/i.test(lowerCls);
  const isBelow11 = (grade !== null && grade < 11) || isBelow9 || /9\s*[-–to]\s*10/i.test(lowerCls);

  // ── 1. Senior Sciences (Physics, Chemistry, Biology) ────────────────────────
  const isPhysics = subjects.some((s) => /physic/i.test(s));
  const isChemistry = subjects.some((s) => /chem/i.test(s));
  const isBiology = subjects.some((s) => /bio/i.test(s));
  const isSeniorScience = isPhysics || isChemistry || isBiology;

  if (isSeniorScience && isBelow9) {
    const sciName = isChemistry ? "Chemistry" : isBiology ? "Biology" : "Physics";
    const gradeLabel = grade ? `Class ${grade}` : "Classes 1–8";

    if (userType === "PARENT") {
      return {
        isValid: false,
        reason: `In school curricula, *${sciName}* is not a separate subject for ${gradeLabel} — Classes 1–8 cover *All Subjects* together. 📚\n\nWhich option would you like?`,
        suggestedReplies: [`${gradeLabel} All Subjects`, "Class 9-10 (Science)"],
      };
    }

    return {
      isValid: false,
      reason: `*${sciName}* starts from Class 11–12 (or as *Science* in Class 9–10). Classes 1–8 cover *All Subjects* only. 📚\n\nWhich classes do you want to save?`,
      suggestedReplies: [
        "Class 9-10 (Science)",
        `Class 11-12 (${sciName})`,
        `${gradeLabel} (All Subjects)`,
      ],
    };
  }

  // ── 2. Commerce & Accounts ──────────────────────────────────────────────────
  const isCommerce = subjects.some((s) => /account|business\s*studies|bst|commerce|cma|ca\s*foundation/i.test(s));
  if (isCommerce && isBelow11) {
    if (userType === "PARENT") {
      return {
        isValid: false,
        reason: `Accountancy and Business Studies start in Class 11–12 and College. Which class does your child need help with? 📚`,
        suggestedReplies: ["Class 11-12 Commerce", "B.Com / College", "Class 9-10 Maths & Science"],
      };
    }

    return {
      isValid: false,
      reason: `Accountancy and Commerce are taught from Class 11–12 and College level (not Classes 1–10). 📚\n\nWhich classes do you teach?`,
      suggestedReplies: ["Class 11-12", "B.Com / College", "Class 1-8 All Subjects"],
    };
  }

  // ── 3. Humanities Senior Electives ──────────────────────────────────────────
  const isHumanitiesSenior = subjects.some((s) => /political\s*science|pol\s*science|sociology|psychology|legal\s*studies/i.test(s));
  if (isHumanitiesSenior && isBelow11) {
    if (userType === "TUTOR") {
      return {
        isValid: true,
        switchedSubject: ["Social Science"],
      };
    }
    const subName = subjects.find((s) => /political|sociology|psychology|legal/i.test(s)) || "Humanities";
    return {
      isValid: false,
      reason: `${subName} is a Class 11–12 / College subject; Classes 9–10 cover *Social Science* and Classes 1–8 cover *All Subjects*. 📚\n\nWhich class is this for?`,
      suggestedReplies: ["Class 11-12", "Class 9-10 (Social Science)", "Class 6-8 All Subjects"],
    };
  }

  // ── 4. Foreign Languages ────────────────────────────────────────────────────
  const isForeignLang = subjects.some((s) => /french|german|spanish|japanese|russian|chinese|arabic/i.test(s));
  if (isForeignLang && isPrimary && (grade !== null && grade <= 4)) {
    return {
      isValid: false,
      reason: `Foreign languages usually start from Class 5–6 onwards (and Classes 1–8 cover *All Subjects*). Which classes do you teach? 🌍`,
      suggestedReplies: ["Class 6-8 All Subjects", "Class 9-10", "Class 11-12"],
    };
  }

  // ── 5. Sanskrit ─────────────────────────────────────────────────────────────
  const isSanskrit = subjects.some((s) => /sanskrit/i.test(s));
  if (isSanskrit && isPrimary && (grade !== null && grade <= 4)) {
    return {
      isValid: false,
      reason: `Sanskrit typically starts from Class 5–6 onwards (and Classes 1–8 cover *All Subjects*). Which classes do you teach? 📚`,
      suggestedReplies: ["Class 6-8", "Class 9-10", "Class 11-12"],
    };
  }

  // ── 6. "All Subjects" for Class 9-12 ────────────────────────────────────────
  const hasAllSubjects = subjects.some((s) => /all\s*subjects?|combo/i.test(s));
  const isSeniorSecondary = grade === 11 || grade === 12 || /11|12|senior/i.test(lowerCls);
  if (hasAllSubjects && !isBelow9) {
    const specificSubjects = subjects.filter((s) => !/all\s*subjects?|combo/i.test(s));
    if (specificSubjects.length > 0) {
      return {
        isValid: true,
        switchedSubject: specificSubjects,
      };
    }
    return {
      isValid: false,
      reason: isSeniorSecondary
        ? `Class 11–12 requires specific stream subjects rather than "All Subjects". Which subjects do you teach? 📚`
        : `For Class 9–10, please share specific school subjects (*Mathematics, Science, Social Science, English, Hindi, Computer Science*) — "All Subjects" is strictly for Classes 1–8. 📚`,
      suggestedReplies: isSeniorSecondary
        ? ["Physics, Chemistry, Maths", "Accountancy, Economics, BST", "Biology, Chemistry", "History, Pol Science"]
        : ["Mathematics, Science", "Social Science, English", "All Subjects (Class 1-8)"],
    };
  }

  return { isValid: true };
}
