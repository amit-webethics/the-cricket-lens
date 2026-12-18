import type {Legend} from './schema';

const bcci='https://www.bcci.tv/news/article/bcci-mourns-the-passing-away-of-salim-durani';
const archive='https://www.cricketarchive.com/Archive/Players/1/1121/1121.html';
const express='https://indianexpress.com/article/sports/cricket/there-cant-be-another-salim-durani-flamboyant-cricketer-movie-star-nice-guy-ultimate-entertainer-8533200/';
const scroll='https://scroll.in/field/1046680/scroll_in';
const courier='https://madrascourier.com/biography/salim-durani-the-moody-genius/';
export const salimDuraniDraft:Legend={
  name:'Salim Durani',title:'Salim Durani: The Cricketer Who Played for the Crowd',slug:'salim-durani',
  collection:'india',country:'India',era:'1950–1969',careerSpan:'1960–1973 (Tests)',role:'All-rounder',gender:'men',
  subtitle:'The joy of cricket, beyond the scorecard',status:'draft',featured:true,verified:false,cover:null,portrait:null,
  introduction:'Some players are remembered for the size of their records. Others are remembered for how it felt to watch them. Salim Durani belonged to the second group, yet his performances helped India achieve some of its earliest landmark Test victories. His story is one of imagination, daring and an unusually close relationship with the people in the stands.',
  blocks:[
    {type:'story',heading:'The beginnings of an extraordinary life',date:'1934–1959',layout:'right',images:[],body:[
      'Born in Kabul in December 1934, Durani grew into a cricketer whose career would span domestic grounds across India. As a left-handed batter and slow left-arm orthodox bowler, he offered two ways of changing a match. At a time when India’s international cricket was still developing its identity, that versatility mattered.',
      'His first-class career began in the 1950s. He represented Saurashtra, Gujarat and Rajasthan, building a body of work far larger than his eventual international record might suggest. By the time he entered the Test team, he had already been shaped by the demands of domestic cricket.'
    ],sourceUrl:archive},
    {type:'milestone',heading:'Taking the step to international cricket',date:'1960',layout:'full',images:[],body:['Durani began his Test career in the 1959–60 season. The young Indian side was looking for players capable of influencing a contest with either bat or ball. Durani brought an instinct for the unexpected as well as genuine all-round ability.'],sourceUrl:archive},
    {type:'moment',heading:'The series that made his bowling impossible to ignore',date:'1961–62',layout:'left',images:[],body:[
      'Against England at home, Durani demonstrated why it would be a mistake to remember him only as an attacking batter. His bowling helped India secure the series, including the decisive victories in Kolkata and Chennai. He was part of a generation that showed India could impose itself in Test cricket, not merely survive against established opponents.',
      'The lesson of that series was simple: the entertainer was also a match-winner. Durani could change the mood of a ground just as readily by dismantling a batting line-up as by attacking a bowler.'
    ],sourceUrl:courier},
    {type:'story',heading:'When the spectators became part of the spectacle',date:'',layout:'right',images:[],body:[
      'For supporters, Durani was associated above all with his willingness to attack. The accounts that survive from those years repeatedly recall crowds calling for a six and the batter responding with a lofted stroke. Such stories capture an atmosphere that a statistical table never can.',
      'There is a distinction between a player who scores runs quickly and a player who makes the public feel involved. Durani understood that cricket was a shared experience: the anticipation, the invitation from the crowd and the release of excitement when the ball cleared the boundary. That relationship is why his name still evokes affection.'
    ],sourceUrl:express},
    {type:'moment',heading:'Port of Spain: two wickets in a landmark victory',date:'1971',layout:'left',images:[],body:[
      'India travelled to the Caribbean in 1971 with an opportunity to rewrite its record there. In the Test at Port of Spain, Durani bowled an economical second-innings spell and dismissed two formidable opponents, Clive Lloyd and Garry Sobers. It was a pivotal contribution to India’s breakthrough Test victory in the West Indies.',
      'In a match also notable for Sunil Gavaskar’s first Test appearance, Durani’s intervention connects two chapters of Indian cricket history: the established all-rounder making an impact as a new generation arrived.'
    ],sourceUrl:bcci},
    {type:'story',heading:'A career that was bigger than 29 Tests',date:'1973–1978',layout:'full',images:[],body:[
      'His international appearances ended in 1973, but his first-class record tells an additional story of endurance: 170 matches, 8,545 runs and 484 wickets. Those figures illustrate a career contributed across multiple seasons and domestic teams, not simply a handful of celebrated Test performances.',
      'It is worth looking at the balance of those achievements. More than eight thousand first-class runs alongside nearly five hundred wickets is the work of someone who offered his teams many different ways to win.'
    ],sourceUrl:archive},
    {type:'milestone',heading:'Honouring a life in cricket',date:'2018',layout:'full',images:[],body:['When Afghanistan played its inaugural Test in India, Durani was invited by the BCCI to take part in the occasion. His connection to the country of his birth made that invitation especially fitting.'],sourceUrl:scroll},
    {type:'legacy',heading:'Why Salim Durani belongs among the gems',date:'',layout:'full',images:[],body:[
      'Durani died in April 2023. The tributes that followed acknowledged his skill with bat and ball, his part in famous Indian successes and the affection he inspired in spectators.',
      'There will always be room in cricket history for the highest averages, the largest totals and the longest lists of records. There should also be room for those who reminded crowds why they wanted to watch in the first place. Durani’s legacy belongs in both places.'
    ],sourceUrl:bcci}
  ],
  statistics:[
    {format:'Test',matches:29,runs:1202,highestScore:'104',battingAverage:25.04,centuries:1,fifties:7,wickets:75,bowlingAverage:35.42,bestBowling:'6/73',fiveWicketHauls:3,catches:14,sourceUrl:archive},
    {format:'First-class',matches:170,runs:8545,highestScore:'137*',battingAverage:33.37,centuries:14,fifties:45,wickets:484,bowlingAverage:26.09,bestBowling:'8/99',fiveWicketHauls:21,catches:143,sourceUrl:archive},
  ],
  achievements:[
    {title:'Arjuna Award',year:'1961',description:'Recognition for his contribution to Indian sport.',sourceUrl:archive},
    {title:'Historic victory in the Caribbean',year:'1971',description:'Dismissed Lloyd and Sobers in the second innings of India’s breakthrough victory in Port of Spain.',sourceUrl:bcci},
    {title:'C.K. Nayudu Lifetime Achievement Award',year:'2010',description:'Honoured for a lifetime of contribution to Indian cricket.',sourceUrl:archive},
  ],
  sources:[{label:'BCCI tribute',url:bcci},{label:'CricketArchive career figures',url:archive},{label:'Indian Express retrospective',url:express},{label:'Scroll tribute',url:scroll},{label:'Madras Courier retrospective',url:courier}],
  seoTitle:'Salim Durani: India’s People’s Cricketer | Cricket Legends',seoDescription:'Explore Salim Durani’s life, career, memorable moments, records and the legacy of a cricketer beloved by Indian fans.',
};
