import type {Collection} from './schema';

export type DirectoryPhoto={url:string;source:string;credit:string;license:'Permission confirmed by site owner'|'CC0 1.0'|'CC BY 2.0'|'CC BY 3.0'|'CC BY-SA 2.0'|'CC BY-SA 2.5'|'CC BY-SA 3.0'|'CC BY-SA 4.0'};
export type DirectoryPlayer={name:string;slug:string;collection:Collection;group:string;subtitle?:string;photo?:DirectoryPhoto};
export type DirectoryGroup={name:string;slug:string;players:DirectoryPlayer[]};
const photo=(url:string,file:string,credit:string,license:DirectoryPhoto['license']):DirectoryPhoto=>({url,source:'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file.replace(/ /g,'_')),credit,license});
const featuredPhotos:Record<string,DirectoryPhoto>={
  // Publication permission confirmed by the site owner; no Creative Commons licence is asserted.
  'kapil-dev':{url:'https://images.ctfassets.net/5sz4rsjuw8ny/5lafV5yKvBR2P1C5iWBUNr/b3975223016c06ac1dd4e38fbe1e5ef7/kapildev.jpeg',source:'https://www.kapil.dev/',credit:'Photo source: kapil.dev',license:'Permission confirmed by site owner'},
  'sunil-gavaskar':photo('https://upload.wikimedia.org/wikipedia/commons/f/fb/Sunil-Gavaskar.jpg','Sunil-Gavaskar.jpg','Bollywood Hungama','CC BY 3.0'),
  'sachin-tendulkar':photo('https://upload.wikimedia.org/wikipedia/commons/d/d7/Tendulkar_batting_against_Australia%2C_October_2010_%281%29%2C_cropped.jpg','Tendulkar batting against Australia, October 2010 (1), cropped.jpg','Pulkit Sinha; crop by Nev1','CC BY-SA 2.0'),
  'rahul-dravid':photo('https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a0/Dravid_cropped.jpg/960px-Dravid_cropped.jpg','Dravid cropped.jpg','Vikas','CC BY 2.0'),
  'ms-dhoni':photo('https://thumb.wikimedia.org/wikipedia/commons/thumb/1/16/Mahendra_Singh_Dhoni_batting.JPG/960px-Mahendra_Singh_Dhoni_batting.JPG','Mahendra Singh Dhoni batting.JPG','Dee03','CC BY-SA 3.0'),
  'sourav-ganguly':photo('https://thumb.wikimedia.org/wikipedia/commons/thumb/4/45/Sachin_in_action.jpg/960px-Sachin_in_action.jpg','Sachin in action.jpg','Privatemusings','CC BY-SA 4.0'),
  'yuvraj-singh':photo('https://thumb.wikimedia.org/wikipedia/commons/thumb/a/aa/Yuvraj_Singh_batting.jpg/500px-Yuvraj_Singh_batting.jpg','Yuvraj Singh batting.jpg','Blnguyen','CC BY-SA 3.0'),
  'mithali-raj':photo('https://thumb.wikimedia.org/wikipedia/commons/thumb/6/62/Mithali_Raj_Truro_2012.jpg/330px-Mithali_Raj_Truro_2012.jpg','Mithali Raj Truro 2012.jpg','Harrias','CC BY-SA 3.0'),
  'don-bradman':photo('https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d8/Don_Bradman_1930.jpg/500px-Don_Bradman_1930.jpg','Don Bradman 1930.jpg','State Library of South Australia (News and Mail)','CC BY 2.0'),
  'viv-richards':photo('https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Viv_Richards.jpg/500px-Viv_Richards.jpg','Viv Richards.jpg','NAPARAZZI','CC BY-SA 2.0'),
  'shane-warne':photo('https://thumb.wikimedia.org/wikipedia/commons/thumb/0/05/Shane_Warne_MelbourneStars.jpg/960px-Shane_Warne_MelbourneStars.jpg','Shane Warne MelbourneStars.jpg','Mathew F','CC BY 2.0'),
  'brian-lara':photo('https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ad/BrianLaraUkexpatCropped.jpg/960px-BrianLaraUkexpatCropped.jpg','BrianLaraUkexpatCropped.jpg','Ukexpat','CC BY-SA 3.0'),
  'wasim-akram':photo('https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d6/Wasim_Akram_WWC.jpg/500px-Wasim_Akram_WWC.jpg','Wasim Akram WWC.jpg','paddynapper','CC BY-SA 2.0'),
  'ab-de-villiers':photo('https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2e/AB_de_villiers.jpg/250px-AB_de_villiers.jpg','AB de villiers.jpg','Deon Maritz','CC BY 2.0'),
};
const taglines:Record<string,string>={
  'kapil-dev':'The man who made India believe',
  'sunil-gavaskar':'Fearless in the age of fast bowling',
  'sachin-tendulkar':'The heartbeat of a billion dreams',
  'rahul-dravid':'The art of quiet determination',
  'sourav-ganguly':'The captain who changed India’s mindset',
  'ms-dhoni':'A calm hand in the greatest moments',
  'mithali-raj':'A generation’s inspiration',
  'salim-durani':'The cricketer who played for the crowd',
  'don-bradman':'The benchmark of batting greatness',
  'viv-richards':'The king without fear',
  'shane-warne':'The magician of leg-spin',
  'brian-lara':'The artistry of a left-hander',
  'wasim-akram':'The Sultan of Swing',
  'ab-de-villiers':'The man who reimagined batting',
};
type GroupInput={name:string;slug:string;names:Array<string|[string,string]>};
const india:GroupInput[]=[
  {name:'The pioneers · Before 1950',slug:'before-1950',names:[['C. K. Nayudu','ck-nayudu'],'Lala Amarnath','Vijay Merchant','Vijay Hazare','Vinoo Mankad','Dattu Phadkar','Mushtaq Ali','Polly Umrigar']},
  {name:'The foundation years · 1950–1969',slug:'1950-1969',names:['Salim Durani',['Mansoor Ali Khan Pataudi','mansoor-ali-khan-pataudi'],'Pankaj Roy','Chandu Borde','Bishan Singh Bedi','Erapalli Prasanna','Bhagwat Chandrasekhar','Gundappa Viswanath','Ajit Wadekar','Dilip Sardesai']},
  {name:'The age of belief · 1970–1989',slug:'1970-1989',names:['Sunil Gavaskar','Kapil Dev','Mohinder Amarnath','Dilip Vengsarkar','Roger Binny','Syed Kirmani','Sandhya Agarwal','Shantha Rangaswamy','Diana Edulji','Krishnamachari Srikkanth','Ravi Shastri','Sachin Tendulkar']},
  {name:'The golden generation · 1990–2009',slug:'1990-2009',names:['Rahul Dravid','Sourav Ganguly','Anil Kumble',['V. V. S. Laxman','vvs-laxman'],'Virender Sehwag','Yuvraj Singh',['MS Dhoni','ms-dhoni'],'Mithali Raj','Jhulan Goswami','Harbhajan Singh','Zaheer Khan','Virat Kohli','Rohit Sharma']},
  {name:'The modern era · 2010 onwards',slug:'2010-onwards',names:['Jasprit Bumrah','Ravindra Jadeja','Ravichandran Ashwin','Smriti Mandhana','Harmanpreet Kaur','Cheteshwar Pujara','Shikhar Dhawan','Mohammed Shami','Deepti Sharma','Shafali Verma']},
];
const world:GroupInput[]=[
  {name:'Australia',slug:'australia',names:[['Sir Donald Bradman','don-bradman'],'Shane Warne','Allan Border','Ricky Ponting','Steve Waugh','Glenn McGrath','Adam Gilchrist','Keith Miller','Ellyse Perry','Meg Lanning','Betty Wilson','Dennis Lillee']},
  {name:'England',slug:'england',names:[['W. G. Grace','wg-grace'],'Jack Hobbs','Ian Botham','James Anderson','Alastair Cook','David Gower','Andrew Flintoff','Charlotte Edwards','Rachael Heyhoe Flint','Stuart Broad','Ben Stokes']},
  {name:'West Indies',slug:'west-indies',names:[['Sir Vivian Richards','viv-richards'],'Brian Lara',['Sir Garfield Sobers','garfield-sobers'],'Clive Lloyd','Malcolm Marshall','Michael Holding','Curtly Ambrose','Courtney Walsh','Stafanie Taylor','Deandra Dottin','Chris Gayle']},
  {name:'Pakistan',slug:'pakistan',names:['Wasim Akram','Imran Khan','Javed Miandad','Waqar Younis','Inzamam-ul-Haq','Hanif Mohammad','Shoaib Akhtar','Shahid Afridi','Sana Mir','Bismah Maroof']},
  {name:'Sri Lanka',slug:'sri-lanka',names:['Muttiah Muralitharan','Arjuna Ranatunga','Sanath Jayasuriya','Kumar Sangakkara','Mahela Jayawardene','Lasith Malinga','Chamari Athapaththu','Aravinda de Silva']},
  {name:'South Africa',slug:'south-africa',names:[['AB de Villiers','ab-de-villiers'],'Jacques Kallis','Graeme Pollock','Allan Donald','Dale Steyn','Shaun Pollock','Makhaya Ntini','Hashim Amla','Shabnim Ismail','Dane van Niekerk']},
  {name:'New Zealand',slug:'new-zealand',names:['Richard Hadlee','Martin Crowe','Kane Williamson','Brendon McCullum','Daniel Vettori','Ross Taylor','Suzie Bates','Sophie Devine']},
  {name:'Zimbabwe',slug:'zimbabwe',names:['Andy Flower','Grant Flower','Heath Streak','Tatenda Taibu','Brendan Taylor','Sikandar Raza']},
  {name:'Bangladesh',slug:'bangladesh',names:['Shakib Al Hasan','Mashrafe Mortaza','Tamim Iqbal','Mushfiqur Rahim','Mohammad Ashraful','Salma Khatun']},
  {name:'Afghanistan',slug:'afghanistan',names:['Rashid Khan','Mohammad Nabi','Asghar Afghan','Hamid Hassan','Mujeeb Ur Rahman','Najibullah Zadran']},
  {name:'Ireland',slug:'ireland',names:['Kevin O’Brien','Niall O’Brien','Paul Stirling','William Porterfield','Ed Joyce','Isobel Joyce']},
];
const slugify=(name:string)=>name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function groups(collection:Collection,input:GroupInput[]):DirectoryGroup[]{
  return input.map(group=>({name:group.name,slug:group.slug,players:group.names.map(value=>{
    const [name,slug]=typeof value==='string'?[value,slugify(value)]:value;
    return {name,slug,collection,group:group.name,subtitle:taglines[slug],photo:featuredPhotos[slug]};
  })}));
}
export const directoryGroups:Record<Collection,DirectoryGroup[]>={india:groups('india',india),world:groups('world',world)};
export const allDirectoryPlayers=Object.values(directoryGroups).flatMap(groups=>groups.flatMap(group=>group.players));
const featured:Record<Collection,string[]>={india:['kapil-dev','sunil-gavaskar','sachin-tendulkar','rahul-dravid','sourav-ganguly','ms-dhoni'],world:['don-bradman','viv-richards','shane-warne','brian-lara','wasim-akram','ab-de-villiers']};
export function directoryFeatured(collection:Collection){return featured[collection].map(slug=>findDirectoryPlayer(collection,slug)).filter((player):player is DirectoryPlayer=>!!player);}
export function findDirectoryPlayer(collection:Collection,slug:string){return allDirectoryPlayers.find(p=>p.collection===collection&&p.slug===slug);}
export function directoryPath(player:Pick<DirectoryPlayer,'collection'|'slug'>){return '/legends/'+player.collection+'/'+player.slug+'/';}
export function photoLicenseUrl(license:DirectoryPhoto['license']){if(license==='Permission confirmed by site owner')return undefined;if(license==='CC0 1.0')return 'https://creativecommons.org/publicdomain/zero/1.0/';const version=license.slice(-3),kind=license.includes('BY-SA')?'by-sa':'by';return 'https://creativecommons.org/licenses/'+kind+'/'+version+'/';}
