/**
 * Month-by-month milestone guide copy, months 7–12.
 * See milestoneMonthsEarly.js for the sources and the shape.
 */

/** @type {Record<number, import('./milestoneGuides.js').MonthCopy>} */
const LATE_MONTHS = {
  7: {
    description:
      'What most 7-month-old babies do: rolling both ways, sitting with less support, babbling, and responding to their name — plus solids, sleep and play ideas.',
    intro:
      'Most **7-month-old** babies roll both ways, sit with less and less support, rake toys toward them, babble strings like “ba-ba-ba” and turn when they hear their name. Many are getting ready to crawl. Month seven sits between the six- and nine-month checklists, so the spread is wide — some babies already crawl, others prefer to sit and watch.',
    motor: {
      paragraphs: [
        'Rolling in both directions is now a way of getting around, and many babies pivot on the tummy or creep backwards before they ever go forwards. Sitting is steadier: lots of babies sit alone for a short while, freeing the hands to play, though they still topple when they reach too far.',
        'Some babies get up on hands and knees and rock, which often comes just before crawling. Others commando-crawl on the tummy, bottom-shuffle, or skip crawling altogether — all can be normal. Hands are busier too: babies rake small things toward them with the whole hand, shake, bang and drop toys to see what happens.',
      ],
      list: [
        'Rolls in both directions',
        'Sits briefly without support, using hands to play',
        'Gets onto hands and knees and may rock',
        'Rakes small objects toward them with the whole hand',
      ],
    },
    social: {
      paragraphs: [
        'Attachment is stronger and more visible. Babies reach for their favourite people, may cry when a parent leaves the room, and are more cautious with new faces. They enjoy games with a predictable surprise, and they read your face to work out whether something new is safe.',
      ],
      list: [
        'Shows clear preference for familiar caregivers',
        'Enjoys peek-a-boo and other repeated games',
        'Looks at your face to check how to react',
      ],
    },
    communication: {
      paragraphs: [
        'Babble becomes longer and more varied, with repeated syllables like “ba-ba-ba” and “da-da-da” and a sing-song tone that sounds like talking. Most babies respond to their name by looking or turning. Object permanence is starting: a baby may look for a toy that drops out of sight, which is why hiding games suddenly become fun.',
      ],
      list: [
        'Babbles chains of sounds like “ba-ba-ba”',
        'Responds to their own name',
        'Looks for a toy that falls out of sight',
      ],
    },
    sleep: [
      'Many 7-month-olds settle into **two or three** naps and longer nights, but separation awareness can bring new protests at bedtime. A familiar routine, a short goodbye and a calm return if they cry help them learn that you come back.',
      'Babies who can sit or get to hands and knees may do it in the cot at night. Lower the mattress if your cot allows it, keep the cot clear, and keep laying baby down on their back.',
    ],
    feeding: [
      'Solids are now a daily practice, usually **two** meals building toward three, with breast milk or formula still the main nutrition. Offer a variety of soft, mashed and finely chopped textures — mashed dal and rice, curd, vegetable mash, soft fruit — and let baby try to feed themselves with fingers.',
      'Keep including iron-rich foods such as lentils, green leafy vegetables, egg and, if your family eats them, well-cooked meat or fish. Water can be offered in small sips from an open cup with meals. No salt, sugar or honey yet.',
    ],
    visits: [
      'If your baby had a first **influenza** dose at six months, the second is usually due about **four weeks** later, which often falls in month seven. Some clinics give **typhoid conjugate vaccine** in this window too. Check the Vaccination tracker for anything due or overdue.',
    ],
    play: {
      paragraphs: [
        'Give your baby room and reasons to move. A toy just out of reach on the floor invites rolling, pivoting and early crawling. Hiding games build memory, and filling and emptying a container is a favourite activity.',
      ],
      list: [
        'Hiding a toy under a cloth while they watch',
        'A box or steel bowl to fill and empty',
        'Floor time with a favourite toy just out of reach',
        'Action songs and rhymes with clapping',
      ],
    },
    safety: [
      'Get down to baby’s height and look for what they can reach: cords, sockets, plants, medicines, small objects. Fit gates at stairs, secure furniture that could tip, and keep floor-level cupboards closed.',
    ],
    doctor:
      'Mention it to your pediatrician if, around seven months, your baby does not roll in either direction, cannot sit even with help, does not respond to sounds or to their name, does not babble, shows no interest in games like peek-a-boo, or cannot get objects to the mouth.',
  },

  8: {
    description:
      'What most 8-month-old babies do: sitting alone, starting to crawl, passing toys, stranger wariness and babbling — plus solids, sleep and safety.',
    intro:
      'Most **8-month-old** babies sit without support, pass toys between their hands, babble with lots of different sounds and look around for a toy that has been hidden. Many crawl or are close to it, and many become wary of strangers. These 8-month-old milestones are a typical window: crawling in particular varies a lot, and some healthy babies never crawl at all.',
    motor: {
      paragraphs: [
        'Independent sitting is usually secure by **eight months**, and many babies can get into sitting from lying down. Crawling often starts now — on hands and knees, on the tummy, or with a one-legged scoot. Some babies pull up to kneeling or standing on furniture already, while others will go straight from sitting to cruising later on.',
        'Hand skills keep refining. Babies move toys from hand to hand easily, bang two objects together and start to use the thumb and fingers rather than the whole palm. Picking up small pieces of food is good practice, under supervision.',
      ],
      list: [
        'Sits without support',
        'May crawl, creep or scoot to get around',
        'Moves things from one hand to the other',
        'Bangs two things together',
      ],
    },
    social: {
      paragraphs: [
        'Stranger wariness and separation protest often peak around now. A baby who was happy with anyone may cling to you and cry when you leave the room. That is a sign of healthy attachment. Give new people time to warm up, and keep goodbyes short and kind.',
      ],
      list: [
        'May be shy, clingy or fearful around strangers',
        'Shows several facial expressions: happy, sad, angry, surprised',
        'Reacts when you leave',
      ],
    },
    communication: {
      paragraphs: [
        'Babbling now includes many different sounds — “mamamama”, “babababa”, “dadada” — usually without meaning yet. Babies understand more than they can say: many look when you name a familiar person or object. Gestures begin, such as reaching up to be picked up.',
      ],
      list: [
        'Makes many different sounds like “mamama” and “bababa”',
        'Lifts arms up to be picked up',
        'Looks for objects when dropped out of sight',
      ],
    },
    sleep: [
      'Most 8-month-olds take **two** naps. Sleep can wobble with separation anxiety, crawling practice and teething, and some babies wake to practise sitting or pulling up. Consistent routines and plenty of daytime practice of new skills often help nights settle again.',
      'A comfort object is not recommended in the cot before about **one year** under most safe sleep advice; a familiar sleeping bag and the same bedtime songs can do a similar job.',
    ],
    feeding: [
      'Most babies eat **two to three** meals a day plus milk feeds. Move on from smooth purées to mashed, lumpy and soft finger foods: soft idli pieces, steamed carrot sticks, ripe banana, paneer, roti soaked in dal. Learning to handle lumps now makes later eating easier.',
      'Always seat baby upright and stay with them while they eat. Gagging is common and protective; choking is silent. Avoid whole nuts, whole grapes, popcorn and hard raw vegetables.',
    ],
    visits: [
      'There is often no routine visit in month eight, but it may be the last window for **typhoid conjugate vaccine** before the **nine-month** visit, depending on your clinic. Check the Vaccination tracker so nothing is missed before MMR at nine months.',
    ],
    play: {
      paragraphs: [
        'Make the floor interesting and safe. Cushions to climb over, a tunnel made of chairs and a sheet, and toys spread across the room encourage crawling. Simple cause-and-effect toys — things that rattle, roll or pop up — reward experimenting.',
      ],
      list: [
        'An obstacle path of cushions to crawl over',
        'Rolling a ball back and forth',
        'Hiding a toy under one of two cups',
        'Naming body parts during bath time',
      ],
    },
    safety: [
      'A crawling baby reaches new dangers every day. Keep floors clear of small objects, block stairs, keep cleaning products and medicines locked away, and never leave baby alone near water — even a bucket.',
    ],
    doctor:
      'Talk to your pediatrician if, around eight months, your baby cannot sit with a little help, does not bear any weight on the legs when held, does not babble, does not respond to their name, does not look where you point, or seems to have lost skills they had before.',
  },

  9: {
    description:
      'What most 9-month-old babies do: sitting up alone, crawling, pulling to stand, babbling “mamama” and peek-a-boo — plus solids, sleep and vaccines.',
    intro:
      'Most **9-month-old** babies get into sitting by themselves, sit without support, move things from hand to hand, look for things that drop out of sight and babble sounds like “mamamama”. Many crawl and pull up to stand. These are the 9-month milestones on the CDC and AAP checklists, and nine months is a common screening point at well-baby visits.',
    motor: {
      paragraphs: [
        'By **nine months**, most babies get themselves into a sitting position and sit steadily without help. Many crawl well, and many pull up to stand holding furniture — then discover they do not yet know how to get back down. Expect some bumps and calls for rescue.',
        'Fingers are becoming precise. Babies rake food toward them and many are beginning a pincer grasp — picking up a small piece between thumb and fingers. They poke with one finger, bang objects together and drop things on purpose to watch them fall.',
      ],
      list: [
        'Gets to a sitting position by themselves',
        'Sits without support',
        'Moves things from one hand to the other',
        'Uses fingers to rake food toward themselves',
        'Many crawl and pull up to stand',
      ],
    },
    social: {
      paragraphs: [
        'Social life is rich. Babies show many facial expressions, may be shy or clingy with strangers, react when you leave, and smile or laugh at peek-a-boo. They watch what you look at and look at it too — the start of shared attention, an important building block for language.',
      ],
      list: [
        'Is shy, clingy or fearful around strangers',
        'Shows several facial expressions',
        'Looks when you call their name',
        'Reacts when you leave and smiles at peek-a-boo',
      ],
    },
    communication: {
      paragraphs: [
        'Babble sounds more like speech: long chains of syllables, changes in tone, “mamamama” and “babababa”. Babies lift their arms to be picked up and look for things they watched you hide. Many understand simple words like “no” from your tone and may look at a named person or pet.',
      ],
      list: [
        'Makes different sounds like “mamamama” and “babababa”',
        'Lifts arms up to be picked up',
        'Looks for objects when dropped out of sight',
        'Bangs two things together',
      ],
    },
    sleep: [
      'Two naps a day is typical, and many babies sleep for longer at night, though separation anxiety and standing in the cot can bring new wakings. Keep the cot mattress at its lowest setting once baby pulls to stand.',
      'If baby stands in the cot and cries, help them practise sitting down during the day — bending the knees while holding a rail — so they can do it themselves at night.',
    ],
    feeding: [
      'Most babies now eat **three** meals and may have a snack, with breast milk or formula still important. Offer the family’s food in safe forms: soft chopped vegetables, rice with dal, soft roti, egg, curd. Finger foods let babies practise the pincer grasp; a spoon of their own lets them try feeding.',
      'Offer water from an open or straw cup with meals. Keep avoiding salt, sugar, honey and choking hazards. If feeding is a battle, keep meals short and relaxed — appetite varies day to day.',
    ],
    visits: [
      'The **nine-month** visit in India usually brings the first dose of **MMR** on the **IAP** schedule, or **MR** on the government **UIP** schedule, which may also include **vitamin A**, a **PCV** booster and, in some districts, **JE** vaccine. Many clinics also do a developmental check at this visit — bring your questions about crawling, babbling and sleep.',
    ],
    play: {
      paragraphs: [
        'Play that builds language and problem-solving works best now. Hide toys, build towers for baby to knock down, and point at things while naming them. Let baby practise standing by holding a sturdy sofa or low table.',
      ],
      list: [
        'Peek-a-boo and hide-and-find under cups',
        'Stacking cups or blocks to knock down',
        'Pointing and naming on walks',
        'Pat-a-cake and clapping rhymes',
      ],
    },
    safety: [
      'Babies who pull up will grab anything — tablecloths, shelves, the TV. Anchor furniture to the wall, move hot drinks and heavy objects back from edges, and keep doors to bathrooms and kitchens closed.',
    ],
    doctor:
      'Talk to your pediatrician if, by around nine months, your baby does not bear weight on the legs with support, does not sit with help, does not babble, does not play back-and-forth games, does not respond to their name, does not seem to recognise familiar people, does not look where you point, or does not pass toys from one hand to the other.',
  },

  10: {
    description:
      'What most 10-month-old babies do: crawling, pulling up, cruising along furniture, pointing and waving — plus finger foods, sleep and play ideas.',
    intro:
      'Most **10-month-old** babies crawl well, pull up to stand, and many cruise along furniture. They pick up small things with thumb and finger, wave bye-bye or clap, and babble with the rhythm of real speech — some say “mama” or “dada”. Month ten falls between the nine- and twelve-month checklists, so a few weeks either way is very common.',
    motor: {
      paragraphs: [
        'Mobility is the story of month ten. Crawling is usually quick and confident, and many babies pull to stand and then side-step along the sofa — cruising. Some stand alone for a second when they forget to hold on. Sitting down from standing becomes smoother with practice.',
        'The pincer grasp is getting precise: picking up a small piece of food between thumb and forefinger, poking holes, turning pages of a board book. Babies put things into containers and take them out again, endlessly.',
      ],
      list: [
        'Crawls and pulls up to stand',
        'May cruise along furniture while holding on',
        'Picks up small things between thumb and finger',
        'Puts things into a container and takes them out',
      ],
    },
    social: {
      paragraphs: [
        'Babies are becoming little social partners: they offer you a toy (and want it back), copy what you do, and test what happens when they drop food from the high chair. Separation anxiety may still be strong. Clear, calm routines help.',
      ],
      list: [
        'Copies gestures like clapping and waving',
        'Hands you a toy as part of a game',
        'Has strong preferences for people and toys',
      ],
    },
    communication: {
      paragraphs: [
        'Understanding grows faster than speech. Many 10-month-olds understand “no”, recognise names of familiar people and things, and may follow a simple request with a gesture (“give it to me”). Babble has the ups and downs of conversation. Some babies say “mama” or “dada” — not always to the right person yet.',
      ],
      list: [
        'Waves bye-bye or claps',
        'Understands “no” and simple words with gestures',
        'Babbles with tone like real speech; may say “mama” or “dada”',
      ],
    },
    sleep: [
      'Most 10-month-olds still take **two** naps and sleep longer at night, but standing and cruising can disrupt sleep for a while. Practise sitting down from standing in the day, keep bedtime calm and predictable, and avoid starting new habits you do not want to keep.',
    ],
    feeding: [
      'Babies now eat three meals and one or two snacks, mostly the same foods as the family, mashed or chopped soft. Self-feeding is messy and important. Let baby use fingers and a spoon, and offer the cup at every meal.',
      'Breast milk or formula still provides much of the nutrition. Keep offering iron-rich and varied foods, and avoid choking hazards, salt, sugar and honey until after the first birthday.',
    ],
    visits: [
      'Month ten usually has no routine vaccines in India. If the nine-month **MMR** or **MR** dose was missed or delayed, catch up now. The next round on the **IAP** schedule is at **twelve months**, starting with **hepatitis A**.',
    ],
    play: {
      paragraphs: [
        'Encourage cruising with toys placed along the sofa, give containers to fill and empty, and read books with flaps. Copying games — you clap, they clap — build both social and language skills.',
      ],
      list: [
        'A row of toys along the sofa to cruise toward',
        'Posting games: dropping blocks into a box',
        'Lift-the-flap board books',
        'Singing with actions, such as “Twinkle Twinkle” hand movements',
      ],
    },
    safety: [
      'Cruisers reach tabletops and handles. Turn pot handles inward, keep hot food back from edges, use window guards, and keep small batteries and magnets well out of reach — they are especially dangerous if swallowed.',
    ],
    doctor:
      'Mention it to your pediatrician if, around ten months, your baby does not crawl or move around in any way, cannot stand when supported, does not babble or use any gestures like waving or pointing, does not respond to their name, or does not seem interested in people.',
  },

  11: {
    description:
      'What most 11-month-old babies do: cruising, standing for a moment, waving, first words and pincer grasp — plus feeding, sleep and play ideas.',
    intro:
      'Most **11-month-old** babies pull up and cruise along furniture, and some stand alone for a few seconds or take a first step. They use a neat pincer grasp, wave and clap, understand simple words like “no”, and many say “mama” or “dada”. The month before the first birthday is full of change — and full of variation between babies.',
    motor: {
      paragraphs: [
        'Most babies cruise confidently now, moving along furniture and between pieces that are close together. Some let go and stand alone briefly, and a few take first independent steps. Many walk holding both your hands. Plenty of healthy babies do not walk alone until **twelve to fifteen months**, or later.',
        'Hands are skilful: babies pick up tiny pieces of food, put objects into containers, stack one block on another and try to use a spoon. Climbing begins too — onto sofas, steps and anything else they can reach.',
      ],
      list: [
        'Cruises along furniture',
        'Some stand alone for a few seconds',
        'Uses a pincer grasp to pick up small things',
        'Puts objects into containers',
      ],
    },
    social: {
      paragraphs: [
        'Babies love an audience and repeat anything that gets a laugh. They play simple games like pat-a-cake and peek-a-boo, offer toys and copy what they see you do — sweeping, talking on the phone, stirring a pot.',
      ],
      list: [
        'Plays games like pat-a-cake',
        'Copies everyday actions they see',
        'Shows a clear sense of fun and of protest',
      ],
    },
    communication: {
      paragraphs: [
        'Many babies say “mama” or “dada” and may use one or two other word-like sounds consistently for something — a “ba” for ball, for example. They understand much more, follow simple instructions with a gesture and may point to show you something. Pointing is an important step: it means “look at this with me”.',
      ],
      list: [
        'May say “mama” or “dada” or another special name',
        'Understands “no” and simple requests with gestures',
        'Begins to point at things they want or find interesting',
      ],
    },
    sleep: [
      'Two naps are still typical, though a few babies start to resist the second one. Bedtime battles may appear as independence grows. A steady routine — dinner, wash, story, song, cot — and consistent responses at night tend to work better than changing tactics.',
    ],
    feeding: [
      'Babies eat most family foods now, in soft bite-sized pieces. Offer three meals and two snacks, keep offering water in a cup, and continue breast milk or formula. Plan to discuss moving to cow’s milk and stopping bottles at the one-year visit.',
      'Iron and variety matter: lentils, eggs, leafy greens, fruit, whole grains and, for families who eat them, meat and fish. Keep avoiding salt, sugar, honey and choking hazards for one more month.',
    ],
    visits: [
      'There are usually no routine vaccines at eleven months in India. It is a good time to check the Vaccination tracker for anything missed and to note questions for the **twelve-month** visit — walking, words, feeding and teeth.',
    ],
    play: {
      paragraphs: [
        'Give lots of chances to stand, cruise and walk with support: a sturdy push toy, your hands, a stable low table. Read and name pictures every day, and pause to let baby point or babble an answer.',
      ],
      list: [
        'Walking holding both your hands',
        'A stable push-along toy or chair to push',
        'Simple stacking with two or three blocks',
        'Picture books: “Where is the cat?” and waiting for a point',
      ],
    },
    safety: [
      'Climbers reach windows, shelves and stairs. Use stair gates top and bottom, keep chairs away from windows and balconies, and secure bookshelves and TV units to the wall.',
    ],
    doctor:
      'Talk to your pediatrician if, around eleven months, your baby does not pull up to stand, does not use gestures like waving or pointing, does not babble with different sounds, does not respond to their name, or does not seem to understand simple words.',
  },

  12: {
    description:
      'What most 12-month-old babies do: pulling up, cruising, first steps, waving, “mama” and “dada” and pincer grasp — plus feeding, sleep and vaccines.',
    intro:
      'Most **12-month-old** babies pull up to stand, walk holding on to furniture, pick things up between thumb and pointer finger, wave bye-bye and call a parent “mama”, “dada” or another special name. Many take first steps alone around now, and many do not until a few months later. These are the 12-month milestones on the CDC and AAP checklists.',
    motor: {
      paragraphs: [
        'At **one year**, most babies pull up to stand and walk holding on to furniture. Many stand alone, and a good number take their first independent steps — but walking alone anywhere between about **nine and eighteen months** can be normal. Babies who bottom-shuffle often walk later.',
        'Fine motor skills are precise: the pincer grasp picks up crumbs, babies put things into a container, take them out, turn chunky pages and drink from an open cup when you hold it. Many start scribbling if given a crayon.',
      ],
      list: [
        'Pulls up to stand',
        'Walks holding on to furniture',
        'Picks things up between thumb and pointer finger',
        'Drinks from a cup without a lid, as you hold it',
        'Puts something into a container',
      ],
    },
    social: {
      paragraphs: [
        'One-year-olds are social and opinionated. They play games like pat-a-cake, show you things, may be shy with new people and have clear favourites. They test limits and watch your reaction closely.',
      ],
      list: [
        'Plays games with you, like pat-a-cake',
        'Shows you objects they like',
        'May still be wary of strangers',
      ],
    },
    communication: {
      paragraphs: [
        'Most babies wave bye-bye, call a parent “mama”, “dada” or a special name, and understand “no” — pausing or stopping briefly when you say it. Many have one or two other words. They look for things they saw you hide and follow simple directions, especially with a gesture.',
      ],
      list: [
        'Waves bye-bye',
        'Calls a parent “mama”, “dada” or another special name',
        'Understands “no”',
        'Looks for things they see you hide',
      ],
    },
    sleep: [
      'Most one-year-olds sleep **eleven to fourteen** hours in 24, usually with **two** naps, though some start moving to one. A light blanket or comfort object is generally considered safe after the first birthday — check with your pediatrician if unsure.',
      'Big milestones, a birthday party and travel can all disturb sleep. Keep routines as steady as you can and return to them quickly afterwards.',
    ],
    feeding: [
      'From **one year**, babies eat family meals: three meals and two snacks, with a little salt only as part of normal home cooking. Honey is now allowed. Many pediatricians suggest whole cow’s milk as a drink from twelve months, alongside continued breastfeeding if you choose — ask what suits your child.',
      'Avoid choking hazards like whole nuts, whole grapes, hard sweets and popcorn for some time yet. Offer drinks in an open or straw cup, and talk to your doctor about moving off the bottle.',
    ],
    visits: [
      'The **twelve-month** visit in India commonly includes the first dose of **hepatitis A** on the **IAP** schedule, and the **fifteen-month** visit usually brings the second **MMR**, **varicella** and a **PCV** booster. UIP schedules include doses at **sixteen to twenty-four** months. It is also a natural point for a developmental check — bring your notes on walking, words and eating.',
    ],
    play: {
      paragraphs: [
        'Let your one-year-old explore safely: push toys, balls, simple shape sorters, crayons and big paper. Read daily and name everything. Copying games — pretend to drink from a cup, talk on a toy phone — are the beginning of pretend play.',
      ],
      list: [
        'Push toys and walking with your hands',
        'Shape sorters and simple stacking toys',
        'Pretend play with cups, spoons and dolls',
        'Naming pictures in books and waiting for a point',
      ],
    },
    safety: [
      'New walkers fall a lot, so pad sharp corners, use gates and keep floors clear. Car seats should stay rear-facing for as long as your seat allows. Keep medicines, cleaning products and button batteries locked away.',
    ],
    doctor:
      'Talk to your pediatrician if, around twelve months, your baby does not crawl, cannot stand when supported, does not search for things they see you hide, says no single words like “mama” or “dada”, does not use gestures like waving or shaking the head, does not point to things, or loses skills they once had.',
  },
};

export default LATE_MONTHS;
