/** Authored line pools for Library for V3 (arts center · café · open mic). */

export type TopicPack = {
  topic: string
  jokes: string[]
  asks: string[]
  informs: string[]
  suggests: string[]
}

export const GREET_LINES = [
  'Hey, {target_name}—good to see you here.',
  'Oh, hi {target_name}. I saved you a seat if you want it.',
  'Morning, {target_name}. Coffee line is short for once.',
  'Hey! I was hoping you would show up today.',
  '{target_name}, hi. The open mic list just went up.',
  'Hi there. I did not expect to run into you before rehearsal.',
  'Hey {target_name}, you made it through the rain—respect.',
  'Oh—hello. I was mid-sketch and looked up at exactly the right time.',
  'Hi! Quinn was just asking if anyone had seen you.',
  'Hey. Pull up a chair; the barista owes us quieter jazz.',
  'Hi {target_name}. I grabbed you an oat latte, unclaimed on the counter.',
  'Hello! Community board has three things with your handwriting on them.',
  'Hey—band practice got moved, so the back room is free.',
  'Hi. I swear the espresso machine waved at you.',
  'Hey {target_name}. Small crowd tonight; good night to try something new.',
  'Hi there. I saved you a flyer for the zine swap.',
]

export const GENERAL_JOKES = [
  'I tried making pasta and somehow burned the water.',
  'My résumé lists "whispering to espresso machines" as a skill.',
  'I brought ukulele chords to a knife fight—it was open mic night.',
  'The community fridge labeled my lunch "science experiment."',
  'I practiced a speech in the mirror and the mirror asked for a break.',
  'Our board game night has a peace treaty now.',
  'I told the printer a joke. It jammed on purpose.',
  'I can multitask: worrying and spilling oat milk at the same time.',
  'The gallery hung my piece upside down. Critics called it "braver."',
  'I set phone reminders to relax. They stress me out on schedule.',
  'Someone said I have "resting thoughtful face." I was counting ceiling tiles.',
  'I tried improv. The scene was me apologizing to a chair.',
  'My plant only thrives when I ignore it—reverse parenting.',
  'We ran out of decaf and negotiated like diplomats.',
  'I brought cookies to repair a feud. We ate them mid-argument.',
  'The Wi‑Fi password is a whole poem. Poets are security now.',
]

export const PASTA_SCENE = [
  { intent: 'joke' as const, text: 'I tried making pasta yesterday. Somehow I managed to burn the water.', topics: ['cooking', 'food'] },
  { intent: 'respond' as const, text: "I didn't know that was physically possible.", topics: ['cooking', 'food'], respondsTo: 'joke' },
  { intent: 'respond' as const, text: 'Maybe the pot filed a complaint.', topics: ['cooking'], respondsTo: 'joke' },
  { intent: 'joke' as const, text: 'Next time I am ordering in and calling it performance art.', topics: ['cooking', 'food'] },
  { intent: 'agree' as const, text: 'Takeout is a valid love language.', topics: ['food'] },
  { intent: 'suggest' as const, text: 'There is a potluck Friday—we could burn water together, but catered.', topics: ['cooking', 'community'] },
]

export const OPEN_MIC_SCENE = [
  { intent: 'inform' as const, text: 'Sign-ups close at seven, and they added a second poetry slot.', topics: ['music', 'community'] },
  { intent: 'ask' as const, text: 'Are you playing anything tonight or just moral support?', topics: ['music'] },
  { intent: 'compliment' as const, text: 'That last chorus you hummed in the corridor stuck with me all day.', topics: ['music'] },
  { intent: 'respond' as const, text: 'I felt that in my ribs—in a good way.', topics: ['music'], respondsTo: 'compliment' },
  { intent: 'disclose' as const, text: 'Stage fright still hits me right before the mic clicks on.', topics: ['music'] },
  { intent: 'check_in' as const, text: 'You look keyed up—want water before you go on?', topics: ['music', 'community'] },
  { intent: 'express' as const, text: 'The room always leans in when it is you.', topics: ['music'] },
]

