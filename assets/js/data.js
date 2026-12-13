/* Shared data for every page: photos and memory-lane stops.
   Edit place, date (YYYY-MM-DD), time and the postcard note for each photo in P.
   Stops in STOPS are listed oldest first; "where" is optional. */
window.AK = window.AK || {};
{
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fd=s=>{if(!s)return '';const [y,m,d]=s.split('-');return `${+d} ${MON[+m-1]} ${y}`;};
const days=(a,b)=>{const p=s=>{const [y,m,d]=s.split('-');return Date.UTC(+y,+m-1,+d);};return Math.round((p(b)-p(a))/864e5);};

const P={
 'omk-dam':{place:'Omkareshwar, Madhya Pradesh',pm:'OMKARESHWAR',date:'2025-12-17',time:'4:56 pm',w:4,h:3,alt:'The Narmada river below a dam, with rocky banks and boats',note:'The Narmada below the dam, shot through the bridge railing. That dark streak is the railing.'},
 'omk-ghats':{place:'Omkareshwar, Madhya Pradesh',pm:'OMKARESHWAR',date:'2025-12-17',time:'4:57 pm',w:4,h:3,alt:'The Narmada river between cliffs lined with temples and old buildings',note:'Facing downstream from the bridge: temples stacked on the cliffs and boats crossing the Narmada.'},
 'rain-ride':{place:'Mumbai',pm:'MUMBAI',date:'2026-07-03',time:'10:44 pm',w:3,h:4,alt:'Motorcycle handlebars and a glowing speedometer on a wet road at night',note:'Wet tarmac, red signals and the speedo glowing. Monsoon nights in the city.'},
 'md-waves':{place:'Marine Drive, Mumbai',pm:'MUMBAI',date:'2026-08-02',time:'3:18 am',w:4,h:3,alt:'Waves crashing over the sea wall at night',note:'High tide at 3 a.m. The spray was clearing the sea wall.'},
 'md-walk':{place:'Marine Drive, Mumbai',pm:'MUMBAI',date:'2026-08-02',time:'3:52 am',w:3,h:4,alt:'An empty seafront promenade under streetlights at night',note:'An empty promenade, waves on one side and streetlights on the other.'},
 'md-skyline':{place:'Marine Drive, Mumbai',pm:'MUMBAI',date:'2026-08-02',time:'3:53 am',w:4,h:3,alt:'Mumbai skyline lit up across the bay at night',note:'The Queen\'s Necklace curving away across the bay, still lit at 3:53 a.m.'},
 'me-bike':{place:'Western Ghats',pm:'WESTERN GHATS',date:'2026-08-08',time:'12:37 pm',w:3,h:4,alt:'Aditya standing next to his motorcycle at a misty viewpoint',note:'Stopped at a viewpoint in the middle of a monsoon cloud. Just me and the bike.'},
 'ghats-rail':{place:'Western Ghats',pm:'WESTERN GHATS',date:'2026-10-02',time:'4:28 pm',w:3,h:4,alt:'A railway bridge curving through a deep green valley',note:'A rail line threading through the valley. October, and the hills were still monsoon green.'},
 'himalaya':{place:'The Himalayas',pm:'HIMALAYAS',date:'2024-06-11',time:null,w:3,h:4,alt:'Sun resting on a mountain ridge above a valley town with green roofs',note:'The sun sitting right on the ridge, and green tin roofs in the valley below.'},
 'homestay':{place:'Hillside homestay',pm:'HIMALAYAS',date:'2024-06-11',time:null,w:3,h:4,alt:'A garden with roses and cottages below pine-covered slopes',note:'Roses on the terrace and pine slopes all around the homestay.'},
 'cliffs':{place:'Devkund Waterfall',pm:'DEVKUND',date:'2023-07-08',time:null,w:4,h:3,alt:'A huge rock face with waterfalls above a green forest at Devkund',note:'Waterfalls pouring off the rock after the rain, and the whole valley turned green.'},
 'sunset':{place:'Red sky',pm:'ON THE ROAD',date:'2023-12-22',time:null,w:4,h:3,alt:'A sky full of red and orange clouds over a dark treeline',note:'The whole sky turning red over the treeline.'},
 'wing':{place:'Night descent, Delhi',pm:'DELHI',date:'2024-06-11',time:null,w:3,h:4,alt:'An aircraft wing over Delhi lit up at night',note:'Window seat on the way down into Delhi, with the whole city lit up below.'},
 'towers':{place:'Hyderabad',pm:'HYDERABAD',date:'2024-09-29',time:null,w:4,h:3,alt:'Tall residential towers in Hyderabad under a sky full of clouds',note:'Clouds stacking up over the towers.'}
};

/* Memory lane stops, oldest first. where is optional. */
const STOPS=[
 {date:'2023-07-08',title:'Monsoon cliffs',where:'Devkund Waterfall, Maharashtra',about:'Rock walls streaming with waterfalls after the rain, and the whole valley gone green.',ids:['cliffs']},
 {date:'2023-12-22',title:'Red sky',about:'A whole sky turning red over the treeline, the kind of evening you stop for.',ids:['sunset']},
 {date:'2024-06-11',title:'Into the Himalayas',where:'The Himalayas and Delhi',about:'One day, three frames: the sun resting on the ridge above a valley of green roofs, roses at the homestay, and Delhi lit up below a window seat after dark.',ids:['himalaya','homestay','wing']},
 {date:'2024-09-29',title:'City skyline',where:'Hyderabad',about:'Late-September clouds piling up over the towers.',ids:['towers']},
 {date:'2025-12-17',title:'Two frames from the Narmada bridge',where:'Omkareshwar, Madhya Pradesh',about:'Taken a minute apart, at 4:56 and 4:57 p.m.: the dam upstream, then the temple ghats and ferry boats downstream.',ids:['omk-dam','omk-ghats']},
 {date:'2026-07-03',title:'Night ride in the rain',where:'Mumbai',about:'10:44 p.m. Wet roads, red signals smeared across the tarmac and the speedometer glowing.',ids:['rain-ride']},
 {date:'2026-08-02',title:'3 a.m. at the sea wall',where:'Marine Drive, Mumbai',about:'Between 3:18 and 3:53 a.m.: high tide breaking over the wall, an empty promenade, and the Queen\'s Necklace still lit across the bay.',ids:['md-waves','md-walk','md-skyline']},
 {date:'2026-08-08',title:'Inside a monsoon cloud',where:'Western Ghats',about:'Out of the city and up a ghat road. At the viewpoint the cloud was so thick the valley disappeared.',ids:['me-bike']},
 {date:'2026-10-02',title:'Still green in October',where:'Western Ghats',about:'A railway bridge curving through the valley, with the hills still holding on to their monsoon green.',ids:['ghats-rail']}
];

Object.assign(window.AK,{MON,esc,fd,days,P,STOPS,ORDER:STOPS.flatMap(s=>s.ids)});
}
