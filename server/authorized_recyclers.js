import { SPCB_RAW_ENTRIES } from './spcb_raw_data.js';

// State-scoped specific-to-general city/district lookup: [state, patterns, city, defaultPincode, lat, lng]
const CITY_HUBS = [
  // Andhra Pradesh
  ['Andhra Pradesh', ['visakhapatnam', 'gajuwaka', 'autonagar', 'parawada', 'mindi'], 'Visakhapatnam', '530012', 17.6868, 83.2185],
  ['Andhra Pradesh', ['srikakulam', 'etcherla'], 'Srikakulam', '532005', 18.2949, 83.8938],
  ['Andhra Pradesh', ['hindupur', 'hindupuram'], 'Hindupur', '515211', 13.8281, 77.4914],
  ['Andhra Pradesh', ['anantapur', 'ananthapuramu'], 'Anantapur', '515001', 14.6819, 77.6006],
  ['Andhra Pradesh', ['krishna', 'vijayawada'], 'Vijayawada', '520001', 16.5062, 80.6480],
  ['Andhra Pradesh', ['chittoor', 'chittor'], 'Chittoor', '517001', 13.2172, 79.1003],

  // Assam
  ['Assam', ['guwahati', 'kamrup'], 'Guwahati', '781024', 26.1745, 91.7780],

  // Chhattisgarh
  ['Chhattisgarh', ['durg', 'rasmada', 'borai', 'bhilai'], 'Durg', '491001', 21.1904, 81.2849],
  ['Chhattisgarh', ['raipur', 'arang', 'arung'], 'Raipur', '493441', 21.2514, 81.6296],

  // Delhi
  ['Delhi', ['okhla', 'peeragarhi', 'safdarjung'], 'New Delhi', '110020', 28.5355, 77.2732],
  ['Delhi', ['mandoli', 'patparganj', 'delhi'], 'New Delhi', '110092', 28.6365, 77.3118],

  // Gujarat
  ['Gujarat', ['sabarkantha', 'bhiloda'], 'Sabarkantha', '383245', 23.7604, 73.2415],
  ['Gujarat', ['ahmedabad', 'sanand', 'daskroi', 'danilimda', 'piplaj', 'rakhiyal', 'sarkhej', 'bodakdev'], 'Ahmedabad', '380054', 23.0225, 72.5714],
  ['Gujarat', ['gondal', 'rajkot', 'lodhika', 'kothariya'], 'Rajkot', '360002', 22.3039, 70.8022],
  ['Gujarat', ['vapi'], 'Vapi', '396195', 20.3718, 72.9056],
  ['Gujarat', ['valsad', 'pardi'], 'Valsad', '396191', 20.5992, 72.9342],
  ['Gujarat', ['bardoli'], 'Bardoli', '394601', 21.1246, 73.1120],
  ['Gujarat', ['surat', 'olpad', 'sachin', 'mangrol'], 'Surat', '394130', 21.1702, 72.8311],
  ['Gujarat', ['ankleshwar', 'panoli'], 'Ankleshwar', '393002', 21.6264, 73.0152],
  ['Gujarat', ['bharuch', 'palej'], 'Bharuch', '392220', 21.7051, 72.9959],
  ['Gujarat', ['kadi'], 'Kadi', '382715', 23.2991, 72.3302],
  ['Gujarat', ['mehsana', 'gozariya'], 'Mehsana', '382825', 23.5880, 72.3693],
  ['Gujarat', ['vadodara', 'savli'], 'Vadodara', '391520', 22.3072, 73.1812],
  ['Gujarat', ['jamnagar', 'dared'], 'Jamnagar', '361004', 22.4707, 70.0577],
  ['Gujarat', ['halol', 'panchmahal'], 'Halol', '389350', 22.5020, 73.4712],
  ['Gujarat', ['navsari', 'jalalpor'], 'Navsari', '396436', 20.9467, 72.9520],
  ['Gujarat', ['dahegam', 'mansa', 'gandhinagar'], 'Gandhinagar', '382330', 23.2156, 72.6369],

  // Goa
  ['Goa', ['salcete', 'nessai', 'margao'], 'Margao', '403707', 15.2736, 73.9581],
  ['Goa', ['bardez', 'saligao'], 'Bardez', '403511', 15.5495, 73.7905],

  // Haryana
  ['Haryana', ['ambala'], 'Ambala', '134003', 30.3782, 76.7767],
  ['Haryana', ['panchkula'], 'Panchkula', '134109', 30.6942, 76.8606],
  ['Haryana', ['panipat', 'samalkha'], 'Panipat', '132101', 29.3909, 76.9635],
  ['Haryana', ['bahadurgarh'], 'Bahadurgarh', '124507', 28.6929, 76.9355],
  ['Haryana', ['rohtak', 'sampla', 'ismaila', 'kutana'], 'Rohtak', '124001', 28.8955, 76.6066],
  ['Haryana', ['ballabgarh', 'faridabad'], 'Faridabad', '121003', 28.4089, 77.3178],
  ['Haryana', ['sonipat', 'sonepat', 'ganaur', 'rai'], 'Sonipat', '131029', 28.9931, 77.0151],
  ['Haryana', ['manesar', 'gurugram', 'gurgaon'], 'Gurugram', '122051', 28.4595, 77.0266],
  ['Haryana', ['nuh', 'roz ka meo'], 'Nuh', '122103', 28.1046, 77.0019],
  ['Haryana', ['shahabad', 'kurukshetra'], 'Kurukshetra', '136135', 30.1667, 76.8667],

  // Himachal Pradesh
  ['Himachal Pradesh', ['baddi'], 'Baddi', '173205', 30.9578, 76.7914],
  ['Himachal Pradesh', ['solan', 'nalagarh'], 'Solan', '174101', 30.9045, 77.0967],

  // Jammu & Kashmir
  ['Jammu & Kashmir', ['jammu', 'gangyal'], 'Jammu', '180010', 32.7266, 74.8570],
  ['Jammu & Kashmir', ['srinagar', 'noorbagh', 'babdemb'], 'Srinagar', '190001', 34.0837, 74.7973],

  // Jharkhand
  ['Jharkhand', ['ranchi'], 'Ranchi', '834005', 23.3441, 85.3096],
  ['Jharkhand', ['bokaro', 'kokaro', 'chandan kiari'], 'Bokaro', '828134', 23.6693, 86.1511],

  // Karnataka
  ['Karnataka', ['peenya', 'bommasandra', 'nayandahalli', 'bidadi', 'hoskote', 'kumbalgodu', 'dabaspet', 'rajajinagar', 'electronic city', 'doddaballapura', 'doddballapura', 'doddabalapura', 'nelamangala', 'jigani', 'attibele', 'yeshwanthpur', 'banashankari', 'bengaluru', 'bangalore'], 'Bengaluru', '560058', 12.9716, 77.5946],
  ['Karnataka', ['mysore', 'mysuru', 'koorgalli'], 'Mysuru', '570015', 12.2958, 76.6394],
  ['Karnataka', ['mandya', 'malavalli'], 'Mandya', '571430', 12.5218, 76.8951],
  ['Karnataka', ['tumkur', 'tumakuru'], 'Tumakuru', '572128', 13.3379, 77.1173],
  ['Karnataka', ['mangalore', 'baikampady', 'mangaluru'], 'Mangaluru', '575011', 12.9141, 74.8560],
  ['Karnataka', ['dharwad', 'belur'], 'Dharwad', '580011', 15.4589, 75.0078],
  ['Karnataka', ['ramanagara', 'ramanagaram', 'harohalli'], 'Ramanagara', '562112', 12.7150, 77.2814],
  ['Karnataka', ['kolar', 'narasapura', 'malur'], 'Kolar', '563133', 13.1362, 78.1292],
  ['Karnataka', ['gauribidnur'], 'Gauribidanur', '561208', 13.6112, 77.5170],

  // Kerala
  ['Kerala', ['kochi', 'ambalamedu'], 'Kochi', '682303', 9.9765, 76.3821],

  // Maharashtra
  ['Maharashtra', ['dhule', 'dondaicha'], 'Dhule', '425408', 21.3267, 74.5680],
  ['Maharashtra', ['vasai', 'nalasopara', 'boisar', 'palghar', 'wada', 'tarapur'], 'Palghar', '401208', 19.6967, 72.7699],
  ['Maharashtra', ['navi mumbai', 'mahape', 'pawane', 'shirawane', 'nerul', 'taloja'], 'Navi Mumbai', '400705', 19.0330, 73.0297],
  ['Maharashtra', ['mumbai', 'chembur', 'sakinaka', 'andheri', 'kurla', 'bandra', 'jogeshwari', 'chandivali'], 'Mumbai', '400072', 19.0760, 72.8777],
  ['Maharashtra', ['pune', 'hadapsar', 'chakan', 'bhosari', 'khed', 'ranjangaon', 'bhor', 'wagholi', 'lonikand', 'uruli', 'uril', 'katraj', 'maval', 'shirur', 'theur'], 'Pune', '411028', 18.5204, 73.8567],
  ['Maharashtra', ['nashik', 'dindori', 'sinnar', 'ambad', 'vilholi'], 'Nashik', '422010', 19.9975, 73.7898],
  ['Maharashtra', ['nagpur', 'kamptee', 'butibori'], 'Nagpur', '441001', 21.1458, 79.0882],
  ['Maharashtra', ['bhiwandi', 'mumbra', 'dahisar', 'pimpri', 'thane'], 'Thane', '400612', 19.2183, 72.9781],
  ['Maharashtra', ['panvel', 'khopoli', 'khalapur', 'raigad'], 'Raigad', '410206', 18.9894, 73.1175],
  ['Maharashtra', ['aurangabad', 'waluj', 'chikhalthana', 'paithan'], 'Aurangabad', '431136', 19.8762, 75.3433],
  ['Maharashtra', ['ahmednagar', 'sangamner', 'akole', 'parner'], 'Ahmednagar', '414005', 19.0948, 74.7480],
  ['Maharashtra', ['solapur', 'pandharpur', 'mohol'], 'Solapur', '413255', 17.6599, 75.9064],
  ['Maharashtra', ['kolhapur', 'kagal', 'karveer'], 'Kolhapur', '416216', 16.7050, 74.2433],
  ['Maharashtra', ['osmanabad'], 'Osmanabad', '413501', 18.1861, 76.0419],
  ['Maharashtra', ['satara'], 'Satara', '415004', 17.6805, 74.0183],
  ['Maharashtra', ['buldhana', 'khamgaon'], 'Buldhana', '444303', 20.7100, 76.5667],
  ['Maharashtra', ['parbhani', 'purna'], 'Parbhani', '431511', 19.1778, 77.0332],

  // Madhya Pradesh
  ['Madhya Pradesh', ['indore'], 'Indore', '452020', 22.7196, 75.8577],
  ['Madhya Pradesh', ['gwalior'], 'Gwalior', '474005', 26.2183, 78.1828],

  // Orissa
  ['Orissa', ['bhubaneswar', 'khordha', 'khurda'], 'Bhubaneswar', '751007', 20.2961, 85.8245],
  ['Orissa', ['rourkela', 'sundargarh', 'kalunga'], 'Rourkela', '769004', 22.2604, 84.8536],
  ['Orissa', ['ganjam'], 'Berhampur', '761001', 19.3150, 84.7941],

  // Punjab
  ['Punjab', ['dera bassi', 'sas nagar', 'mohali'], 'Mohali', '140507', 30.5872, 76.8421],
  ['Punjab', ['jalandhar'], 'Jalandhar', '144004', 31.3260, 75.5762],
  ['Punjab', ['ludhiana', 'raikot', 'jagraon'], 'Ludhiana', '141008', 30.9010, 75.8573],
  ['Punjab', ['patiala', 'nabha'], 'Patiala', '147201', 30.3782, 76.1480],

  // Rajasthan
  ['Rajasthan', ['bhiwadi', 'chopanki', 'tapukara', 'tapukaa', 'behror', 'tijara', 'alwar'], 'Alwar', '301019', 28.2085, 76.8351],
  ['Rajasthan', ['jaipur', 'bagru', 'chomu', 'sitapura'], 'Jaipur', '302013', 26.9124, 75.7873],
  ['Rajasthan', ['ringus', 'sikar', 'srimadhopur'], 'Sikar', '332404', 27.3654, 75.5567],
  ['Rajasthan', ['balotra', 'barmer'], 'Barmer', '344022', 25.8333, 72.2333],
  ['Rajasthan', ['ajmer'], 'Ajmer', '305025', 26.4499, 74.6399],
  ['Rajasthan', ['dholpur'], 'Dholpur', '328001', 26.7025, 77.8934],

  // Tamil Nadu
  ['Tamil Nadu', ['coimbatore', 'annur', 'soolakal'], 'Coimbatore', '641025', 11.0168, 76.9558],
  ['Tamil Nadu', ['gummidipoondi', 'tiruvallur', 'thiruvallur', 'ponneri'], 'Tiruvallur', '601201', 13.4062, 80.1125],
  ['Tamil Nadu', ['sriperumbudur', 'oragadam', 'chengalpattu', 'maraimalai nagar', 'kanchipuram', 'kancheepuram', 'kundrathur'], 'Kanchipuram', '603204', 12.8342, 79.7036],
  ['Tamil Nadu', ['trichy'], 'Tiruchirappalli', '620008', 10.7905, 78.7047],
  ['Tamil Nadu', ['dharmapuri'], 'Dharmapuri', '636701', 12.1211, 78.1582],
  ['Tamil Nadu', ['kumarapalayam'], 'Namakkal', '638183', 11.4480, 77.7070],
  ['Tamil Nadu', ['chennai', 'ambattur', 'porur', 'tambaram', 'sholinganallur', 'velacherry', 'alandur'], 'Chennai', '600098', 13.0827, 80.2707],

  // Telangana
  ['Telangana', ['patancheruvu', 'patancheru', 'sangareddy', 'sadasivpet'], 'Sangareddy', '502329', 17.5582, 78.1652],
  ['Telangana', ['pochampally', 'yadadri'], 'Yadadri', '508284', 17.3452, 78.8215],
  ['Telangana', ['vikarabad'], 'Vikarabad', '501101', 17.3364, 77.9048],
  ['Telangana', ['rangareddy', 'maheswaram', 'maheshwaram', 'medchal', 'cherlapally', 'jeedimetla', 'shamirpet', 'ibrahimpatnam', 'kothur', 'keesara', 'hyderabad'], 'Hyderabad', '501359', 17.3850, 78.4867],

  // Uttar Pradesh
  ['Uttar Pradesh', ['modinagar', 'sahibabad', 'loni', 'ghaziabad'], 'Ghaziabad', '201010', 28.6692, 77.4538],
  ['Uttar Pradesh', ['hapur', 'dasna', 'dhaulana'], 'Hapur', '245101', 28.7306, 77.7759],
  ['Uttar Pradesh', ['greater noida', 'surajpur', 'ecotech'], 'Greater Noida', '201306', 28.4744, 77.5040],
  ['Uttar Pradesh', ['noida'], 'Noida', '201301', 28.5355, 77.3910],
  ['Uttar Pradesh', ['meerut', 'partapur', 'mawana', 'phaphunda', 'peeplikhera'], 'Meerut', '250103', 28.9845, 77.7064],
  ['Uttar Pradesh', ['sikandrabad', 'narora', 'bulandshahar', 'bulandshahr'], 'Bulandshahr', '203202', 28.4070, 77.8498],
  ['Uttar Pradesh', ['kanpur'], 'Kanpur', '208020', 26.4499, 80.3319],
  ['Uttar Pradesh', ['varanasi', 'ramnagar'], 'Varanasi', '221008', 25.3176, 82.9739],
  ['Uttar Pradesh', ['allahabad', 'naini'], 'Prayagraj', '211008', 25.4358, 81.8463],
  ['Uttar Pradesh', ['khalilabad', 'sant kabir'], 'Sant Kabir Nagar', '272175', 26.7745, 83.0715],
  ['Uttar Pradesh', ['moradabad'], 'Moradabad', '244001', 28.8386, 78.7733],
  ['Uttar Pradesh', ['sambhal', 'chandausi'], 'Sambhal', '244412', 28.4525, 78.7825],
  ['Uttar Pradesh', ['agra'], 'Agra', '282001', 27.1767, 78.0081],
  ['Uttar Pradesh', ['kosi', 'mathura'], 'Mathura', '281403', 27.7985, 77.4415],
  ['Uttar Pradesh', ['lucknow'], 'Lucknow', '226016', 26.8467, 80.9462],
  ['Uttar Pradesh', ['muzaffarnagar', 'khatauli', 'morna'], 'Muzaffarnagar', '251316', 29.4727, 77.7085],
  ['Uttar Pradesh', ['saharanpur'], 'Saharanpur', '247001', 29.9680, 77.5552],
  ['Uttar Pradesh', ['raebareli'], 'Raebareli', '229127', 26.2309, 81.2409],
  ['Uttar Pradesh', ['chandauli'], 'Chandauli', '232104', 25.2588, 83.2683],
  ['Uttar Pradesh', ['sitapur'], 'Sitapur', '261203', 27.2797, 81.1190],
  ['Uttar Pradesh', ['badaun'], 'Badaun', '243638', 28.0337, 79.1277],

  // Uttarakhand
  ['Uttarakhand', ['roorkee'], 'Roorkee', '247667', 29.8543, 77.8880],
  ['Uttarakhand', ['kashipur', 'udham singh nagar'], 'Kashipur', '244713', 29.2104, 78.9619],
  ['Uttarakhand', ['haridwar', 'bhagwanpur', 'laksar', 'bhadrabad'], 'Haridwar', '249402', 29.9457, 78.1642],

  // West Bengal
  ['West Bengal', ['hooghly', 'polba'], 'Hooghly', '712138', 22.9012, 88.2851],
  ['West Bengal', ['kolkata', 'rajarhat', 'budge budge', 'bakrahat', 'pgs'], 'Kolkata', '700135', 22.5726, 88.3639],
];

