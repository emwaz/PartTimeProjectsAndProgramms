export const BAD_HABITS = {
  late_night: {
    id: 'late_night',
    name: 'Late Night Sleep',
    subtitle: 'Midnight doomscroll cycle — trying to sleep by 9 PM with books',
    icon: '🌙',
    color: '#818cf8',
    accent: '#4f46e5',
    orbs: ['2 AM Scroll', '11 AM Wakeup', 'Tired Eyes'],
    clearMsg: 'Habit Cleared! Books at 9 PM beat the late-night doomscroll.'
  },
  not_focusing: {
    id: 'not_focusing',
    name: 'Not Focusing',
    subtitle: 'Too many open tabs, shifting attention across everything',
    icon: '🎯',
    color: '#fbbf24',
    accent: '#d97706',
    orbs: ['Extra Tabs', 'Side Quests', 'Drift Mode'],
    clearMsg: 'Habit Cleared! One thing at a time — and doing it well.'
  },
  lazy: {
    id: 'lazy',
    name: 'Lazy',
    subtitle: 'Putting off prayer, momentum, and daily goals',
    icon: '🛋️',
    color: '#f472b6',
    accent: '#db2777',
    orbs: ['5 More Mins', 'Skip Today', 'Couch Gravity'],
    clearMsg: 'Habit Cleared! Consistent prayers, gym joined, projects shipped.'
  },
  overthinking: {
    id: 'overthinking',
    name: 'Overthinking',
    subtitle: 'Replaying "Day of Judgement" exam stress and what-ifs',
    icon: '🌀',
    color: '#2dd4bf',
    accent: '#0d9488',
    orbs: ['What If...', 'Exam Spiral', 'Noise Loop'],
    clearMsg: 'Habit Cleared! Trusting God and choosing calm clarity.'
  }
};

