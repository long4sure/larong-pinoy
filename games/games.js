/* games/games.js - the launcher's list. Add one entry per game, newest first.
 * id = folder name inside /games. The card picture is drawn in covers.js. */
window.DA_GAMES = [
  {
    id: 'trompo',
    title: 'Trompo',
    blurb: 'Ikiran, ihagis, at banggain sila palabas ng bilog bago maubos ang ikot mo!',
    kontrol: 'Pindutin nang matagal at bitawan sa berde para ihagis; hilahin o WASD / arrows para umandar; tapik o Space para bumangga',
    colors: ['#e63946', '#ffd23f', '#2a7de0', '#b5764a', '#7dff8a'],
  },
  {
    id: 'piko',
    title: 'Piko',
    blurb: 'Ihagis ang pamato sa kahon, tapos lundagin hanggang langit. Wag tatapak sa linya!',
    kontrol: 'Pindutin nang matagal at bitawan para ihagis; pindutin pag nasa loob ng kahon ang paa para lumundag; kaliwa / kanan pag may pamato sa tabi',
    colors: ['#ffd23f', '#ff86bd', '#5cc8ff', '#8fe06a', '#e63946'],
  },
  {
    id: 'luksong-baka',
    title: 'Luksong Baka',
    blurb: 'Buwelo, talon, tulak sa likod ng baka! Tumataas siya nang tumataas hanggang tayo.',
    kontrol: 'Pindutin o Space pagdating sa guhit para tumalon, at pindutin ulit pagdapo ng kamay para tumulak',
    colors: ['#2a7de0', '#ffd23f', '#e63946', '#5fa38f', '#ff8c1a'],
  },
  {
    id: 'chinese-garter',
    title: 'Chinese Garter',
    blurb: 'Tuhod, hita, baywang... Sabay sa palakpak, lampasan ang garter hanggang taas-kamay!',
    kontrol: 'Pindutin o Space pag tumapat sa bilog; kaliwa / kanan sa may arrow; pindutin nang matagal sa kawit',
    colors: ['#ff3f8f', '#ffd23f', '#2a9df4', '#3aa655', '#e63946'],
  },
  {
    id: 'taguan',
    title: 'Taguan',
    blurb: 'Tagu-taguan, maliwanag ang buwan! Hanapin silang lahat bago sila makabalik sa base.',
    kontrol: 'Pindutin kung saan may gumagalaw para silipin; pindutin ang sarili para sumipol; o WASD at Space',
    colors: ['#2b2a78', '#fff3b8', '#ffd23f', '#e63946', '#3aa655'],
  },
  {
    id: 'holen',
    title: 'Holen',
    blurb: 'Asinta, pitik, klak! Palabasin sa bilog ang mga holen nila bago maubos ang sa iyo.',
    kontrol: 'Hilahin pabalik at bitawan para pumitik; o kaliwa / kanan, tapos Space nang matagal',
    colors: ['#2a7de0', '#ffd23f', '#e63946', '#2fa56a', '#8a4fd0'],
  },
  {
    id: 'sipa',
    title: 'Sipa',
    blurb: 'Isa, dalawa, tatlo... Ilan ang kaya mo bago bumagsak ang sipa?',
    kontrol: 'Kaliwa / kanan, mouse o daliri para tumapat; Space o pindot para sumipa',
    colors: ['#ffd23f', '#e63946', '#2a9df4', '#3aa655', '#ff86bd'],
  },
  {
    id: 'agawan-base',
    title: 'Agawan Base',
    blurb: 'Sugod sa base nila, agawin ang bandila, at umuwi bago ka mahuli!',
    kontrol: 'WASD, mouse o daliri para tumakbo; Space o dalawang mabilis na pindot para sa takbong mabilis',
    colors: ['#e63946', '#ffd23f', '#7dff8a', '#2a9df4', '#ff8c1a'],
  },
  {
    id: 'luksong-tinik',
    title: 'Luksong Tinik',
    blurb: 'Pataas nang pataas ang tinik. Lundagin mo, huwag kang sasabit!',
    kontrol: 'Pindutin nang matagal at bitawan para tumalon; pindutin ulit sa ere para tumiklop',
    colors: ['#ffd23f', '#e63946', '#2fa58a', '#2a9df4', '#ff86bd'],
  },
  {
    id: 'tumba-lata',
    title: 'Tumba Lata',
    blurb: 'Patumbahin ang lata, bawiin ang tsinelas, at huwag pahuli sa taya!',
    kontrol: 'Hilahin at bitawan para ihagis; WASD, mouse o daliri para tumakbo',
    colors: ['#e63946', '#ffd23f', '#2a9df4', '#3aa655', '#ff8c1a'],
  },
  {
    id: 'patintero',
    title: 'Patintero',
    blurb: 'Tawid sa bawat guhit, tapos balik. Lusot sa taya bago dumilim!',
    kontrol: 'Kaliwa / kanan para pumwesto, Space o pindot para tumakbo',
    colors: ['#ffd23f', '#e63946', '#2a9df4', '#3aa655', '#ff86bd'],
  },
  {
    id: 'sari-sari',
    title: 'Sari-sari Tindera',
    blurb: 'Tingi, sukli, at pila na walang katapusan. Pabili po!',
    kontrol: 'Pindutin ang paninda (o gamitin ang 1234 / QWER / ASDF)',
    colors: ['#e8413c', '#ffd23f', '#3aa655', '#ff86bd', '#2a9df4'],
  },
  {
    id: 'jeepney-rush',
    title: 'Jeepney Rush',
    blurb: 'Lusot sa lubak, baha at EDSA. Para po!',
    kontrol: 'Arrows o WASD, o mag-swipe: iwas, talon, preno',
    colors: ['#ffd23f', '#e63946', '#2a9df4', '#ff8c1a', '#3aa655'],
  },
  {
    id: 'neon-dash', // first called Neon Dash
    title: 'Harurot Habal',
    blurb: 'Habal-habal sa gabi: iwas, talon, yuko, at huwag bibitaw ang angkas!',
    kontrol: 'Arrows o WASD, o mag-swipe: iwas, talon, yuko',
    colors: ['#ff9d3d', '#ff3b2c', '#ffd400', '#3d8bff', '#3dff8a'],
  },
  {
    id: 'survivor-arena', // first called Survivor Arena
    title: 'Gabi ng Aswang',
    blurb: 'Asin, bawang at tapang: tumagal ng tatlong minuto sa gabi ng lagim.',
    kontrol: 'Arrows o WASD, o i-drag para gumalaw; kusang humahagis',
    colors: ['#ffc861', '#ff5468', '#b48cff', '#7fd45a', '#a8dcff'],
  },
];
