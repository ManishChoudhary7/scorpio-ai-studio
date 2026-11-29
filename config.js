// Public values only. The publishable key is safe in the browser (RLS protects data).
// NEVER put the secret / service_role key in this project.
export const CONFIG = {
  SUPABASE_URL: 'https://coxtxvhtuxxskufqzrqa.supabase.co',
  SUPABASE_KEY: 'sb_publishable_SZz9Eu3ZgWYnNNUTw-uCLg_B6bzKc5A',
  MAX_MB: 50, // Supabase free plan per-file limit
  PAGE_SIZE: 12,
};

// [slug, label, group]
export const TAX = {
  models: [['s11', 'Scorpio S11'], ['scorpio-n', 'Scorpio-N'], ['classic', 'Scorpio Classic']],
  colors: [['black', 'Black'], ['white', 'White'], ['red', 'Red']],
  angles: [
    ['front', 'Full front view', 'Exterior'], ['front-left', 'Front-left view', 'Exterior'],
    ['front-right', 'Front-right view', 'Exterior'], ['grille-closeup', 'Close-up front grille', 'Exterior'],
    ['headlight-closeup', 'Headlight close-up', 'Exterior'], ['side', 'Side profile', 'Exterior'],
    ['side-left-moving', 'Left-side moving shot', 'Exterior'], ['side-right-moving', 'Right-side moving shot', 'Exterior'],
    ['rear', 'Rear view', 'Exterior'], ['rear-left', 'Rear-left view', 'Exterior'], ['rear-right', 'Rear-right view', 'Exterior'],
    ['backlight-closeup', 'Backlight close-up', 'Exterior'], ['wheel-closeup', 'Wheel and tyre close-up', 'Exterior'],
    ['low-angle', 'Low-angle cinematic shot', 'Exterior'], ['ground-tracking', 'Ground-level tracking shot', 'Exterior'],
    ['drone', 'Drone view', 'Exterior'], ['top', 'Top view', 'Exterior'], ['rotating-360', '360-degree rotating shot', 'Exterior'],
    ['dashboard', 'Complete dashboard', 'Interior'], ['steering-wheel', 'Steering wheel', 'Interior'],
    ['driver-seat', 'Driver seat', 'Interior'], ['passenger-seat', 'Passenger seat', 'Interior'],
    ['rear-seats', 'Rear seats', 'Interior'], ['gear-shifter', 'Gear shifter', 'Interior'],
    ['instrument-cluster', 'Instrument cluster', 'Interior'], ['ambient-lighting', 'Interior ambient lighting', 'Interior'],
    ['dashboard-closeup', 'Dashboard close-up', 'Interior'], ['passenger-pov', 'Passenger POV', 'Interior'],
    ['driver-pov', 'Driver POV', 'Interior'], ['interior-night', 'Interior night view', 'Interior'],
    ['door-cabin', 'Door and cabin details', 'Interior'],
    ['slow-camera', 'Slow camera movement', 'Camera movement'], ['orbit', 'Camera orbit around vehicle', 'Camera movement'],
    ['tracking', 'Tracking shot', 'Camera movement'], ['side-follow', 'Side-follow shot', 'Camera movement'],
    ['front-follow', 'Front-follow shot', 'Camera movement'], ['rear-follow', 'Rear-follow shot', 'Camera movement'],
    ['drone-tracking', 'Smooth drone tracking', 'Camera movement'], ['slow-motion', 'Slow-motion cinematic shot', 'Camera movement'],
    ['fast-cuts', 'Fast cinematic cuts', 'Camera movement'], ['static-camera', 'Static camera, moving vehicle', 'Camera movement'],
    ['low-angle-approach', 'Low-angle approach shot', 'Camera movement'],
  ],
  locations: [
    ['green-fields', 'Green agricultural fields', 'Natural'], ['khet', 'Khet / rural farmland', 'Natural'],
    ['grass', 'Green grass landscape', 'Natural'], ['open-land', 'Open land', 'Natural'], ['desert', 'Desert', 'Natural'],
    ['sand-dunes', 'Sand dunes', 'Natural'], ['rocky-terrain', 'Rocky terrain', 'Natural'], ['mountains', 'Mountains', 'Natural'],
    ['forest-road', 'Forest road', 'Natural'], ['riverside-road', 'River-side road', 'Natural'], ['countryside', 'Countryside', 'Natural'],
    ['national-highway', 'National highway', 'Roads & urban'], ['empty-highway', 'Empty highway', 'Roads & urban'],
    ['highway-sunset', 'Highway at sunset', 'Roads & urban'], ['highway-night', 'Highway at night', 'Roads & urban'],
    ['highway-day', 'Highway in daytime', 'Roads & urban'], ['wet-highway', 'Wet highway', 'Roads & urban'],
    ['village-road', 'Village road', 'Roads & urban'], ['village-street', 'Village street', 'Roads & urban'],
    ['city-road', 'City road', 'Roads & urban'], ['city-night', 'City night road', 'Roads & urban'],
    ['modern-city', 'Modern city street', 'Roads & urban'], ['expressway', 'Expressway', 'Roads & urban'],
    ['mountain-road', 'Mountain road', 'Roads & urban'], ['tunnel-road', 'Tunnel road', 'Roads & urban'],
    ['rural-road', 'Rural connecting road', 'Roads & urban'],
    ['desert-drift-area', 'Desert drifting area', 'Special'], ['offroad-track', 'Off-road track', 'Special'],
    ['mud-road', 'Mud road', 'Special'], ['rocky-offroad', 'Rocky off-road track', 'Special'],
    ['dusty-landscape', 'Dusty landscape', 'Special'], ['rainy-road', 'Rainy road', 'Special'],
    ['foggy-mountain', 'Foggy mountain road', 'Special'], ['sunrise-location', 'Sunrise location', 'Special'],
    ['sunset-location', 'Sunset location', 'Special'], ['cinematic-night', 'Cinematic night environment', 'Special'],
  ],
  actions: [
    ['normal-highway', 'Normal highway driving'], ['fast-cinematic-highway', 'High-speed cinematic highway driving'],
    ['highway-presence', 'Highway presence shot'], ['desert-drifting', 'Desert drifting'],
    ['closed-course-drift', 'Controlled closed-course drifting'], ['off-roading', 'Off-roading'], ['mud-driving', 'Mud driving'],
    ['rocky-driving', 'Rocky-terrain driving'], ['village-driving', 'Village road driving'],
    ['farm-driving', 'Farm / agricultural field driving'], ['grass-driving', 'Green grass landscape driving'],
    ['slow-approach', 'Slow-motion vehicle approach'], ['black-attitude', 'Black Scorpio attitude shot'],
    ['front-aggressive', 'Front-facing aggressive shot'], ['headlight-on', 'Headlight-on cinematic shot'],
    ['stationary-attitude', 'Stationary attitude shot'], ['rolling-to-camera', 'Rolling towards the camera'],
    ['passing-camera', 'Vehicle passing camera'], ['disappearing', 'Disappearing into the distance'],
    ['wheel-closeups', 'Cinematic wheel close-ups'], ['interior-driving', 'Interior driving shot'],
    ['royal-premium', 'Royal and premium SUV presentation'], ['delivery-day', 'Delivery-day cinematic shot'],
    ['night-highway-presence', 'Night highway presence'], ['dust-trail', 'Dust trail cinematic sequence'],
  ],
};

