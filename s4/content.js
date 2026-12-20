/* English Club LIVE · Session 4 (Christmas at home) — game content by level: b = beginner, i = intermediate, a = advanced */

/* 💣 Pass the Bomb: one category per round, shown to the holder at their level */
const BOMB = [
  ["An animal", "Something you take on a trip", "A word ending in -tion"],
  ["A food", "Something you find in a supermarket", "A phrasal verb with GET"],
  ["A color", "Something cold", "A feeling or emotion"],
  ["A Christmas word", "A Christmas tradition", "Something people do in December that is overrated"],
  ["Something in a kitchen", "A verb in the past tense", "An irregular verb (past participle)"],
  ["A body part", "An adjective to describe a person", "A synonym of 'big'"],
  ["A drink", "Something you find at a party", "An excuse for being late"],
  ["A job", "A hobby", "A word with 3 or more syllables"],
  ["A fruit", "Something you can open", "A word that rhymes with 'day'"],
  ["Clothes", "A famous movie", "An English idiom"],
  ["A country", "A word that starts with S", "A reason to quit a job"],
  ["A sport", "A word ending in -ing", "Something you can't buy with money"]
];

/* 🙊 Yes / No game (our aguinaldo "Sí y no") */
const YNT = { b: 30, i: 45, a: 60 };
const YN_SAFE = {
  b: ["Maybe!", "Of course!", "I don't think so.", "Sure!", "Correct.", "Not really.", "I like it!", "Never!"],
  i: ["Absolutely!", "I'm not sure.", "That's right.", "Definitely not.", "I guess so.", "Who knows?", "That's true.", "Not at all."],
  a: ["Without a doubt.", "I'd rather not say.", "That's debatable.", "You could say that.", "Not in a million years.", "Fair enough.", "Indeed.", "I couldn't possibly comment."]
};
const YN_TRAPS = {
  b: ["Is your name ___?", "Do you like Christmas?", "Are you sure?", "Is this your phone?", "Are you hungry?", "Did you say 'maybe'?"],
  i: ["Wait… did you just say yes?", "Have you ever been to the beach?", "Is it true that you like buñuelos?", "Are you nervous?", "So that means you agree?", "Are you ready for the next question?"],
  a: ["Just to confirm, you're from Pereira, right?", "Would you say you're winning?", "Is that your final answer?", "Can I ask you one more?", "You don't like natilla, do you?", "Hold on — is the game over?"]
};

/* 🤥 Fake or Fact: everybody writes a fake answer, then finds the truth */
const BLUFF = [
  ["🇯🇵", "In Japan, millions of families eat Christmas dinner from ___.", "KFC", ["kfc", "kentucky fried chicken", "kentucky", "fried chicken"]],
  ["🦩", "A group of flamingos is called a ___.", "flamboyance", ["flamboyance", "a flamboyance"]],
  ["🛼", "In Caracas, Venezuela, many people go to early Christmas mass on ___.", "roller skates", ["roller skates", "rollerskates", "skates", "roller skating", "skating"]],
  ["🦄", "The national animal of Scotland is the ___.", "unicorn", ["unicorn", "the unicorn", "a unicorn"]],
  ["🕸️", "In Ukraine, many people decorate their Christmas tree with ___.", "spider webs", ["spider webs", "spiderwebs", "spider web", "cobwebs", "webs", "spiders"]],
  ["🐹", "In Switzerland, it is illegal to own only one ___.", "guinea pig", ["guinea pig", "guinea pigs", "guineapig"]],
  ["🦆", "In Sweden, millions of families watch ___ on TV every Christmas Eve at 3 p.m.", "Donald Duck cartoons", ["donald duck", "donald duck cartoons", "disney cartoons", "cartoons", "disney"]],
  ["🐨", "Wombats are famous because their poop is shaped like ___.", "cubes", ["cube", "cubes", "squares", "square", "dice", "boxes"]],
  ["🧹", "In Norway, on Christmas Eve people hide their ___ so witches can't steal them.", "brooms", ["broom", "brooms", "broomsticks", "broomstick"]],
  ["🥫", "The man who invented the Pringles can was buried in ___.", "a Pringles can", ["pringles can", "a pringles can", "pringles", "a pringles", "pringles tube"]],
  ["👹", "In Austria, bad children are scared of a Christmas monster called ___.", "Krampus", ["krampus"]],
  ["🦉", "A group of owls is called a ___.", "parliament", ["parliament", "a parliament"]],
  ["📚", "In Iceland, the classic Christmas Eve gift is ___, and people stay up all night with them.", "books", ["books", "book", "a book"]],
  ["🐙", "An octopus has ___ hearts.", "three", ["three", "3"]]
];