export const JOURNAL_CHAPTERS = [
  {
    id: 0,
    realm: 'santiniketan',
    month: 'JAN – FEB',
    badge: 'Jan – June · Santiniketan',
    shortTitle: 'Routine & Books',
    title: 'Intro & The Daily Routine',
    pullQuote: '“So buy me books — gonna read from 9 PM and hope for the best for sleep to come.”',
    marginNote: 'Waking up at 11 AM → Uni 1:30 → Home 5 PM → Laptop',
    habitKey: 'late_night',
    visualType: 'routine_clock',
    hasTripMedia: false,
    text: `Hey there, this will be my 2026 recap. I never do journals so I don't have many things to say, I will try to remember what I did and put those incidents, emotions, and visuals through my texts. Hope you will like it or maybe can guide me too so I can improve my life.

First of first, as I said I never journaled so I don't know the right format of saying things — though I will try to give you a nice experience through this note.

Life was as usual, nothing much changed. My daily routine was wake up at 11 AM, go to University at 1:30 PM, come back at 5 PM, open laptop, and doomscroll through everywhere.

I was also lazy to pray — though I've changed this habit. God accepts. Everything was too normal. Then you know I wake up late at night so Mama was shouting at me... I said okay, so buy me books, gonna read from 9 PM and hope for the best for sleep to come. Though I've completed many of my books, that bad habit kept coming back.`
  },
  {
    id: 1,
    realm: 'santiniketan',
    month: 'MAR – APR',
    badge: 'Jan – June · Santiniketan',
    shortTitle: 'Exams & Freshers',
    title: 'Exams & Freshers Festival',
    pullQuote: '“Exam times feel like a ‘Day of Judgement’ — though by God we survived.”',
    marginNote: 'Only good thing about Freshers: lots of meat :)',
    habitKey: 'overthinking',
    visualType: 'exams_freshers',
    hasTripMedia: false,
    text: `In the meantime we had exams, and exam times are really stressing — feels like we are in a "Day of Judgement", though by God we survived.

Then our University celebrates Freshers Festival — if you don't know, it's a party type of thingy where newly admitted students gather and introduce themselves. We had one too, and it was boring; the only good thing is the food, it was good. Lots of meat..... :)

But I don't go nowadays — they're boring and also too many people there.`
  },
  {
    id: 2,
    realm: 'santiniketan',
    month: 'MAY',
    badge: 'Jan – June · Santiniketan',
    shortTitle: 'Festivals',
    title: 'New Year Party & Teachers\' Day',
    pullQuote: '“As an intelligent, understanding, and very ‘socialist’ person... I didn’t go.”',
    marginNote: 'Pens, diaries & cakes for Sarvapalli Radhakrishnan Day',
    habitKey: 'not_focusing',
    visualType: 'teachers_day',
    hasTripMedia: false,
    text: `Then our department organised a New Year party late because of faculty working and students being busy for exams and all stuff. So as an intelligent, understanding, and very "socialist" person, I didn't go too.

Then we had a festival called "Teachers' Day" — in India there's a person called Sarvapalli Radhakrishnan who led a revolution in the Indian education system, so we had a little reminder of him. Students used to gift pens, diaries, and cakes to our teachers — a teacher-specific festival we enjoy. And again, I don't socialise much; they have the fun.

Probably I talked too much about festivals because these are the only things unusual to me, so they stayed in mind.`
  },
  {
    id: 3,
    realm: 'santiniketan',
    month: 'JUNE',
    badge: 'Jan – June · Santiniketan',
    shortTitle: '(1) Trips w/ Bro',
    title: 'Trips With My Broo (1)',
    pullQuote: '“Endless green paddy fields, golden dusk skies, and red Khoai forest trails.”',
    marginNote: 'Click any photo or video below to open full-screen!',
    habitKey: 'lazy',
    visualType: 'trip_showcase',
    hasTripMedia: true,
    text: `In between I went to some places with my broo — I attached the real pictures and videos right here! (1)

We took off into lush green paddy fields, caught golden sunsets breaking through monsoon clouds, stood beside water canals and fishing nets, and cycled through Santiniketan's red laterite Khoai eucalyptus trails.`
  },
  {
    id: 4,
    realm: 'alexandria',
    month: 'JUL – AUG',
    badge: 'July – Dec · Alexandria',
    shortTitle: 'Gaming & 1TB',
    title: 'Gaming Laptop & The 1TB Upgrade',
    pullQuote: '“₹8,000 jumped to ₹80,000 — so turning 512GB into 1000GB felt like a gift from God.”',
    marginNote: '1st nice thing: Gaming laptop & Bro’s PC · 2nd nice thing: 1TB storage!',
    habitKey: 'lazy',
    visualType: 'laptop_storage',
    hasTripMedia: false,
    text: `July To December:
This was a great starting because I got my first gaming laptop and my brother got the first PC we were wishing for — probably the first really nice thing that happened to me yet. So we spent 2–3 months all day and night gaming, etc.

Then time passed by, exams came, and you know very well what exams feel like in University — it stays more than a nightmare. But we managed somehow.

In the middle my other laptop broke (I have 2 laptops: one for basic documentary & coding, and one for gaming). The basic one had 512GB memory and I wanted that because market prices went crazy — what used to be 8,000 RS became 80,000 RS! It felt like an excuse from God to move the storage into my gaming laptop (though its battery needs plugging in for now, I'll fix it later). Satisfied with my 1000GB gaming storage :) 2nd nice thing in 2k26!`
  },
  {
    id: 5,
    realm: 'alexandria',
    month: 'SEP – OCT',
    badge: 'July – Dec · Alexandria',
    shortTitle: 'Culture & Arabic',
    title: 'Nasheeds, Arabic, Anime & Manga',
    pullQuote: '“Biggest dopamine rush: every banned nasheed sorted, categorised, all in one place.”',
    marginNote: 'Goal: learn Arabic & speak to my Egyptian camel 🐪',
    habitKey: 'not_focusing',
    visualType: 'media_vault',
    hasTripMedia: false,
    text: `Now an interesting part: I spent a whole 2–3 months collecting banned nasheeds and got my biggest dopamine rush — it's all well sorted and categorised, and the best part is I got them all in one place. I'm very proud of that :) :) :)

Then moving on to learning Arabic — exams came and paused it a bit, though I will continue later (so I can speak with my Egyptian camel!).

And how can we forget the anime, manga, and movies I watched:
• Movies: Dead Poets Society, The Killer, Victor Frankenstein (and lots more I can't remember right now).
• Manga: "Swan's Grave" — mystery, romance, and gothic art style.`
  },
  {
    id: 6,
    realm: 'alexandria',
    month: 'NOV – DEC',
    badge: 'July – Dec · Alexandria',
    shortTitle: 'Meeting You',
    title: 'Meeting You & Life Lessons',
    pullQuote: '“The nicest thing of the year. Couldn’t be any better than this.”',
    marginNote: '“You don’t need a lot of things — you need one, and perfect.”',
    habitKey: 'overthinking',
    visualType: 'constellation_lessons',
    hasTripMedia: false,
    text: `I was getting fed up with Instagram and the social part, so I stopped all chatting and wanted to meet new people — specifically someone from Afghanistan. Then you commented, and the more I say Thanks to God for this, the less it feels. This is how we met — the nicest thing of the year. Couldn't be any better than this.

The rest of the year was talking and knowing each other — discovering you are "Lesbian" and I am "Happy Person" / "gay" (old-fashioned meaning) — hoping we continue without misunderstanding. Even though I fear addiction, God helps.

What I learnt & Life Lessons:
• Website hacking (before, software hacking felt too difficult — now web hacking is on my resume!).
• Debating on religion (specialising in Hinduism & Islam) — real confidence comes from studying well.
• "You don't need a lot of things; you need one, and perfect."
• "I live my today for death tomorrow" — probably a very unmotivating line, ha!
• Changed my mind on the 4-wives joke: true love isn't personal pleasure or material — it's spiritual for both.`
  },
  {
    id: 7,
    realm: 'alexandria',
    month: '2026 → 2027',
    badge: 'Achievements & Looking Ahead',
    shortTitle: '2027 Plans',
    title: 'What I Did & Plans for 2027',
    pullQuote: '“Complete what I couldn’t last year — and talk to my Egyptian camel.”',
    marginNote: 'Best things of 2026: You · New Laptop · 1TB Upgrade',
    habitKey: null,
    visualType: 'roadmap_2027',
    hasTripMedia: false,
    text: `What I actually achieved in 2026:
• Completed a Cyber Security internship (a big step toward a government internship and job).
• Built workflow projects to speed up my work.
• Made my own website (not a big website fan, just needed one for myself!).
• Joined the gym.

Bad things of the year:
• Too many examsssssssssssssssssssss
• Had to cut my hair
• Old laptop battery got damaged

My plans for 2027:
• Master another type of hacking field & teach others online by developing challenges.
• Write articles about my work and post them online.
• Fix my sleep cycle (maybe can't be fixed until I marry, haa haahaa).
• Continue learning Arabic & be able to speak with my Egyptian camel!`
  }
];

