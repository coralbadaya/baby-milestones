/**
 * Month-by-month milestone guide copy, months 1, 2, 4, 5 and 6.
 * Month 3 is hand-written in guidesBase.js; months 7–12 are in milestoneMonthsLate.js.
 * Built into guides by milestoneGuides.js. Educational only: ranges, not deadlines.
 * Windows follow the CDC/AAP "Learn the Signs. Act Early." checklists (2022) and
 * the IAP/UIP schedules for India; wording is hedged on purpose.
 */

/** @type {Record<number, import('./milestoneGuides.js').MonthCopy>} */
const EARLY_MONTHS = {
  1: {
    description:
      'What most 1-month-old babies do: brief head lifts, watching faces, startling and settling to your voice — plus sleep, feeding and when to call a doctor.',
    intro:
      'Most **1-month-old** babies are still settling into the world: they lift their head for a moment during tummy time, study faces held close, startle at sudden noises and calm to a voice they know. Feeding and sleep fill most of the day. These 1-month-old milestones describe a typical window, not a test — a baby who does things in their own order is usually still on track.',
    motor: {
      paragraphs: [
        'At **four weeks**, movement is still dominated by newborn reflexes. Arms and legs jerk and kick, fists are mostly closed, and the startle (Moro) reflex flings the arms out at a loud sound or a sudden drop. The grasp reflex means a finger placed in the palm gets gripped hard. None of this is deliberate yet, and it does not need to be.',
        'Head control is the main physical project this month. On tummy time — on the floor or on your chest — many babies lift the head for a second or two and turn it to one side. When held upright the head still wobbles, so keep a hand behind the neck. Short, frequent sessions while baby is awake and watched build the neck and shoulder strength that every later skill depends on.',
      ],
      list: [
        'Lifts the head briefly during tummy time and turns it to the side',
        'Moves arms and legs in jerky, equal movements on both sides',
        'Keeps hands mostly in fists; grips a finger placed in the palm',
        'Startles at loud sounds or sudden movement (Moro reflex)',
      ],
    },
    social: {
      paragraphs: [
        'Your baby already prefers people to objects. Faces held about **8–12 inches** away — roughly the distance from breast or bottle to your eyes — hold attention best. Many babies calm when picked up, rocked or spoken to, and the sound of a familiar voice can settle crying for a moment. Real social smiles usually come a little later, around **six to eight weeks**; the early grins in sleep are reflexes.',
      ],
      list: [
        'Looks at faces held close, especially during feeds',
        'Calms, at least briefly, when picked up or spoken to',
        'Recognises the voice and smell of the people who care for them',
      ],
    },
    communication: {
      paragraphs: [
        'Crying is the main language this month, and it already varies: hunger, tiredness and discomfort can sound different once you have heard them a few times. Small throaty sounds appear between cries. Vision is blurry beyond arm’s length, so high-contrast patterns and your face do more than a brightly coloured toy across the room. Hearing is fully working — most babies quiet, turn or startle in response to sound.',
      ],
      list: [
        'Cries in different ways for different needs',
        'Makes small throaty or grunting sounds',
        'Reacts to loud sounds by startling, blinking or going still',
        'Briefly follows a face moving slowly in front of them',
      ],
    },
    sleep: [
      'A 1-month-old sleeps in short stretches across day and night — often **two to four hours** at a time — and has no real day–night rhythm yet. Long naps followed by a wide-awake evening are typical. Daylight and normal household noise in the day, and dim, quiet, boring night feeds, help the body clock develop over the coming weeks.',
      'Safe sleep matters more than any schedule: baby on their **back**, on a firm, flat surface, with no pillows, bumpers, toys or loose blankets, in a smoke-free room — ideally in your room for the first months. Swaddling, if you use it, stops once baby shows signs of trying to roll.',
    ],
    feeding: [
      'Milk is the whole diet: breast milk, infant formula or both, on demand. Many babies feed **8–12 times** in 24 hours, and evening cluster feeding is common. No water, gripe water, honey or ghutti is needed — for a baby this young they can upset feeding or be unsafe.',
      'The best signs that feeding is going well are steady weight gain at check-ups and plenty of wet nappies — often **six or more** a day once milk is established. If feeds are painful, baby is very sleepy at the breast or nappies drop off, contact your pediatrician or a lactation consultant rather than waiting.',
    ],
    visits: [
      'In India, most babies receive **BCG**, **OPV-0** and the **hepatitis B** birth dose before leaving hospital. The next round on the **IAP** and **UIP** schedules is at **six weeks** — so the end of month one is a good time to note questions about weight, feeding, jaundice and sleep for that visit. Your clinic’s schedule is the one to follow.',
    ],
    play: {
      paragraphs: [
        'Play at one month is mostly closeness. Talk and sing through feeds and nappy changes, hold your face near theirs and pause so they can watch you. Tummy time can be as short as **one to three minutes**, a few times a day — on your chest counts.',
      ],
      list: [
        'Tummy-to-chest time while you recline',
        'Narrating care routines in the language you speak at home',
        'Black-and-white pictures or your face at 8–12 inches',
        'Skin-to-skin contact and gentle rocking',
      ],
    },
    safety: [
      'Never shake a baby — if crying is overwhelming, put baby down safely on their back and step away for a few minutes. Keep a hand on baby on any raised surface, use a rear-facing car seat for every trip, and test bath water with your elbow.',
    ],
    doctor:
      'Talk to your pediatrician if, around one month, your baby feeds poorly or tires quickly at feeds, rarely seems to react to loud sounds, does not look at faces at all, seems very stiff or very floppy, or has yellow skin or eyes that is spreading or lasting beyond the first two weeks.',
  },

  2: {
    description:
      'What most 2-month-old babies do: first social smiles, cooing, holding the head up on tummy time and watching you move — plus sleep, feeding and vaccines.',
    intro:
      'Most **2-month-old** babies smile back when you smile or talk, coo and gurgle, hold their head up during tummy time and watch you as you move around the room. These are the 2-month milestones on the CDC and AAP checklists. Development is a range, so think in weeks, not days — and bring anything that worries you to the two-month visit.',
    motor: {
      paragraphs: [
        'Neck and shoulder strength is growing fast. On tummy time many babies now hold the head up for a few seconds and may push up a little on the forearms. When held upright the head still bobs, but less. Arm and leg movements look smoother and more even, and hands open for longer stretches instead of staying in tight fists.',
        'Some babies start to bring hands toward the mouth and to swipe at something dangling, though grabbing on purpose comes later. If your baby seems to move one side much more than the other, or always turns the head the same way, mention it at the check-up — it is often easy to help with early.',
      ],
      list: [
        'Holds the head up during tummy time',
        'Moves both arms and both legs',
        'Opens the hands briefly',
        'May begin to bring hands toward the mouth',
      ],
    },
    social: {
      paragraphs: [
        'The social smile is the headline of month two. Somewhere between **six and eight weeks**, most babies start smiling in response to your face and voice, and it changes how the long days feel. Babies now seem happy to see the people they know, calm more readily when spoken to or picked up, and look at your face for longer.',
      ],
      list: [
        'Smiles when you talk to or smile at them',
        'Seems happy to see you when you walk up',
        'Calms down when spoken to or picked up',
        'Looks at your face',
      ],
    },
    communication: {
      paragraphs: [
        'Cooing arrives — soft “ooh” and “aah” vowel sounds, often in reply when you talk. Eyes now follow you as you move, and a toy held in front of them can keep attention for several seconds. Most babies react to loud sounds and turn toward familiar voices. Pause after you speak: that gap is where your baby learns to take a turn.',
      ],
      list: [
        'Makes sounds other than crying, such as cooing',
        'Reacts to loud sounds',
        'Watches you as you move',
        'Looks at a toy for several seconds',
      ],
    },
    sleep: [
      'Sleep is still in short blocks, but a pattern may begin to show: a slightly longer stretch at night and wakeful, social windows in the day. Many babies can only stay happily awake for **an hour or so** before they need to sleep again; yawning, staring away and fussing are cues to start winding down.',
      'Safe sleep stays the same — back to sleep, firm flat surface, nothing loose in the cot. Some families are told to start “sleep training” now; most pediatric guidance waits until later, and night feeds are still normal and needed at two months.',
    ],
    feeding: [
      'Milk remains the whole diet. Feeds may get quicker and a little further apart as babies become more efficient, and growth spurts — often around **six weeks** — bring a few days of near-constant feeding. Follow hunger cues (rooting, hands to mouth) rather than a clock.',
      'Spitting up small amounts after feeds is common and usually harmless if baby is gaining weight. Forceful vomiting, blood, green vomit, refusing feeds or fewer wet nappies need a call to your doctor.',
    ],
    visits: [
      'In India the **six-week** and **ten-week** doses fall in this month. On the **IAP** schedule they usually include **DTP**, **IPV**, **Hib**, **hepatitis B**, **rotavirus** and **PCV**; the government **UIP** gives a pentavalent vaccine with **OPV**, **fractional IPV**, **rotavirus** and **PCV**. Your pediatrician decides the exact list — log each dose in the Vaccination tracker so the next date is not missed.',
    ],
    play: {
      paragraphs: [
        'Face-to-face time is the best toy. Hold baby where they can see you, talk in a sing-song voice, copy their coos and wait for a reply. Keep tummy time short and frequent, building toward a few minutes at a time.',
      ],
      list: [
        'Copying your baby’s coos back to them',
        'Tummy time with your face at floor level',
        'Slowly moving a rattle or your face from side to side',
        'Short walks to look at trees, lights and windows',
      ],
    },
    safety: [
      'Babies can wriggle off beds and sofas earlier than you expect, so change nappies on the floor or keep a hand on baby. Keep hot drinks away while holding baby, and never prop a bottle to feed.',
    ],
    doctor:
      'Mention it to your pediatrician if, by around two months, your baby does not respond to loud sounds, does not watch things as they move, does not smile at people, does not bring hands to the mouth, or cannot hold the head up when pushing up on the tummy. Any loss of skills a baby already had is always worth raising.',
  },

  4: {
    description:
      'What most 4-month-old babies do: laughing, holding the head steady, reaching for toys and pushing up on the arms — plus sleep, feeding and vaccines.',
    intro:
      'Most **4-month-old** babies hold their head steady without support, chuckle and smile on their own to get your attention, swing at toys and push up onto their forearms during tummy time. Some roll from tummy to back. These 4-month-old milestones follow the CDC and AAP checklists — they describe what most babies do, and a few weeks either side is common.',
    motor: {
      paragraphs: [
        'By **four months**, head control is usually steady when baby is held upright, and tummy time looks stronger: many push up on the forearms or elbows and look around. Some babies roll from tummy to back — often by accident at first — while rolling the other way usually comes a little later.',
        'Hands become tools. Most babies hold a toy you put in their hand, bring it to the mouth, and swing an arm at a dangling toy to hit it. They study their own hands with real interest. When held standing, many push down through the legs. Floor time on a safe mat gives far more practice than time in a bouncer or seat.',
      ],
      list: [
        'Holds the head steady without support when held',
        'Pushes up onto elbows or forearms during tummy time',
        'Holds a toy put in the hand; swings an arm at toys',
        'Brings hands to the mouth',
        'May roll from tummy to back',
      ],
    },
    social: {
      paragraphs: [
        'Smiles now come on baby’s own terms — to start a conversation, not just to answer one. Most babies chuckle or laugh when you play, and they look at you, move or make sounds to get your attention. Many have clear favourites and may protest when play stops.',
      ],
      list: [
        'Smiles on their own to get your attention',
        'Chuckles when you try to make them laugh',
        'Looks at you, moves or makes sounds to get or keep your attention',
      ],
    },
    communication: {
      paragraphs: [
        'Babies now make sounds back when you talk — “ooh”, “aah” and squeals — and turn the head toward your voice. When hungry they may open the mouth on seeing breast or bottle. Eyes track a moving toy smoothly and colours are clearer, so brighter toys start to compete with black-and-white ones.',
      ],
      list: [
        'Makes sounds like “oooo” and “aahh” back to you',
        'Turns the head toward the sound of your voice',
        'Opens the mouth when they see breast or bottle, if hungry',
        'Looks at their hands with interest',
      ],
    },
    sleep: [
      'Around **three to four months** many families notice sleep getting worse before it gets better. Babies are more aware of the world, sleep cycles mature and naps shift — often settling into **three or four** naps a day. It is a phase, not a failure, and it usually eases within a few weeks.',
      'Once a baby starts trying to roll, stop swaddling and use a sleeping bag or light clothing instead. If baby rolls onto their tummy in sleep and can roll back, you do not need to keep turning them, but always lay them down on their back.',
    ],
    feeding: [
      'Milk is still all your baby needs. Many 4-month-olds become distracted feeders, pulling off to look at every noise; a quiet, dim room can help. Interest in your food is common now but is not a sign to start solids — the **WHO** and **IAP** advise exclusive milk feeding until around **six months**.',
      'Drooling and chewing on hands is mostly normal development rather than teeth, although a few babies get a first tooth early. Rubbing gums or offering a clean, cool teething ring is enough; avoid numbing gels unless your doctor suggests one.',
    ],
    visits: [
      'The **fourteen-week** doses in India — the third round of **DTP**, **IPV**, **Hib**, **hepatitis B**, **rotavirus** (depending on brand) and **PCV**, or their UIP equivalents — usually fall at the start of this month. After that there is often a gap until the **six-month** visit. Use any check-up to ask about rolling, reaching and feeding, not only the injections.',
    ],
    play: {
      paragraphs: [
        'Now play can be two-way. Lay toys just out of reach during tummy time, play gentle tickle and peek-a-boo games, and let baby feel different textures — soft cloth, a wooden spoon, a crinkly toy. One or two toys at a time hold attention better than a crowded play gym.',
      ],
      list: [
        'A toy just out of reach to swipe at or wriggle toward',
        'Laughing games: raspberries on the tummy, “I’m going to get you”',
        'Supported sitting in your lap facing the room',
        'Looking in a baby-safe mirror together',
      ],
    },
    safety: [
      'Rolling starts without warning, so never leave baby alone on a bed, sofa or changing table. Everything goes into the mouth now: keep small objects, coins, button batteries and plastic bags out of reach, and check toys for loose parts.',
    ],
    doctor:
      'Talk to your pediatrician if, by around four months, your baby does not watch things as they move, does not smile at people, cannot hold the head steady, does not coo or make sounds, does not bring things to the mouth, or does not push down with the legs when the feet are on a firm surface.',
  },

  5: {
    description:
      'What most 5-month-old babies do: rolling, grabbing and passing toys hand to hand, laughing and blowing raspberries — plus sleep, feeding and play ideas.',
    intro:
      'Most **5-month-old** babies reach for and grab toys, pass them from hand to hand, roll from tummy to back, laugh, and blow raspberries. Many bear weight on their legs when held standing and recognise familiar people from across the room. This is the in-between month before the six-month checklist, so expect a wide spread: some babies are already rolling both ways, others are just starting.',
    motor: {
      paragraphs: [
        'Reaching becomes accurate at **five months**. Instead of swiping, most babies now reach with one or both hands, grab the toy and bring it to the mouth. Passing a toy from one hand to the other is a new trick for many. On the tummy, babies push up higher — some on straight arms — and may pivot in a circle to reach something.',
        'Rolling usually goes tummy to back first; back to tummy often follows within weeks. Sitting is still supported: in your lap or a pillow nest, many babies hold the trunk steady with a little help and lean forward on their hands. Held standing, they love to bounce. Wriggling on the floor is the best practice for all of this.',
      ],
      list: [
        'Reaches for and grabs a toy with one or both hands',
        'Passes toys from one hand to the other',
        'Rolls from tummy to back; may start rolling back to tummy',
        'Sits with support, holding the head and trunk steadier',
        'Bears weight on the legs when held standing',
      ],
    },
    social: {
      paragraphs: [
        'Babies now clearly know their people. Many light up at a familiar face across the room, and some become quieter or more watchful with strangers — a healthy sign of attachment, not shyness to fix. They enjoy their reflection in a mirror and like play that repeats.',
      ],
      list: [
        'Recognises familiar people, even at a distance',
        'Enjoys looking at themselves in a mirror',
        'Laughs out loud and enjoys repeated games',
        'May be wary of new people for a moment',
      ],
    },
    communication: {
      paragraphs: [
        'Sounds get more playful: squeals, growls, raspberries and long vowel strings. Many babies take turns with you, making a sound, waiting, then making another. Some begin to respond to their name, and most turn toward a new sound. Talk about what they are looking at — naming the fan, the dog, the spoon — even though words will come months later.',
      ],
      list: [
        'Blows raspberries and squeals',
        'Takes turns making sounds with you',
        'Turns toward new sounds; may respond to their name',
      ],
    },
    sleep: [
      'Many 5-month-olds take **three** naps and sleep a longer first stretch at night, but waking to feed is still common and normal. New skills often show up at night: a baby practising rolling may wake themselves. Give them a moment to resettle before stepping in, and lay them down on their back every time.',
      'A short, predictable bedtime routine — bath or wash, feed, song, cot — helps more now than it did earlier. It does not have to happen at the same minute each night; the order is what babies learn.',
    ],
    feeding: [
      'Milk remains the main and complete food. Many babies watch every bite you eat and reach for your plate, but the **WHO** and **IAP** recommend waiting until around **six months** for solids. Signs of real readiness are sitting with little support, good head control, and no longer pushing food straight out with the tongue.',
      'Drooling peaks and some babies cut a first tooth — usually a lower front one. Chewing on a clean, firm teething ring or a cold cloth helps. Fever or diarrhoea are not caused by teething; if they appear, treat them as illness and call your doctor.',
    ],
    visits: [
      'Month five usually has no routine vaccines in India. If a fourteen-week dose was delayed, this is a good time to catch up — check the Vaccination tracker. The next round on the **IAP** schedule is at **six months**, when the first **influenza** dose and, in many clinics, **typhoid conjugate vaccine** are offered.',
    ],
    play: {
      paragraphs: [
        'Give your baby things to grab, shake and pass. Hold a toy to one side so they reach across, play peek-a-boo with a cloth, and read board books with big pictures. Short sessions of supported sitting between floor play build the trunk for sitting alone.',
      ],
      list: [
        'Two toys at once so they practise passing hand to hand',
        'Peek-a-boo with a muslin or your hands',
        'Rolling practice: a toy placed just beside them',
        'Naming everyday things as you carry baby around the house',
      ],
    },
    safety: [
      'Babies can now roll off any raised surface and grab hot cups, cords and hair. Keep them on the floor for play, and keep anything smaller than a toilet-roll tube out of reach — it is a choking risk.',
    ],
    doctor:
      'Mention it to your pediatrician if, around five months, your baby does not reach for things, does not roll in either direction, does not laugh or make sounds, seems very stiff or very floppy, or does not show affection for the people who care for them.',
  },

  6: {
    description:
      'What most 6-month-old babies do: rolling, sitting with support, babbling, reaching and starting solids — plus sleep, feeding, vaccines and play ideas.',
    intro:
      'Most **6-month-old** babies roll from tummy to back, push up on straight arms, lean on their hands to sit, reach for toys, laugh and babble back when you talk. Many are ready to start solid food alongside milk. These are the 6-month milestones on the CDC and AAP checklists; as at every age, they describe most babies, not all, and the timing varies.',
    motor: {
      paragraphs: [
        'At **six months**, most babies roll from tummy to back and many from back to tummy. On the tummy they push up on straight arms and may rock or pivot. Sitting is improving: many sit propped on their own hands (a “tripod” sit) for a few moments, and some sit alone briefly, though a tumble sideways is still likely.',
        'Fine motor skills are busy too. Babies grab with the whole hand, pass toys between hands, bang them on the floor and put everything in the mouth — mouthing is how they learn shape and texture. Some begin to get up onto hands and knees and rock, the first step toward crawling, which usually comes later.',
      ],
      list: [
        'Rolls from tummy to back',
        'Pushes up with straight arms when on the tummy',
        'Leans on the hands to support themselves when sitting',
        'Reaches to grab a toy and puts things in the mouth',
      ],
    },
    social: {
      paragraphs: [
        'Six-month-olds know their familiar people well and often prefer them strongly. Most laugh, love to look at themselves in a mirror, and enjoy social games. Some show early wariness with strangers. They read your tone of voice and face, and may look to you when unsure.',
      ],
      list: [
        'Knows familiar people',
        'Likes to look at themselves in a mirror',
        'Laughs',
      ],
    },
    communication: {
      paragraphs: [
        'Babbling takes off. Most babies take turns making sounds with you, blow raspberries and squeal, and many begin consonant sounds such as “ba”, “da” and “ma”. These are practice, not yet words with meaning. Many respond to their name. During meals, a baby who closes the lips or turns away is telling you they have had enough.',
      ],
      list: [
        'Takes turns making sounds with you',
        'Blows raspberries and squeals',
        'Begins to babble consonant sounds such as “ba” and “ma”',
        'Closes the lips to show they do not want more food',
      ],
    },
    sleep: [
      'Most 6-month-olds have **two or three** naps and can manage a longer night stretch, though many still wake once or twice. Teething, new skills and starting solids can all unsettle sleep for a few nights. A calm, consistent routine and an early enough bedtime usually help more than any single method.',
      'If you are considering gentle sleep changes, this is the age many pediatricians start discussing them — talk it through with yours. Safe sleep rules do not change: back to sleep, firm flat surface, nothing loose in the cot.',
    ],
    feeding: [
      'Around **six months**, the **WHO** and **IAP** recommend starting complementary foods while continuing breast milk or formula. Good signs of readiness are sitting with little support, holding the head steady, showing interest in food and no longer pushing it out with the tongue. Start with one meal a day of soft, mashed food — dal water thickened with rice, mashed khichdi, ragi porridge, mashed banana or steamed vegetables — and build up slowly.',
      'Offer iron-rich foods early, as iron stores from birth run low around now. Do not add salt, sugar or honey before **one year**, and avoid whole nuts, whole grapes and hard pieces that can choke. Common allergenic foods such as egg and peanut (as smooth paste, never whole nuts) can usually be introduced early — ask your pediatrician if there is eczema or a family history of allergy.',
    ],
    visits: [
      'The **six-month** visit is a busy one in India. On the **IAP** schedule it commonly includes the first **influenza** dose (with a second a month later) and, in many clinics, **typhoid conjugate vaccine** between six and nine months; some schedules add an **OPV** dose. It is also a good time to discuss starting solids, iron, teeth and sleep. Log what was given in the Vaccination tracker.',
    ],
    play: {
      paragraphs: [
        'Sit on the floor together. Place toys around your baby so they reach, twist and lean; let them bang pots with a wooden spoon; read the same board book every day. Talk back to their babble as if it were conversation — it is.',
      ],
      list: [
        'Floor play in a tripod sit with cushions around for tumbles',
        'Banging and dropping games with safe kitchen things',
        'Copying their “ba-ba” and adding a new sound',
        'Short, daily board-book reading',
      ],
    },
    safety: [
      'With solids, choking becomes the main new risk: always seat baby upright and supervised, and learn the difference between gagging (noisy, normal) and choking (silent, needs help). Start baby-proofing now — gates, socket covers, cords out of reach — before crawling begins.',
    ],
    doctor:
      'Talk to your pediatrician if, by around six months, your baby does not try to get things that are in reach, shows no affection for caregivers, does not respond to sounds around them, has difficulty getting things to the mouth, does not make vowel sounds, does not roll in either direction, does not laugh or squeal, or seems very stiff or very floppy.',
  },
};

export default EARLY_MONTHS;