/* 🎁 Worst Gift Ever: open it and say thank you like you LOVE it */
const GIFTS = [
  ["🧦", "Socks with your boss's face on them"], ["🐟", "A plastic fish that sings"], ["🪥", "A used toothbrush"],
  ["📅", "A 2019 calendar"], ["🖼️", "A giant photo of the person who gave it"], ["🥫", "One can of tuna"],
  ["🐔", "A rubber chicken"], ["🎻", "A ticket to a 5-hour opera"], ["🍝", "A portrait of you made with pasta"],
  ["📦", "An empty box (\"it's air from Paris\")"], ["🔌", "A cable that doesn't fit anything"], ["📕", "A book called 'How to Be Less Annoying'"],
  ["🧥", "A sweater four sizes too big"], ["🪨", "A pet rock with a name"], ["🍰", "A fruitcake from 2015"],
  ["🧩", "A 1,000-piece puzzle of a white wall"], ["🏋️", "A gym membership… for 1 day"], ["🪴", "A plastic plant that is already dead"],
  ["🧻", "A roll of toilet paper with a bow"], ["🎤", "A karaoke machine that only plays one song"], ["🦷", "Dental floss, mint flavor"],
  ["🐌", "A snail farm kit"], ["🎄", "A Christmas tree for ants"], ["🧲", "A fridge magnet of a city nobody knows"]
];
const GIFTT = { b: 30, i: 40, a: 60 };
const GIFT_PHR = {
  b: ["Wow! Thank you so much!", "I love it because…", "It's perfect for…", "It's so beautiful!", "I can use it every day!"],
  i: ["You shouldn't have!", "I've always wanted one of these!", "This is going to be so useful when…", "How did you know?", "I'm going to put it…"],
  a: ["Honestly, I'm speechless.", "This is exactly what was missing in my life.", "It'll look amazing next to my…", "You know me better than I know myself.", "I'll treasure it until…"]
};

/* 🗣️ Speed Chat: ask your partner, and sneak in your secret word */
const CHATQ = {
  b: ["What do you do on Christmas Eve?", "What's your favorite Christmas food?", "Do you like December? Why?", "What did you do last weekend?", "What music do you like?", "What's your favorite place in Pereira?", "Do you have plans for New Year's?", "What's your favorite movie?", "Do you like to cook? What?", "What do you want for Christmas?", "Who is your favorite person in your family?", "What do you do in the morning?"],
  i: ["What's your best Christmas memory?", "What's a tradition in your family that other families don't have?", "If you could spend Christmas anywhere, where would it be?", "What's the best gift you've ever received?", "What was the best thing that happened to you in 2026?", "What's something you want to learn in 2027?", "Beach or snow for Christmas? Why?", "Who's the best cook in your family?", "What's the most annoying thing about December?", "What's a habit you want to change next year?", "What's the last thing that made you laugh a lot?", "What's a place you want to visit before you're 40?"],
  a: ["Is Christmas too commercial nowadays?", "What's a decision from 2026 you're proud of?", "What advice would you give your younger self?", "What does a perfect holiday look like for you?", "Which Colombian tradition would you keep forever, and which one would you get rid of?", "Do New Year's resolutions actually work?", "What's something people often misunderstand about you?", "What would you do with a year off?", "What's the most valuable thing you learned this year?", "Is it better to give or to receive? Be honest.", "What's a small thing that makes a big difference in your day?", "If you could change one thing about Pereira, what would it be?"]
};
const SECRET = {
  b: ["snow", "pizza", "dog", "beautiful", "chocolate", "beach", "music", "family", "happy", "dance", "cake", "rain", "banana", "party", "money", "sleep"],
  i: ["actually", "awkward", "amazing", "honestly", "delicious", "vacation", "crazy", "nightmare", "lucky", "adventure", "boring", "weird", "exhausted", "gossip", "brilliant", "neighbor"],
  a: ["nevertheless", "bittersweet", "overrated", "a piece of cake", "on the other hand", "nostalgic", "out of the blue", "hilarious", "to be fair", "breathtaking", "underrated", "the bottom line", "a no-brainer", "thrilled", "cringe", "once in a blue moon"]
};

