import shapes from './house/items.json'

const base = import.meta.env.BASE_URL.replace(/\/?$/, '/')
export const img = (name: string) => `${base}img/${name}`
export const asset = (path: string) => `${base}${path}`

export const PHONE = '(847) 858-2381'
export const TEL = 'tel:+18478582381'
export const EMAIL = 'Service@EcoHVACPros.com'
export const MAPS = 'https://maps.app.goo.gl/ThzzXGSrNC8xoFw47'
// Pages the preview doesn't have yet open on EcoGreen's current site
export const LIVE = 'https://ecogreencomfort.com/'

export const menus = [
  {
    id: 'heating', label: 'Heating', ask: 'No heat now?',
    links: [
      { title: 'Furnace repair and service', text: 'No heat, odd noises, yearly tune-ups', pic: 'nav-furnace.svg' },
      { title: 'Furnace installation', text: 'High-efficiency replacements, done right', pic: 'nav-furnace.svg' },
      { title: 'Boilers, water and steam', text: 'Residential and commercial boilers', pic: 'nav-boiler.svg' },
      { title: 'Water heaters', text: 'Tank and tankless, repair and install', pic: 'nav-heater.svg' },
    ],
  },
  {
    id: 'cooling', label: 'Cooling', ask: 'No cooling now?',
    links: [
      { title: 'AC repair and service', text: 'Warm air, leaks, cleaning and tune-ups', pic: 'nav-ac.svg' },
      { title: 'AC installation', text: 'New central air, sized for your home', pic: 'nav-ac.svg' },
      { title: 'Ductless mini-splits', text: 'Comfort for rooms without ductwork', pic: 'nav-mini-split.svg' },
      { title: 'Rooftop units', text: 'Commercial RTU service and installs', pic: 'nav-rooftop.svg' },
    ],
  },
]

const more: [string, string][] = [
  ['Our work', '#work'], ['About', `${LIVE}#about`], ['Reviews', '#reviews'], ['Blog', `${LIVE}blog/`], ['Contact', '#estimate'],
]
export const navLinks = more

type Halo = [number, number, number, number]
const slanted = ([x, y, w, h]: Halo, pad: number) => {
  const k = Math.round(h * 0.15)
  return `M${x - pad} ${y - pad}H${x + w + pad + k}L${x + w + pad} ${y + h + pad}H${x - pad - k}Z`
}
// Warning signs are EcoGreen's own, from ecogreencomfort.com
// width of the slanted highlight on desktop, from the design; tablets use 14px less, phones 4px
const marks: Record<string, number> = { furnace: 136, boiler: 268, minisplit: 156, central: 168, ductwork: 268, heater: 196, thermostat: 174, rooftop: 188 }
const list: { id: keyof typeof shapes.halo; name: string; signs: string[]; book: string }[] = [
  { id: 'furnace', name: 'Furnace', book: 'Book a furnace repair', signs: ['No heat, or not enough heat', 'Cold air from the vents', 'Turning on and off every few minutes', 'Banging, squealing or a burning smell'] },
  { id: 'ductwork', name: 'Ductwork and vents', book: 'Book a visit', signs: ['Some rooms always too hot or too cold', 'Weak airflow from the vents', 'Dusty or noisy vents'] },
  { id: 'heater', name: 'Water heater', book: 'Book a water heater repair', signs: ['No hot water, or it runs out fast', 'Water pooling around the tank', 'Rusty water or popping noises'] },
  { id: 'boiler', name: 'Boiler and radiators', book: 'Book a boiler repair', signs: ['Cold radiators or one room that never heats', 'Banging, knocking or hissing pipes', 'Leaks, or pressure out of range'] },
  { id: 'thermostat', name: 'Thermostat', book: 'Book a visit', signs: ['Blank or unresponsive screen', 'Rooms never reach the setting', 'System won’t turn on or off'] },
  { id: 'minisplit', name: 'Mini-split', book: 'Book a mini-split repair', signs: ['Not cooling or not heating', 'Water dripping from the indoor unit', 'A musty smell when it runs'] },
  { id: 'central', name: 'Central AC', book: 'Book an AC repair', signs: ['Warm or weak air from the vents', 'Ice on the refrigerant lines', 'Unit hums but the fan won’t spin'] },
  { id: 'rooftop', name: 'Rooftop unit', book: 'Book a rooftop unit repair', signs: ['Spaces that won’t hold temperature', 'Water leaking through the ceiling', 'Rattling, or running nonstop'] },
]
export const items = list.map((i) => {
  const halo = shapes.halo[i.id] as Halo
  return { ...i, mark: marks[i.id], halo, outline: slanted(halo, 6), spot: slanted(halo, 8) }
})

export const helpOptions = ['No heat', 'No cooling', 'Furnace', 'Boiler and radiators', 'Water heater', 'AC', 'Mini-split', 'Rooftop unit', 'Thermostat', 'Something else']
export const estimateOptions = ['Furnace', 'Boiler', 'Water heater', 'Central AC', 'Ductless mini-split', 'Rooftop unit', 'Something else']

