export type Question={id:string;prompt:string;options:string[];correct:number;explanation:string;source:string};
export type Quiz={slug:string;title:string;topic:string;difficulty:string;description:string;questions:Question[]};
export const quizzes:Quiz[]=[
  {
    "slug": "world-cup-history",
    "title": "World Cup & Tournaments",
    "topic": "Cricket history",
    "difficulty": "Mixed",
    "description": "Travel through the men's ODI World Cup from its 1975 debut to memorable finals in the modern era.",
    "questions": [
      {
        "id": "world-cup-history-1",
        "prompt": "Where was the inaugural men's ODI World Cup final played in 1975?",
        "options": [
          "The Oval",
          "Lord’s",
          "Old Trafford",
          "Edgbaston"
        ],
        "correct": 1,
        "explanation": "West Indies defeated Australia in the first final at Lord’s.",
        "source": "https://www.icc-cricket.com/news/icc-mens-cricket-world-cup-the-story-so-far"
      },
      {
        "id": "world-cup-history-2",
        "prompt": "Which side lost to India in the 1983 final?",
        "options": [
          "Australia",
          "England",
          "West Indies",
          "Pakistan"
        ],
        "correct": 2,
        "explanation": "India stopped the defending champions West Indies from winning a third successive title.",
        "source": "https://www.icc-cricket.com/news/icc-mens-cricket-world-cup-the-story-so-far"
      },
      {
        "id": "world-cup-history-3",
        "prompt": "Which countries co-hosted the 1987 tournament?",
        "options": [
          "India and Pakistan",
          "Australia and New Zealand",
          "England and Scotland",
          "India and Sri Lanka"
        ],
        "correct": 0,
        "explanation": "India and Pakistan hosted the first edition outside England.",
        "source": "https://www.icc-cricket.com/news/icc-mens-cricket-world-cup-the-story-so-far"
      },
      {
        "id": "world-cup-history-4",
        "prompt": "Who won the 1992 men's ODI World Cup?",
        "options": [
          "New Zealand",
          "England",
          "Australia",
          "Pakistan"
        ],
        "correct": 3,
        "explanation": "Pakistan beat England to secure their inaugural title.",
        "source": "https://www.icc-cricket.com/news/icc-mens-cricket-world-cup-the-story-so-far"
      },
      {
        "id": "world-cup-history-5",
        "prompt": "Who made an unbeaten century in Sri Lanka's 1996 final victory?",
        "options": [
          "Sanath Jayasuriya",
          "Aravinda de Silva",
          "Arjuna Ranatunga",
          "Marvan Atapattu"
        ],
        "correct": 1,
        "explanation": "De Silva scored 107 not out in Sri Lanka’s successful chase.",
        "source": "https://www.icc-cricket.com/news/icc-mens-cricket-world-cup-the-story-so-far"
      },
      {
        "id": "world-cup-history-6",
        "prompt": "Which bowler took four wickets in the 1999 final?",
        "options": [
          "Glenn McGrath",
          "Wasim Akram",
          "Shane Warne",
          "Saqlain Mushtaq"
        ],
        "correct": 2,
        "explanation": "Warne’s 4 for 33 helped Australia dismiss Pakistan for 132.",
        "source": "https://www.icc-cricket.com/news/icc-mens-cricket-world-cup-the-story-so-far"
      },
      {
        "id": "world-cup-history-7",
        "prompt": "Who scored 140 not out for Australia in the 2003 final?",
        "options": [
          "Ricky Ponting",
          "Adam Gilchrist",
          "Matthew Hayden",
          "Damien Martyn"
        ],
        "correct": 0,
        "explanation": "Ponting’s unbeaten 140 helped Australia defeat India.",
        "source": "https://www.icc-cricket.com/news/icc-mens-cricket-world-cup-the-story-so-far"
      },
      {
        "id": "world-cup-history-8",
        "prompt": "Which team did Australia beat in the 2007 final?",
        "options": [
          "India",
          "South Africa",
          "Pakistan",
          "Sri Lanka"
        ],
        "correct": 3,
        "explanation": "Australia defeated Sri Lanka to complete three consecutive titles.",
        "source": "https://www.icc-cricket.com/news/icc-mens-cricket-world-cup-the-story-so-far"
      },
      {
        "id": "world-cup-history-9",
        "prompt": "Who scored 97 for India in the 2011 final?",
        "options": [
          "Virender Sehwag",
          "Gautam Gambhir",
          "Yuvraj Singh",
          "Virat Kohli"
        ],
        "correct": 1,
        "explanation": "Gambhir’s 97 was central to India's chase of 275.",
        "source": "https://www.icc-cricket.com/news/icc-mens-cricket-world-cup-the-story-so-far"
      },
      {
        "id": "world-cup-history-10",
        "prompt": "At which ground was the 2015 final played?",
        "options": [
          "Sydney Cricket Ground",
          "Eden Park",
          "Melbourne Cricket Ground",
          "Adelaide Oval"
        ],
        "correct": 2,
        "explanation": "Australia defeated New Zealand at the Melbourne Cricket Ground.",
        "source": "https://www.icc-cricket.com/news/icc-mens-cricket-world-cup-the-story-so-far"
      }
    ]
  },
  {
    "slug": "player-careers",
    "title": "Player Quiz: Cricket Legends",
    "topic": "Player careers",
    "difficulty": "Mixed",
    "description": "Test your knowledge of celebrated batters, bowlers and all-rounders across international cricket.",
    "questions": [
      {
        "id": "player-careers-1",
        "prompt": "How many international centuries did Sachin Tendulkar finish with?",
        "options": [
          "99",
          "100",
          "101",
          "110"
        ],
        "correct": 1,
        "explanation": "Tendulkar reached 100 centuries across Test and ODI cricket.",
        "source": "https://www.icc-cricket.com/hall-of-fame/hall-of-famers/hall-of-famer-sachin-tendulkar?appview=true"
      },
      {
        "id": "player-careers-2",
        "prompt": "What was Don Bradman's final Test batting average?",
        "options": [
          "89.94",
          "95.14",
          "99.94",
          "100.00"
        ],
        "correct": 2,
        "explanation": "Bradman scored 6,996 Test runs at 99.94 per dismissal.",
        "source": "https://www.icc-cricket.com/hall-of-fame/hall-of-famers/hall-of-famer-donald-bradman?appview=true"
      },
      {
        "id": "player-careers-3",
        "prompt": "How many Test wickets did Muttiah Muralitharan finish with?",
        "options": [
          "800",
          "708",
          "619",
          "750"
        ],
        "correct": 0,
        "explanation": "Muralitharan took wicket number 800 with the last ball of his Test career in 2010.",
        "source": "https://www.icc-cricket.com/hall-of-fame/hall-of-famers/hall-of-famer-muttiah-muralitharan"
      },
      {
        "id": "player-careers-4",
        "prompt": "Against which country did Brian Lara make 400 not out in a Test in 2004?",
        "options": [
          "Australia",
          "India",
          "South Africa",
          "England"
        ],
        "correct": 3,
        "explanation": "Lara reached 400 not out against England in Antigua.",
        "source": "https://www.icc-cricket.com/hall-of-fame/hall-of-famers/hall-of-famer-brian-lara?appview=true"
      },
      {
        "id": "player-careers-5",
        "prompt": "How many Test wickets did Shane Warne take?",
        "options": [
          "619",
          "708",
          "750",
          "800"
        ],
        "correct": 1,
        "explanation": "Warne retired with 708 Test wickets.",
        "source": "https://www.icc-cricket.com/hall-of-fame/hall-of-famers/hall-of-famer-shane-warne"
      },
      {
        "id": "player-careers-6",
        "prompt": "How many wickets did Anil Kumble claim in his Test career?",
        "options": [
          "600",
          "618",
          "619",
          "650"
        ],
        "correct": 2,
        "explanation": "Kumble ended his Test career with 619 dismissals.",
        "source": "https://www.icc-cricket.com/hall-of-fame/hall-of-famers/hall-of-famer-anil-kumble"
      },
      {
        "id": "player-careers-7",
        "prompt": "Which all-rounder accumulated 13,289 Test runs?",
        "options": [
          "Jacques Kallis",
          "Ian Botham",
          "Kapil Dev",
          "Richard Hadlee"
        ],
        "correct": 0,
        "explanation": "Kallis combined a prolific Test batting career with seam bowling.",
        "source": "https://www.icc-cricket.com/hall-of-fame/hall-of-famers/hall-of-famer-jackques-kallis?appview=true"
      },
      {
        "id": "player-careers-8",
        "prompt": "Who was the first woman to reach both 1,000 runs and 100 wickets in ODIs?",
        "options": [
          "Ellyse Perry",
          "Charlotte Edwards",
          "Jhulan Goswami",
          "Lisa Sthalekar"
        ],
        "correct": 3,
        "explanation": "Sthalekar achieved the batting and bowling double in women's one-day cricket.",
        "source": "https://www.icc-cricket.com/news/lisa-sthalekar"
      },
      {
        "id": "player-careers-9",
        "prompt": "How many Test matches had Tendulkar played when he retired?",
        "options": [
          "180",
          "200",
          "190",
          "210"
        ],
        "correct": 1,
        "explanation": "His final Test in November 2013 was his 200th.",
        "source": "https://www.icc-cricket.com/hall-of-fame/hall-of-famers/hall-of-famer-sachin-tendulkar?appview=true"
      },
      {
        "id": "player-careers-10",
        "prompt": "What was Lara's unbeaten first-class score for Warwickshire against Durham in 1994?",
        "options": [
          "400",
          "450",
          "501",
          "499"
        ],
        "correct": 2,
        "explanation": "Lara made 501 not out for Warwickshire against Durham.",
        "source": "https://i.imgci.com/link_to_database/ARCHIVE/1994/ENG_LOCAL/CC/R06/WARWICKS_DURHAM_CC_02-06JUN1994.html"
      }
    ]
  },
  {
    "slug": "world-cup-2023-records",
    "title": "Records & Statistics: World Cup 2023",
    "topic": "Records and statistics",
    "difficulty": "Medium",
    "description": "Revisit batting and bowling milestones from the 2023 men's ODI World Cup, with facts fixed to that tournament.",
    "questions": [
      {
        "id": "world-cup-2023-records-1",
        "prompt": "How many runs did Virat Kohli score in the 2023 tournament?",
        "options": [
          "673",
          "659",
          "765",
          "597"
        ],
        "correct": 2,
        "explanation": "Kohli finished with 765 runs, surpassing the previous single-edition mark of 673.",
        "source": "https://www.icc-cricket.com/news/a-tournament-of-wonders-all-the-records-that-broke-at-the-cricket-world-cup-2023"
      },
      {
        "id": "world-cup-2023-records-2",
        "prompt": "How many wickets did Mohammed Shami take in the 2023 tournament?",
        "options": [
          "24",
          "21",
          "27",
          "19"
        ],
        "correct": 0,
        "explanation": "Shami collected 24 wickets during the tournament.",
        "source": "https://www.icc-cricket.com/news/a-tournament-of-wonders-all-the-records-that-broke-at-the-cricket-world-cup-2023"
      },
      {
        "id": "world-cup-2023-records-3",
        "prompt": "Against whom did Kohli score his 50th ODI century?",
        "options": [
          "Bangladesh",
          "South Africa",
          "Australia",
          "New Zealand"
        ],
        "correct": 3,
        "explanation": "He reached the milestone in the semi-final against New Zealand.",
        "source": "https://www.icc-cricket.com/news/a-tournament-of-wonders-all-the-records-that-broke-at-the-cricket-world-cup-2023"
      },
      {
        "id": "world-cup-2023-records-4",
        "prompt": "Who scored 137 in the 2023 final?",
        "options": [
          "Steve Smith",
          "Travis Head",
          "Glenn Maxwell",
          "David Warner"
        ],
        "correct": 1,
        "explanation": "Head's century powered Australia to victory in Ahmedabad.",
        "source": "https://www.icc-cricket.com/news/a-tournament-of-wonders-all-the-records-that-broke-at-the-cricket-world-cup-2023"
      },
      {
        "id": "world-cup-2023-records-5",
        "prompt": "Against which side did Glenn Maxwell make a double century in a chase?",
        "options": [
          "Netherlands",
          "Sri Lanka",
          "Afghanistan",
          "Pakistan"
        ],
        "correct": 2,
        "explanation": "Maxwell rescued Australia in their pursuit of 292 against Afghanistan.",
        "source": "https://www.icc-cricket.com/news/a-tournament-of-wonders-all-the-records-that-broke-at-the-cricket-world-cup-2023"
      },
      {
        "id": "world-cup-2023-records-6",
        "prompt": "How many runs did Rohit Sharma score in the tournament?",
        "options": [
          "597",
          "648",
          "673",
          "765"
        ],
        "correct": 0,
        "explanation": "Rohit finished on 597 runs at an average above 54.",
        "source": "https://www.icc-cricket.com/news/a-tournament-of-wonders-all-the-records-that-broke-at-the-cricket-world-cup-2023"
      },
      {
        "id": "world-cup-2023-records-7",
        "prompt": "How many ODI World Cup titles had Australia won by the end of 2023?",
        "options": [
          "Four",
          "Five",
          "Seven",
          "Six"
        ],
        "correct": 3,
        "explanation": "The 2023 victory was Australia's sixth men's ODI World Cup title.",
        "source": "https://www.icc-cricket.com/news/a-tournament-of-wonders-all-the-records-that-broke-at-the-cricket-world-cup-2023"
      },
      {
        "id": "world-cup-2023-records-8",
        "prompt": "Against which side did Rohit Sharma score 131 in the tournament?",
        "options": [
          "Bangladesh",
          "Afghanistan",
          "England",
          "Sri Lanka"
        ],
        "correct": 1,
        "explanation": "The innings was his seventh career ODI World Cup hundred.",
        "source": "https://www.icc-cricket.com/news/a-tournament-of-wonders-all-the-records-that-broke-at-the-cricket-world-cup-2023"
      },
      {
        "id": "world-cup-2023-records-9",
        "prompt": "Which bowler took seven wickets in the 2023 India–New Zealand semi-final?",
        "options": [
          "Jasprit Bumrah",
          "Kuldeep Yadav",
          "Mohammed Shami",
          "Mohammed Siraj"
        ],
        "correct": 2,
        "explanation": "Shami’s seven-wicket performance helped India reach the final.",
        "source": "https://www.icc-cricket.com/news/a-tournament-of-wonders-all-the-records-that-broke-at-the-cricket-world-cup-2023"
      },
      {
        "id": "world-cup-2023-records-10",
        "prompt": "Who hit the rapid century against the Netherlands that surpassed Aiden Markram's tournament speed record?",
        "options": [
          "Glenn Maxwell",
          "David Warner",
          "Heinrich Klaasen",
          "Mitchell Marsh"
        ],
        "correct": 0,
        "explanation": "Maxwell overtook Markram's mark only days after it was set.",
        "source": "https://www.icc-cricket.com/news/a-tournament-of-wonders-all-the-records-that-broke-at-the-cricket-world-cup-2023"
      }
    ]
  }
];
export const QUIZ_REVIEW_DATE='2026-12-09';
export const DAILY_ZONE='Asia/Kolkata';
export function challengeDate(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:DAILY_ZONE,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const get=(type:string)=>parts.find(p=>p.type===type)?.value;
 return get('year')+'-'+get('month')+'-'+get('day');
}
export function dailyQuiz(date=challengeDate()):Quiz{
 const bank=quizzes.flatMap(q=>q.questions);
 const day=Math.floor(Date.parse(date+'T00:00:00Z')/86400000);
 const start=((day*7)%bank.length+bank.length)%bank.length;
 return {slug:'daily',title:'Daily Cricket Challenge',topic:'Mixed cricket',difficulty:'Mixed',description:'Ten questions drawn from our sourced question bank. A new selection rotates each day.',questions:Array.from({length:10},(_,i)=>bank[(start+i*11)%bank.length])};
}
export function scoreQuiz(questions:Question[],answers:number[]){return questions.reduce((score,q,i)=>score+(answers[i]===q.correct?1:0),0)}
export function quizPath(slug:string){return '/quizzes/'+slug+'/'}