/* 🎭 Christmas Improv */
const ROLES = ["Santa Claus on his day off", "A very tired elf", "A reindeer on vacation", "A grandma who hates Christmas", "A super rich tourist", "A nervous person on a first date", "A robot learning about Christmas", "A dramatic TV chef", "A police officer who loves gossip", "An influencer who records everything", "A dentist who loves candy", "A taxi driver from Pereira", "A famous singer in disguise", "A neighbor who hates noise", "A ghost from the year 1850", "A kid who wants a pony", "A security guard who never sleeps", "A tourist who only knows 5 words of Spanish", "A fortune teller", "A very competitive grandpa"];
const PLACES = ["an airport on December 24", "a supermarket 5 minutes before it closes", "a stuck elevator", "the dentist's waiting room", "the North Pole", "a bus in Pereira", "a very fancy restaurant", "a family Christmas dinner", "a live TV show", "a taxi with no gas", "a gym on January 1st", "a hospital waiting room… for pets"];
const PROBLEMS = ["the presents are lost", "somebody ate all the buñuelos", "the power goes out", "one of you is a secret agent", "you are in the wrong house", "somebody forgot the gift", "the natilla is extremely spicy", "it's starting to snow — in Pereira", "a reindeer escaped", "you both bought the same gift", "the phone has 1% battery", "the turkey is still alive"];
const SCENE_LINE = {
  b: ["Where is my phone?", "I love this place!", "Oh no! It's a disaster!", "Do you want a buñuelo?", "I am very, very tired.", "This is my best friend!"],
  i: ["This is the best day of my life!", "I've never seen anything like this!", "Can somebody call my mom?", "Wait… is that a reindeer?", "I knew this was a bad idea.", "Let's be calm and think."],
  a: ["I've never been so insulted in my entire life!", "Let's not jump to conclusions.", "Off the record, I did it.", "This is exactly what I was afraid of.", "Are you out of your mind?", "Long story short, it's your fault."]
};
const SCENE_PHR = {
  b: ["Hello! Who are you?", "What's the problem?", "I have an idea!", "Help me, please!", "Let's go!"],
  i: ["What are you doing here?", "Why don't we…?", "You won't believe this…", "I'm so sorry, but…", "Wait, I have a better idea."],
  a: ["Hold on, let me get this straight…", "With all due respect…", "Here's the thing…", "Believe it or not…", "We're running out of time!"]
};

/* 🕵️ Secret missions (all night long) */
const MISSIONS = {
  b: ["Make someone say \"Merry Christmas\" to you", "Ask someone: \"What's your favorite Christmas food?\"", "Get someone to tell you their favorite color", "Make someone laugh — in English!", "Give someone a compliment about their clothes", "Ask someone: \"What do you want for Christmas?\"", "Make someone say the word \"pizza\"", "Get someone to count to 10 in English with you", "Teach someone a new English word", "Get someone to tell you about their family", "Make someone give you a high five", "Ask someone: \"What's your favorite song?\""],
  i: ["Get someone to tell you about their best Christmas memory", "Make someone say \"Really?\"", "Find out someone's New Year's resolution", "Get someone to sing one line of a Christmas song in English", "Make someone use the word \"awesome\"", "Find out what someone did last Christmas", "Get someone to recommend you a movie", "Make someone say \"I don't know\"", "Get someone to describe their dream trip", "Find out someone's most-used app", "Get someone to tell you a joke in English", "Make someone say \"No way!\""],
  a: ["Get someone to admit a guilty pleasure", "Get someone to disagree with you politely", "Make someone say \"To be honest\"", "Get someone to tell you their most embarrassing moment of 2026", "Convince someone that pineapple belongs on pizza", "Get someone to explain a Colombian Christmas tradition as if you were a tourist", "Make someone use an idiom (without telling them it's a mission)", "Get someone to say \"I couldn't agree more\"", "Get someone to give you a piece of life advice", "Make someone change seats with you", "Get someone to tell you what they'd do with a million dollars", "Get two people to argue (nicely) about natilla vs. buñuelos"]
};