export const CAFE_SCENE = [
  { intent: 'inform' as const, text: 'Casey switched the playlist to quieter jazz after the lunch rush.', topics: ['coffee', 'community'] },
  { intent: 'joke' as const, text: 'The loyalty stamp card is the only plot I am completing this month.', topics: ['coffee'] },
  { intent: 'ask' as const, text: 'Same drink as usual, or feeling adventurous?', topics: ['coffee'] },
  { intent: 'express' as const, text: 'Thanks for covering my shift on the bulletin board run.', topics: ['community'] },
  { intent: 'respond' as const, text: 'Happy to—those flyers were multiplying.', topics: ['community'], respondsTo: 'express' },
  { intent: 'suggest' as const, text: 'We could host a tiny craft fair in the courtyard.', topics: ['community'] },
]

export const GAME_NIGHT_SCENE = [
  { intent: 'suggest' as const, text: 'Quinn brought a cooperative game—less table-flipping this time.', topics: ['games'] },
  { intent: 'joke' as const, text: 'Last week I negotiated peace with a cardboard general.', topics: ['games'] },
  { intent: 'disagree' as const, text: 'I still think house rules beat rulebook purity.', topics: ['games'] },
  { intent: 'agree' as const, text: 'If everyone is laughing, the rules can bend.', topics: ['games'] },
  { intent: 'ask' as const, text: 'Team up or free-for-all tonight?', topics: ['games'] },
  { intent: 'inform' as const, text: 'Jesse is teaching the new folks how scoring works.', topics: ['games', 'community'] },
]

export const ART_SCENE = [
  { intent: 'inform' as const, text: 'The critique circle moved to Thursday so Riley can dry the canvases.', topics: ['art'] },
  { intent: 'compliment' as const, text: 'The color you washed into the skyline piece feels like late summer.', topics: ['art'] },
  { intent: 'respond' as const, text: 'That is the nicest read of that sky I have heard.', topics: ['art'], respondsTo: 'compliment' },
  { intent: 'disclose' as const, text: 'I scrapped three versions before this one felt honest.', topics: ['art'] },
  { intent: 'ask' as const, text: 'What were you going for with the shadow in the corner?', topics: ['art'] },
  { intent: 'suggest' as const, text: 'We should print a small zine from the sketch wall.', topics: ['art', 'community'] },
]

export const RAINY_SCENE = [
  { intent: 'inform' as const, text: 'Storm took out the side awning—everyone is drying jackets on chairs.', topics: ['community'] },
  { intent: 'check_in' as const, text: 'You got soaked—want the heater stool by the window?', topics: ['community'] },
  { intent: 'joke' as const, text: 'My hair declared independence in this humidity.', topics: ['daily_life'] },
  { intent: 'express' as const, text: 'Glad you made it in anyway; the room feels smaller when people bail.', topics: ['community'] },
  { intent: 'respond' as const, text: 'I nearly turned back twice, so that means a lot.', topics: ['community'], respondsTo: 'express' },
  { intent: 'suggest' as const, text: 'Movie night in the back room while it clears?', topics: ['film', 'community'] },
]