const STATE_FALLBACK = {
  'Andhra Pradesh': ['Visakhapatnam', '530012', 17.6868, 83.2185],
  Assam: ['Guwahati', '781024', 26.1445, 91.7362],
  Chhattisgarh: ['Raipur', '492001', 21.2514, 81.6296],
  Delhi: ['New Delhi', '110020', 28.6139, 77.2090],
  Gujarat: ['Ahmedabad', '380054', 23.0225, 72.5714],
  Goa: ['Margao', '403707', 15.2736, 73.9581],
  Haryana: ['Gurugram', '122051', 28.4595, 77.0266],
  'Himachal Pradesh': ['Solan', '174101', 30.9045, 77.0967],
  'Jammu & Kashmir': ['Srinagar', '190001', 34.0837, 74.7973],
  Jharkhand: ['Ranchi', '834005', 23.3441, 85.3096],
  Karnataka: ['Bengaluru', '560058', 12.9716, 77.5946],
  Kerala: ['Kochi', '682303', 9.9312, 76.2673],
  Maharashtra: ['Mumbai', '400072', 19.0760, 72.8777],
  'Madhya Pradesh': ['Indore', '452020', 22.7196, 75.8577],
  Orissa: ['Bhubaneswar', '751007', 20.2961, 85.8245],
  Punjab: ['Ludhiana', '141008', 30.9010, 75.8573],
  Rajasthan: ['Jaipur', '302013', 26.9124, 75.7873],
  'Tamil Nadu': ['Chennai', '600098', 13.0827, 80.2707],
  Telangana: ['Hyderabad', '501359', 17.3850, 78.4867],
  'Uttar Pradesh': ['Ghaziabad', '201010', 28.6692, 77.4538],
  Uttarakhand: ['Haridwar', '249402', 29.9457, 78.1642],
  'West Bengal': ['Kolkata', '700135', 22.5726, 88.3639],
};