// five stars, 20.7 apart, in a 103.5 by 15 box
export const STARS = 'M8.90 0.00L10.69 5.43L16.41 5.46L11.80 8.84L13.54 14.29L8.90 10.95L4.26 14.29L6.00 8.84L1.39 5.46L7.11 5.43ZM29.60 0.00L31.39 5.43L37.11 5.46L32.50 8.84L34.24 14.29L29.60 10.95L24.96 14.29L26.70 8.84L22.09 5.46L27.81 5.43ZM50.30 0.00L52.09 5.43L57.81 5.46L53.20 8.84L54.94 14.29L50.30 10.95L45.66 14.29L47.40 8.84L42.79 5.46L48.51 5.43ZM71.00 0.00L72.79 5.43L78.51 5.46L73.90 8.84L75.64 14.29L71.00 10.95L66.36 14.29L68.10 8.84L63.49 5.46L69.21 5.43ZM91.70 0.00L93.49 5.43L99.21 5.46L94.60 8.84L96.34 14.29L91.70 10.95L87.06 14.29L88.80 8.84L84.19 5.46L89.91 5.43Z'
export const reviews = [
  { big: '$150', sub: 'instead of $7,800', quote: ['“They replaced my capacitor and the furnace was back up and running.', ' … Highly recommend them if you’re looking for honest guys who know their stuff!', '”'],
    name: 'Ibrahim I.', rest: ' had been quoted a new furnace by another company', shortRest: '', who: 'Ibrahim', pic: 'standin-1.webp', small: 'standin-1-wide.webp' },
  { big: '90 min', sub: 'from the call to the door', quote: ['“Danny was at our place within 90 minutes after calling, quickly figured out the problem, and got the heat back on.”', '', ''],
    name: 'Matt J.,', rest: ' furnace repair', shortRest: ' furnace repair', who: 'Matt', pic: 'standin-2.webp', small: '' },
  { big: '2+ years', sub: 'as a customer', quote: ['“They are quick to respond and are fair in their pricing.”', '', ''],
    name: 'Midtown Square Apartments', rest: '', shortRest: '', who: 'the customer', pic: 'standin-3.webp', small: '' },
]

// [desktop, tablet, phone, from, to, price]
export const prices: [string, string, string, number, number, string][] = [
  ['Service call and diagnostic visit', 'Service call and diagnostic visit', 'Service call and diagnostic', 90, 250, '$90 to $250'],
  ['Thermostat, capacitor, igniter or minor electrical', 'Thermostat, capacitor or igniter', 'Thermostat, capacitor, igniter', 150, 600, '$150 to $600'],
  ['Drain, pressure switch or sensor', 'Drain, pressure switch or sensor', 'Drain, pressure switch, sensor', 200, 750, '$200 to $750'],
  ['Blower motor, inducer motor or control board', 'Blower motor or control board', 'Blower motor, control board', 500, 1500, '$500 to $1,500+'],
  ['Refrigerant leak testing and repair', 'Refrigerant leak repair', 'Refrigerant leak', 400, 2000, '$400 to $2,000+'],
  ['Compressor, heat exchanger or major boiler', 'Compressor or heat exchanger', 'Compressor, heat exchanger', 1500, 4000, '$1,500 to $4,000+'],
]

// Answers are EcoGreen's own, from ecogreencomfort.com
export const faqs = [
  { id: 'heating', label: 'Heating', list: [
    { q: 'Do you offer emergency furnace repair?', a: 'Yes. We offer 24/7 emergency service to all of our customers, nights, weekends and holidays included.', desk: ' Call (847) 858-2381.' },
    { q: 'Why is my furnace blowing cold air?', a: 'Common causes are a clogged filter, a thermostat fan set to ON instead of AUTO, an ignition or flame sensor problem, or the furnace overheating and shutting its burners off. Check the filter and thermostat first; if that doesn’t fix it, call us.' },
    { q: 'How often should a furnace be serviced?', a: 'Once a year, ideally in the fall before the heating season starts. Regular service keeps it efficient and catches worn parts before they fail.' },
    { q: 'How long does a furnace last?', a: 'Many furnaces last around 15–20 years with regular maintenance. If yours is in that range and breaking down often, replacement may cost less over time.' },
    { q: 'Do you work on commercial heating systems?', a: 'Yes. We service residential and commercial heating, from a single home to a commercial building.', deskOnly: true },
  ] },
  { id: 'cooling', label: 'Cooling', list: [
    { q: 'Why is my AC blowing warm air?', a: 'Common causes include a dirty filter, a tripped breaker, a failed capacitor, a frozen coil or low refrigerant from a leak. Check the filter and thermostat first; if it still blows warm, call us.' },
    { q: 'Why is there ice on my AC lines?', a: 'Ice usually means poor airflow, often a dirty filter or coil, or low refrigerant. Turn the cooling off and let it thaw, then call us; running it frozen can damage the compressor.' },
    { q: 'How often should an AC be serviced?', a: 'Once a year, ideally in spring before the cooling season.' },
    { q: 'What is a ductless mini-split?', a: 'A mini-split has an outdoor unit connected to one or more indoor wall or ceiling units by a small refrigerant line. Each indoor unit controls its own room, without ductwork.' },
  ] },
  { id: 'commercial', label: 'Commercial', list: [
    { q: 'What kinds of buildings do you work on?', a: 'Commercial and residential buildings of all sizes: offices, stores, restaurants, apartment buildings and high-rises.' },
    { q: 'How often should a rooftop unit be serviced?', a: 'At least twice a year, before the cooling season and before the heating season. Busy commercial spaces may need more frequent filter changes.' },
    { q: 'Can you replace a rooftop unit with a crane?', a: 'Yes. We handle rooftop unit replacements, including jobs that need a crane to lift the new equipment into place.' },
    { q: 'Do you offer emergency service for businesses?', a: 'Yes. We offer 24/7 emergency service to all of our customers. Call (847) 858-2381.' },
  ] },
] as { id: string; label: string; list: { q: string; a: string; desk?: string; deskOnly?: boolean }[] }[]