export const TRIP_MEDIA_1 = [
  { type: 'image', src: 'pic/WhatsApp Image 2027-01-01 at 1.40.42 AM.jpeg', caption: 'Golden sunset breaking over dark green paddy fields', tag: 'Sunset' },
  { type: 'video', src: 'pic/WhatsApp Video 2027-01-01 at 1.41.54 AM.mp4', caption: 'Walking the green paddy ridge path', tag: 'Paddy' },
  { type: 'image', src: 'pic/WhatsApp Image 2027-01-01 at 1.41.16 AM.jpeg', caption: 'Cloudy amber horizon across the open road', tag: 'Road' },
  { type: 'video', src: 'pic/WhatsApp Video 2027-01-01 at 1.49.38 AM (1).mp4', caption: 'Cycling deep through Santiniketan Khoai forest', tag: 'Khoai' },
  { type: 'image', src: 'pic/WhatsApp Image 2027-01-01 at 1.41.20 AM.jpeg', caption: 'Sunset glimpse from the ride window', tag: 'Road' },
  { type: 'video', src: 'pic/WhatsApp Video 2027-01-01 at 1.41.56 AM (1).mp4', caption: 'Panoramic breeze across the rice fields', tag: 'Paddy' },
  { type: 'image', src: 'pic/WhatsApp Image 2027-01-01 at 1.40.52 AM.jpeg', caption: 'Warm gold streaking through dusk clouds', tag: 'Sunset' },
  { type: 'video', src: 'pic/WhatsApp Video 2027-01-01 at 1.41.56 AM.mp4', caption: 'Water canal and bamboo fishing net', tag: 'Paddy' },
  { type: 'video', src: 'pic/WhatsApp Video 2027-01-01 at 1.49.37 AM (1).mp4', caption: 'Red laterite soil & white eucalyptus trunks', tag: 'Khoai' },
  { type: 'video', src: 'pic/WhatsApp Video 2027-01-01 at 1.49.37 AM.mp4', caption: 'Green ravine & tangled branches in the forest', tag: 'Khoai' },
  { type: 'video', src: 'pic/WhatsApp Video 2027-01-01 at 1.49.38 AM.mp4', caption: 'Bicycle parked beside the muddy Khoai stream', tag: 'Khoai' },
  { type: 'video', src: 'pic/WhatsApp Video 2027-01-01 at 1.41.58 AM.mp4', caption: 'Evening quiet by the green fields', tag: 'Paddy' },
  { type: 'video', src: 'pic/WhatsApp Video 2027-01-01 at 1.47.09 AM.mp4', caption: 'Outdoors moment on the trip trail', tag: 'Trail' },
  { type: 'video', src: 'pic/WhatsApp Video 2027-01-01 at 1.47.34 AM.mp4', caption: 'Another walk along the Santiniketan trail', tag: 'Trail' }
];