function matchesWordOrPhrase(haystack, pattern) {
  const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z])${escaped}([^a-z]|$)`, 'i').test(haystack) || (pattern.length >= 5 && haystack.includes(pattern));
}

function buildRecyclerTuple([state, businessName, address, capacityMta], index) {
  const addrLower = address.toLowerCase();
  let city = null;
  let defaultPin = '';
  let baseLat = 20.5937;
  let baseLng = 78.9629;

  for (const [hubState, patterns, hubCity, hubPin, hubLat, hubLng] of CITY_HUBS) {
    if (hubState !== state) continue;
    if (patterns.some((p) => matchesWordOrPhrase(addrLower, p))) {
      city = hubCity;
      defaultPin = hubPin;
      baseLat = hubLat;
      baseLng = hubLng;
      break;
    }
  }

  if (!city) {
    const fb = STATE_FALLBACK[state] || [state, '110001', 20.5937, 78.9629];
    [city, defaultPin, baseLat, baseLng] = fb;
  }

  const pinMatch = address.match(/\b([1-8]\d{2})\s?(\d{3})\b/);
  const pincode = pinMatch ? `${pinMatch[1]}${pinMatch[2]}` : defaultPin;

  // Deterministic slight offset so co-located industrial park units remain individually selectable
  const latOffset = ((index % 7) - 3) * 0.004;
  const lngOffset = ((Math.floor(index / 7) % 7) - 3) * 0.004;
  const lat = Number((baseLat + latOffset).toFixed(4));
  const lng = Number((baseLng + lngOffset).toFixed(4));

  return [businessName, address, city, state, pincode, capacityMta, lat, lng];
}

// Format expected by server/db.js: [business_name, address, city, state, pincode, capacity_mta, lat, lng]
export const AUTHORIZED_RECYCLERS = SPCB_RAW_ENTRIES.map(buildRecyclerTuple);

export const SPCB_DIRECTORY_RECYCLERS = AUTHORIZED_RECYCLERS.map((entry, idx) => {
  const [businessName, address, city, state, pincode, capacityMta, lat, lng] = entry;
  return {
    id: 10001 + idx,
    name: businessName,
    business_name: businessName,
    email: `spcb-dir-${idx + 1}@kabadiwalaconnect.in`,
    phone: '+91 1800 120 4040',
    role: 'recycler',
    city,
    state,
    pincode,
    address,
    capacity_mta: capacityMta,
    lat,
    lng,
    materials_accepted: 'Circuit Boards, Copper Wire, Aluminium, Appliances & Glass, Batteries',
    auth_license: 'SPCB/PCC E-Waste Authorised (As on 08-06-2023)',
    verified_status: 'verified',
    is_active: 1,
    is_authorized_directory: true,
  };
});