export const TOPIC_PACKS: TopicPack[] = [
  {
    topic: 'music',
    jokes: [
      'I tuned my guitar and the dog filed a noise complaint.',
      'Open mic tip: if you forget lyrics, point at the ceiling like the muse lives there.',
    ],
    asks: [
      'What have you been listening to on loop lately?',
      'Do you still play that song you wrote about the bus route?',
      'Would you ever busk outside, or is that too on-brand chaotic?',
    ],
    informs: [
      'The arts center got a donation of practice amps.',
      'Sound check starts at six sharp—they mean it now.',
    ],
    suggests: ['We could jam in the back room after close.'],
  },
  {
    topic: 'art',
    jokes: [
      'My sketchbook and my grocery list merged—unintentional still life.',
      'I called a painting "Untitled" and the curator called it "brave."',
    ],
    asks: [
      'What medium are you obsessed with this month?',
      'Did the critique last week land how you hoped?',
    ],
    informs: ['There is free gouache in the supply closet till Friday.'],
    suggests: ['Swap sketchbooks for an hour?'],
  },
  {
    topic: 'games',
    jokes: [
      'Co-op mode: we all lost to the tutorial.',
      'I rolled dice for lunch. The sandwich won.',
    ],
    asks: [
      'Comfort game or spicy new rules tonight?',
      'You still speedrun that cozy farming sim?',
    ],
    informs: ['Board game meetup moved to the bigger table.'],
    suggests: ['Teach the new folks the card game you like.'],
  },
  {
    topic: 'cooking',
    jokes: [
      'My sourdough has a name and a lawyer.',
      'Potluck rule: if it burns, call it "caramelization."',
    ],
    asks: [
      'What is your emergency weeknight meal?',
      'Ever tried the community kitchen on Thursdays?',
    ],
    informs: ['Someone donated a rice cooker to the lounge.'],
    suggests: ['Trade recipes on the bulletin board wall.'],
  },
  {
    topic: 'books',
    jokes: [
      'My TBR stack wobbled and I treated it like Jenga.',
      'Book club chose a novella—everyone exhaled.',
    ],
    asks: [
      'Paper or ebook when you are commuting?',
      'Who is the narrator voice in your head right now?',
    ],
    informs: ['Little free library by the door got restocked.'],
    suggests: ['Read the first chapter aloud at game night.'],
  },
  {
    topic: 'film',
    jokes: [
      'We picked a movie by committee—arrived at credits with no winner.',
      'Popcorn budget is now a line item on the event flyer.',
    ],
    asks: [
      'Rewatch comfort film or something divisive?',
      'Subtitles on by default for you?',
    ],
    informs: ['Projector bulb was replaced—finally bright enough.'],
    suggests: ['Theme night: movies set in one room.'],
  },
  {
    topic: 'tech',
    jokes: [
      'I fixed the Wi‑Fi by turning it off and on and accepting a Nobel.',
      'The password sticky note gained folklore status.',
    ],
    asks: [
      'You building anything fun on the side lately?',
      'Team tabs or spaces person?',
    ],
    informs: ['Guest network finally reaches the courtyard.'],
    suggests: ['Short workshop on zine layout tools.'],
  },
  {
    topic: 'hiking',
    jokes: [
      'Trail map: left at confused, right at optimistic.',
      'I brought trail mix to a city walk. Commitment issues.',
    ],
    asks: [
      'Easy loop this weekend or elevation punishment?',
      'Sunrise hike your thing or brunch hike?',
    ],
    informs: ['Shuttle to the ridge trail runs Sunday.'],
    suggests: ['Group photo at the overlook—bring water.'],
  },
  {
    topic: 'community',
    jokes: [
      'The bulletin board is a battlefield of overlapping flyers.',
      'Volunteer signup: I signed up for snacks by accident.',
    ],
    asks: [
      'Which event are you helping with next?',
      'How did you find this place originally?',
    ],
    informs: ['Town hall about the courtyard lease is Tuesday.'],
    suggests: ['Potluck sign-up sheet needs three more mains.'],
  },
  {
    topic: 'theatre',
    jokes: [
      'I projected confidence and backstage whispered "who let them in?"',
      'Dress rehearsal: where hope meets duct tape.',
    ],
    asks: [
      'Seen anything good on stage lately?',
      'Would you audition for the reader’s theater piece?',
    ],
    informs: ['Rehearsal slots opened for the one-act festival.'],
    suggests: ['Cold read in the back room after close.'],
  },
]

export const EXPRESS_LINES = [
  'I really appreciate how you show up for people.',
  'That helped more than you probably realize.',
  'Thanks for listening instead of fixing.',
  'You make this place feel less intimidating.',
  'I am glad we ran into each other today.',
  'You have a knack for putting folks at ease.',
  'That was thoughtful—seriously.',
  'I owe you one for covering me last week.',
  'Your read on that situation was spot on.',
  'Thanks for the honesty; it landed well.',
  'I feel better after talking this through.',
  'You always remember the small details.',
]