export const CAT_QUESTS = [
  {
    id: 'cat_food',
    realm: 'santiniketan',
    name: 'Toto-Stop Ginger & White',
    shortLabel: 'Cat #1 · Santiniketan',
    themeClass: 'theme-spicy-food',
    themeTag: 'Spicy & Sour Food',
    themeEmoji: '🍋',
    deco: ['🍋', '🌶️', '🥭', '🧂', '🌿'],
    photos: [
      'pic/WhatsApp Image 2027-01-01 at 1.40.45 AM.jpeg',
      'pic/WhatsApp Image 2027-01-01 at 1.40.48 AM.jpeg'
    ],
    story: 'Lounging right in front of a local e-rickshaw (toto) like it owns the street. Completely unbothered, staring up at the evening sky — probably waiting for a tangy snack.',
    funFact: 'I love spicy & sour foods — like lemon, guava mix, and imli (tamarind) traditional fruit!'
  },
  {
    id: 'cat_craft',
    realm: 'santiniketan',
    name: 'Brick-Wall Lookout',
    shortLabel: 'Cat #2 · Rooftop',
    themeClass: 'theme-wood-electronics',
    themeTag: 'Woodcraft & Electronics',
    themeEmoji: '⚡',
    deco: ['🪵', '🪚', '⚡', '🔌', '🔧'],
    photos: [
      'pic/WhatsApp Image 2027-01-01 at 1.41.07 AM.jpeg',
      'pic/WhatsApp Image 2027-01-01 at 1.41.05 AM.jpeg',
      'pic/WhatsApp Image 2027-01-01 at 1.41.09 AM.jpeg'
    ],
    story: 'Sharp green eyes, dramatic mid-yawn, and balancing like an architect on an old brick ledge. Definitely workshop-supervisor energy.',
    funFact: 'I love handcraft building stuff out of wood — and I love electricity & electronics!'
  },
  {
    id: 'cat_lowkey',
    realm: 'alexandria',
    name: 'Shy Pillar Tabby',
    shortLabel: 'Cat #3 · Shade',
    themeClass: 'theme-lowkey',
    themeTag: 'Low-Key · No Spotlight',
    themeEmoji: '🕶️',
    deco: ['🕶️', '🌙', '🤫', '🚫', '✨'],
    photos: [
      'pic/WhatsApp Image 2027-01-01 at 1.41.24 AM.jpeg',
      'pic/WhatsApp Image 2027-01-01 at 1.41.40 AM.jpeg'
    ],
    story: 'Tucked quietly beside a shaded concrete pillar, leaning happily into gentle head pats — away from loud crowds and cameras.',
    funFact: 'I don’t like being framed or getting too much attention — I prefer staying low-key!'
  },
  {
    id: 'cat_shawarma',
    realm: 'alexandria',
    name: 'Campus Lap-Climber',
    shortLabel: 'Cat #4 · Trees',
    themeClass: 'theme-shawarma-feast',
    themeTag: 'Shawarma & Kebab Time!',
    themeEmoji: '🥙',
    deco: ['🥛', '🍖', '🥙', '🍢', '🔥'],
    photos: [
      'pic/WhatsApp Image 2027-01-01 at 1.41.53 AM.jpeg',
      'pic/WhatsApp Image 2027-01-01 at 1.41.48 AM.jpeg'
    ],
    story: 'Zero hesitation — hopped straight onto my lap under the roadside trees! Clearly sensed someone with peak food taste nearby.',
    funFact: 'Milk, Meat, Shawarma~~~~~ Kebab TIMEEEEEEEEEEEEEEEEEEEEEEEEE!'
  }
];