const slugs = (group, field) => TAX[field].filter(x => x[2] === group).map(x => x[0]);
// Collection pages: each filters one column by a list of values.
export const COLLECTIONS = {
  front: { title: 'Front View Collection', field: 'angle', values: ['front', 'front-left', 'front-right', 'grille-closeup', 'headlight-closeup'] },
  side: { title: 'Side View Collection', field: 'angle', values: ['side', 'side-left-moving', 'side-right-moving'] },
  rear: { title: 'Rear View Collection', field: 'angle', values: ['rear', 'rear-left', 'rear-right', 'backlight-closeup'] },
  interior: { title: 'Interior Collection', field: 'angle', values: slugs('Interior', 'angles') },
  highway: { title: 'Highway Collection', field: 'location', values: ['national-highway', 'empty-highway', 'highway-sunset', 'highway-night', 'highway-day', 'wet-highway', 'expressway', 'tunnel-road'] },
  desert: { title: 'Desert Collection', field: 'location', values: ['desert', 'sand-dunes', 'desert-drift-area', 'dusty-landscape'] },
  offroad: { title: 'Off-Road Collection', field: 'location', values: ['offroad-track', 'mud-road', 'rocky-offroad', 'rocky-terrain'] },
  village: { title: 'Village Collection', field: 'location', values: ['village-road', 'village-street', 'rural-road'] },
  fields: { title: 'Fields & Green Grass Collection', field: 'location', values: ['green-fields', 'khet', 'grass', 'open-land', 'countryside'] },
  city: { title: 'City Collection', field: 'location', values: ['city-road', 'city-night', 'modern-city'] },
  attitude: { title: 'Cinematic Attitude Collection', field: 'action', values: ['black-attitude', 'front-aggressive', 'headlight-on', 'stationary-attitude', 'slow-approach', 'royal-premium'] },
};

export const lab = (kind, slug) => (TAX[kind].find(x => x[0] === slug) || [slug, slug || '-'])[1];