export const COMPLIMENT_LINES = [
  'You have a great eye for color in that piece.',
  'The way you explain things is super clear.',
  'Your timing in conversation is impeccable.',
  'You are unfairly good at making people laugh.',
  'That was a kind thing to do, full stop.',
  'You listened before you responded—that matters.',
  'Your voice carries without trying.',
  'You stayed calm when everyone else spiraled.',
  'You ask questions nobody else thinks to ask.',
  'The room relaxes when you walk in.',
]

export const AGREE_LINES = [
  'Yeah, I think you are right about that.',
  'Fair point—I had not seen it that way.',
  'Same wavelength. Let us run with it.',
  'Exactly. That is what I meant, clumsier.',
  'I am with you on this one.',
  'True—and it solves the timing issue.',
  'Hard agree. Less drama that way.',
  'You sold me. I am in.',
]

export const DISAGREE_LINES = [
  'I see it differently, but I get your angle.',
  'Hmm—I would push back gently on that.',
  'Respectfully, I think the risk is higher.',
  'Not sure I buy that, but tell me more.',
  'We might need a third option here.',
  'I worry that lands harsh for some folks.',
  'Counterpoint: what if we wait a week?',
  'I am not convinced, but I hear you.',
]

export const DISCLOSE_LINES = [
  'Honestly, I have been stressed about money lately.',
  'I am still new here and pretending I know everyone.',
  'Can I admit I almost bailed on coming tonight?',
  'I have been lonely more than I let on.',
  'Family stuff is loud in my head this week.',
  'I am proud of something small and scared to say it.',
  'I messed up with a friend and I am chewing on it.',
  'Imposter feelings hit hard before I perform.',
  'I am trying to be more open, so—here goes.',
  'Sleep has been bad; everything feels louder.',
]

export const SUGGEST_LINES = [
  'What if we table this and revisit after coffee?',
  'We could split tasks—you flyer, I handle snacks.',
  'Maybe try the shorter set list first?',
  'Let us ask Morgan what the room can handle.',
  'How about a walk to reset before deciding?',
  'We could pilot it small and expand if it works.',
  'Trade seats—different angle on the conversation.',
  'Draft a group message so nobody feels singled out.',
  'Start with five minutes each, no interruptions.',
  'Record a voice memo instead of losing the idea.',
]

export const CHECK_IN_LINES = [
  'You seem tense—want to talk or distract?',
  'Rough day or just tired?',
  'I am checking in because I care, not to pry.',
  'Do you need space or company right now?',
  'Scale of one to ten, how are we doing?',
  'Anything I can grab you from the counter?',
  'Last week sounded heavy—how is today?',
  'You went quiet; all good?',
]

export const APOLOGIZE_LINES = [
  'I should not have snapped—I am sorry.',
  'That joke landed wrong. My bad.',
  'I was late and wasted your time—sorry.',
  'I cut you off earlier; I regret it.',
  'I mishandled that—can I try again?',
  'Forgot to loop you in. That was on me.',
]

/** Extra pool so the V3 library stays above 300 retrieval lines. */
export const FILLER_LINES = [
  'Honestly this couch is the best meeting room in town.',
  'If the mural could talk it would ask for less glitter.',
  'Someone left sheet music on the piano—bold move.',
  'The rain on the skylight sounds like applause.',
  'Sticker count on my laptop doubled after last zine night.',
  'I measure time in refill cycles now.',
  'The crossword on the community table is always half-solved.',
  'There is a conspiracy theory about who steals the good mugs.',
  'I came for coffee and stayed for the accidental book club.',
  'Elevator pitch practice happens in the hallway whether we consent or not.',
  'Somebody categorized the lost-and-found like a museum.',
  'The coat rack has seen more drama than the stage.',
  'I trust the pastry case more than my calendar.',
  'We should catalog the inside jokes before they evolve.',
  'If you hear accordion music, it is not an emergency—probably.',
  'The recycling bin is a monument to failed art projects.',
  'I have opinions about chair squeak frequency.',
  'Every bulletin pin is a tiny declaration of hope.',
  'Open mic nerves travel through the air vents.',
  'We are one good playlist away from world peace.',
  'The chalkboard font gets more dramatic every week.',
  'I wave at the regulars like it is a sitcom intro.',
  'Someone always arrives exactly when the kettle boils.',
  'The suggestion jar has more plot than some novels.',
  'I left my comfort zone—it is at table four.',
]