/* 😈 Penalties (Spanish, or the bomb explodes on you) */
const PEN = {
  b: ["Say 5 animals in English 🐾", "Count from 1 to 20 fast", "Say 3 colors you see right now", "Say your name like a robot 🤖", "Spell your name in English", "Say 3 things you ate today", "Say the days of the week fast", "Say 5 things in this room", "Make an animal sound and say its name in English 🐮", "Say the months of the year", "Say 3 Christmas words 🎄", "Sing Happy Birthday in English 🎂"],
  i: ["Speak with a British accent until the next activity 🎩", "Give a compliment to 2 people", "Describe your shoes like a fashion expert", "Sing one line of a Christmas song in English 🎤", "Narrate what the person next to you is doing", "Describe your perfect Christmas dinner in 30 seconds", "Say a tongue twister: She sells seashells by the seashore 🐚", "Talk like a pirate for 2 minutes 🏴‍☠️", "Tell us your most embarrassing food moment", "Describe the person on your left in 3 adjectives", "Do a weather forecast for Pereira ⛅", "Explain what a buñuelo is to a tourist"],
  a: ["Talk for 1 minute without saying 'ehh' 😬", "Sell the object nearest to you in 30 seconds", "Tell a 30-second story with the words: reindeer, wedding, Pereira", "Apologize dramatically like a politician", "Explain why Spanish is overrated (in English!)", "Give a 30-second Christmas speech like a president 🎄", "Explain how to make natilla like a TV chef 👨‍🍳", "Give a 30-second motivational speech to the group", "Describe your job to a 5-year-old", "Argue that pineapple belongs on pizza 🍍", "Narrate the next 2 minutes like a nature documentary", "Invent a new Christmas tradition and explain it"]
};

/* 💬 Phrases tab */
const PHR = {
  b: [["Can you repeat, please?", "When you don't understand"], ["How do you say ___ in English?", "Instead of switching to Spanish"], ["I think… / I like… / I don't like…", "To give your opinion"], ["Me too! / Me neither!", "To agree"], ["What does ___ mean?", "Ask about a word"], ["Wait, wait… let me think.", "To get time"]],
  i: [["In my opinion…", "Opinion"], ["That's a good point, but…", "Polite disagreement"], ["What I mean is…", "To explain again"], ["It's on the tip of my tongue!", "You forgot the word"], ["Have you ever…?", "Great question starter"], ["No way! / Seriously?", "Reactions"]],
  a: [["To be honest, I'm not convinced…", "Strong disagreement"], ["That being said…", "Change direction"], ["Let me play devil's advocate.", "Argue the other side"], ["I couldn't agree more.", "Strong agreement"], ["It depends on how you look at it.", "Nuance"], ["Fair enough.", "Accept a point"]]
};

/* 🎵 Name That Tune: the host plays the song (YouTube/Spotify on the speaker), phones pick the title */
const TUNES = {
  x: [["All I Want for Christmas Is You", "Mariah Carey"], ["Last Christmas", "Wham!"], ["Jingle Bell Rock", "Bobby Helms"], ["Rockin' Around the Christmas Tree", "Brenda Lee"], ["Feliz Navidad", "José Feliciano"], ["Santa Tell Me", "Ariana Grande"], ["It's Beginning to Look a Lot Like Christmas", "Michael Bublé"], ["Let It Snow! Let It Snow! Let It Snow!", "Dean Martin"], ["Underneath the Tree", "Kelly Clarkson"], ["Mistletoe", "Justin Bieber"], ["A Holly Jolly Christmas", "Burl Ives"], ["Wonderful Christmastime", "Paul McCartney"]],
  p: [["Shape of You", "Ed Sheeran"], ["Blinding Lights", "The Weeknd"], ["Happy", "Pharrell Williams"], ["Uptown Funk", "Mark Ronson ft. Bruno Mars"], ["Bad Guy", "Billie Eilish"], ["Flowers", "Miley Cyrus"], ["Dance Monkey", "Tones and I"], ["Someone Like You", "Adele"], ["Shake It Off", "Taylor Swift"], ["Levitating", "Dua Lipa"], ["As It Was", "Harry Styles"], ["Billie Jean", "Michael Jackson"]]
};
const TUNE_PACK = { x: "🎄 Christmas", p: "🎧 Pop hits" };
const TUNE_DELAY = 10; // seconds of music before the options appear
const TUNE_SPOT = {
  b: ["Say 3 English words you heard in the song.", "Do you like this song? Say: I like it because… / I don't like it because…", "Is this song happy or sad? Why?", "Where do you listen to music like this? (car, shower, party…)", "Who do you want to dance this song with? 💃"],
  i: ["What do you think the song is about?", "Describe the singer's voice with 3 adjectives.", "Where were you the first time you heard this song?", "Would you play this song at a party? Why or why not?", "What English words did you understand? Tell us 5."],
  a: ["Tell us the story of the song in your own words.", "Is this song overrated or underrated? Defend your answer.", "What memory does this song bring back?", "If this song were a movie scene, what would happen in it?", "Why do you think this song became so popular?"]
};