export const CHANGE_TOPIC_LINES = [
  'Different subject—heard anything good on the trail?',
  'Okay pivot: what is on the community board?',
  'Sidebar: did you see the new zine rack?',
  'Leaving that thread—coffee ranking in this town?',
  'Switching gears: any plans for the weekend?',
  'New topic before we spiral: favorite rainy-day film?',
]

export const END_LINES = [
  'I should head out—thanks for today.',
  'Gotta run before the bus—talk soon?',
  'Closing time for me; this was good.',
  'I will catch you at the next open mic.',
  'Text me about the potluck plan?',
  'I need to prep for tomorrow—bye for now.',
]

export const RESPOND_GENERIC = [
  'That tracks.',
  'Hm—good point.',
  'I hear you.',
  'Fair enough.',
  'Interesting—go on.',
  'Yeah, I get that.',
  'Wait, say that part again?',
  'Noted.',
  'I was wondering the same.',
  'That explains the mood.',
]

export const RESPOND_TO_JOKE = [
  "I didn't know that was physically possible.",
  'Okay, that got me.',
  'You are lucky I like you.',
  'I should not laugh at that.',
  'Please never say that at the mic.',
  'Dry delivery—deadly.',
]

export const RESPOND_TO_ASK = [
  'Let me think—yeah, probably.',
  'Good question. Short answer: maybe.',
  'Honestly? I have not decided.',
  'I would need a day to answer properly.',
  "Depends if Casey's playlist cooperates.",
]

export const RESPOND_TO_CHECK_IN = [
  'Mostly tired, honestly—but I am okay.',
  'Rough day. Thanks for noticing.',
  'A bit of both, if I am honest.',
  'Today was heavy. I appreciate you asking.',
  'Tired, but better now that someone checked in.',
  'Honestly? Hanging in. Your ask helps.',
  'Not great, not terrible—somewhere in the middle.',
  'Rough patch, but I will get through it.',
]

export const RESPOND_TO_DISCLOSE = [
  'Thanks for trusting me with that.',
  'That sounds heavy—I am glad you said it.',
  'You are not alone in feeling that way.',
  'Want advice or just someone here?',
  'That took guts to share.',
]

export const RESPOND_TO_DISAGREE = [
  'We can disagree and still grab food.',
  'I can live with two truths for now.',
  'Let us not let this eat the evening.',
  'I still respect where you are coming from.',
]

export const GENERAL_ASKS = [
  'What brought you in today?',
  'How long have you been hanging out here?',
  'Anything on the community board catch your eye?',
  'You free after close, or rushing off?',
  'Heard anything good from the regulars lately?',
  'Want to split something from the pastry case?',
  'Did you sign up for the open mic list yet?',
  'You meeting someone or just wandering?',
  'What would make tonight feel like a win?',
  'Curious—what is your go-to comfort order here?',
  'Ever tried the back room for quiet chat?',
  'Who should I introduce you to before you go?',
]

export const GENERAL_INFORMS = [
  'The courtyard heater got fixed—game night might move outside.',
  'Flyers went up for the zine swap on Saturday.',
  'Morgan moved volunteer orientation to Sunday afternoon.',
  'The espresso machine has a personality again; lines are shorter.',
  'Someone donated a folding table for critique night.',
  'Rain date for the hike is posted if this storm keeps up.',
  'Open mic added a five-minute poetry lightning round.',
  'Lost-and-found has a scarf that looks like Quinn’s.',
  'Wi‑Fi password rotated—check the chalkboard.',
  'Potluck sign-up needs one more salad.',
  'The gallery swapped in new student work by the windows.',
  'Bus schedule changed; last run is earlier tonight.',
]

export const RESPOND_TO_EXPRESS = [
  'That means a lot—thank you.',
  'I needed to hear that today.',
  'You are welcome. Seriously.',
  'Right back at you.',
]