/* 😀 Emoji Movies (same 4-option speed engine) */
const EMOJI = [
  ["🏠👦😱🎄", "Home Alone"], ["🧝‍♂️🗽🎄", "Elf"], ["❄️👸⛄", "Frozen"], ["🦁👑", "The Lion King"], ["🚢🧊💔", "Titanic"], ["🦖🏝️", "Jurassic Park"],
  ["🧙‍♂️⚡👓", "Harry Potter"], ["🐠🔍", "Finding Nemo"], ["🍫🏭🎩", "Charlie and the Chocolate Factory"], ["🧸🤠🚀", "Toy Story"], ["💍🌋🧝", "The Lord of the Rings"],
  ["👽📞🏠", "E.T."], ["🐭👨‍🍳🇫🇷", "Ratatouille"], ["🎅🚂❄️", "The Polar Express"], ["🏠🎈👴", "Up"], ["🦈🏖️", "Jaws"], ["🕰️🚗⚡", "Back to the Future"],
  ["🐼🥋", "Kung Fu Panda"], ["💀🎸🇲🇽", "Coco"], ["🟢👹🏰", "Shrek"], ["👻👴💰🎄", "A Christmas Carol"], ["🕷️🧑", "Spider-Man"], ["🦇🌃", "Batman"], ["🐝🎬", "Bee Movie"],
  ["👩‍🦰🧜‍♀️🌊", "The Little Mermaid"], ["🐉🧑‍🦱🐲", "How to Train Your Dragon"], ["🤖🌱🚀", "WALL-E"], ["😡😢😀😱🤢", "Inside Out"]
];
const EMO_SPOT = {
  b: ["Did you see this movie? Say: Yes, I saw it… / No, I didn't…", "Who is your favorite character in this movie?", "Is this movie funny, sad or scary?", "Who do you want to watch this movie with?"],
  i: ["Tell us the story of the movie in 2 sentences.", "What's the best part of this movie?", "Would you watch it again? Why?", "Which character are you most similar to?"],
  a: ["Would you recommend this movie? Convince us in 30 seconds.", "Is this movie overrated or underrated? Why?", "If you could change the ending, what would happen?", "Describe the movie without saying any names."]
};

/* 🔊 Listen & Spell: the host's speaker says the word, everybody types it */
const SPELL = {
  b: [["snow", "The snow is white."], ["gift", "This gift is for you."], ["tree", "The tree has lights."], ["happy", "I am very happy today."], ["candle", "Light the candle, please."], ["family", "I love my family."], ["winter", "Winter is cold."], ["cookie", "Do you want a cookie?"], ["star", "Look at that star."], ["music", "I like this music."], ["house", "My house is small."], ["green", "The tree is green."]],
  i: [["reindeer", "Santa has nine reindeer."], ["chimney", "Santa comes down the chimney."], ["ornament", "Put the ornament on the tree."], ["holiday", "I'm on holiday next week."], ["delicious", "This buñuelo is delicious."], ["celebrate", "We celebrate with our family."], ["neighbor", "My neighbor is very noisy."], ["beautiful", "The lights are beautiful."], ["January", "My birthday is in January."], ["sweater", "I love my Christmas sweater."], ["chocolate", "Hot chocolate, please."], ["Wednesday", "See you on Wednesday."]],
  a: [["mistletoe", "They kissed under the mistletoe."], ["necessary", "Is it really necessary?"], ["embarrassed", "I was so embarrassed."], ["definitely", "I will definitely come."], ["restaurant", "Let's go to a restaurant."], ["February", "February is a short month."], ["pronunciation", "Your pronunciation is great."], ["occasionally", "I occasionally drink coffee."], ["beginning", "This is just the beginning."], ["separate", "Keep them separate."], ["receive", "Did you receive my gift?"], ["rhythm", "This song has a great rhythm."]]
};
const SPELL_LV = { b: "😊 Easy", i: "🤔 Medium", a: "🔥 Hard" };

/* ✋ Stop! (Basta) in English */
const STOP_CATS = ["Name", "Animal", "Food or drink", "Country or city", "Thing at home"];
const STOP_LETTERS = "ABCDEFGHILMNOPRSTW".split("");
