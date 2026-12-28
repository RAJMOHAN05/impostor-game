// Word pairs by category. Each line is "Word A / Word B".
// Indian words stay Indian and are written in English letters (Samosa, not "fried pastry").
// The game picks at random which of the two words the impostor gets.
const WORDS = {
  "Food": `
Samosa / Kachori
Chai / Coffee
Pani Puri / Bhel Puri
Dosa / Uttapam
Gulab Jamun / Rasgulla
Paratha / Naan
Pav Bhaji / Vada Pav
Biryani / Pulao
Rajma / Chole
Lassi / Chaas
Jalebi / Imarti
Idli / Dhokla
Paneer Tikka / Malai Kofta
Kheer / Halwa
Momos / Spring Roll
Pizza / Burger
Maggi / Chowmein
Kulfi / Ice Cream
Butter Chicken / Kadhai Chicken
Papad / Chips
Achar / Chutney
Dal Makhani / Dal Tadka
Poha / Upma
Kaju Katli / Barfi
Pakora / Aloo Tikki
Raita / Dahi
Roti / Puri
Besan Laddu / Motichoor Laddu
Sandwich / Frankie
Nimbu Pani / Jaljeera`,
  "Bollywood": `
Shah Rukh Khan / Salman Khan
Sholay / Deewaar
Hero / Villain
Deepika Padukone / Alia Bhatt
3 Idiots / Munna Bhai MBBS
Dangal / Sultan
Ranveer Singh / Ranbir Kapoor
Hera Pheri / Welcome
DDLJ / Kuch Kuch Hota Hai
Amitabh Bachchan / Dharmendra
Director / Producer
Trailer / Teaser
Katrina Kaif / Kareena Kapoor
Akshay Kumar / Ajay Devgn
Item Song / Romantic Song
Golmaal / Dhamaal
Krrish / Ra.One
Lagaan / Chak De India
Tiger Shroff / Hrithik Roshan
Mogambo / Gabbar Singh
Bahubali / KGF
Stunt / Dialogue
Comedy Film / Horror Film
Interval / Climax
Madhuri Dixit / Sridevi
Kapil Sharma / Johnny Lever
Pathaan / Jawan
Stree / Bhool Bhulaiyaa
Zindagi Na Milegi Dobara / Dil Chahta Hai
Filmfare Award / National Award`,
  "Cricket": `
MS Dhoni / Virat Kohli
Chauka / Chakka
IPL / World Cup
Bowler / Wicketkeeper
Sachin Tendulkar / Sourav Ganguly
Bat / Stumps
Run Out / Stumped
Test Match / T20
Mumbai Indians / Chennai Super Kings
Spinner / Fast Bowler
Umpire / Third Umpire
Rohit Sharma / Shikhar Dhawan
Jasprit Bumrah / Mohammed Shami
No Ball / Wide Ball
Toss / Super Over
Eden Gardens / Wankhede Stadium
Gully Cricket / Box Cricket
Helmet / Batting Pads
Yorker / Bouncer
Century / Half Century
Kapil Dev / Yuvraj Singh
Captain / Coach
LBW / Clean Bowled
Tennis Ball / Leather Ball
Hat-trick / Maiden Over
Cover Drive / Helicopter Shot
Commentator / Cheerleader
Ravindra Jadeja / Ravichandran Ashwin
Powerplay / Death Overs
Slip / Silly Point`,
  "Places": `
Goa / Mumbai
Shimla / Manali
Taj Mahal / Lal Qila
Mall / Bazaar
Mandir / Gurudwara
Delhi / Kolkata
Jaipur / Udaipur
India Gate / Gateway of India
Varanasi / Haridwar
Cinema Hall / Theatre Stage
Hospital / Medical Store
Zoo / Circus
Park / Playground
Dhaba / Restaurant
Bengaluru / Hyderabad
Kashmir / Ladakh
Gym / Akhada
Bank / Post Office
Police Station / Court
Kerala / Tamil Nadu
Museum / Art Gallery
Qutub Minar / Charminar
Golden Temple / Lotus Temple
Water Park / Swimming Pool
Gaon / Sheher
Dubai / Singapore
Rishikesh / Darjeeling
Kirana Store / Supermarket
Salon / Beauty Parlour
Chandni Chowk / Sarojini Nagar`,
  "Animals": `
Sher / Cheetah
Kutta / Billi
Gaay / Bhains
Tota / Kabootar
Haathi / Gainda
Ghoda / Gadha
Bandar / Langur
Saanp / Ajgar
Machhar / Makkhi
Chipkali / Girgit
Magarmach / Kachhua
Mor / Batakh
Bakri / Bhed
Chuha / Gilhari
Bhaalu / Panda
Hiran / Barasingha
Machhli / Dolphin
Murga / Murgi
Kauwa / Koel
Ullu / Chamgadar
Titli / Jugnu
Cheenti / Deemak
Khargosh / Hamster
Oont / Giraffe
Baaz / Gidh
Lomdi / Bhediya
Mendhak / Kekda
Makdi / Bichhu
Kangaroo / Zebra
Shark / Whale`,
  "Household": `
Pankha / Cooler
Chadar / Kambal
Jhadu / Pocha
Chammach / Kaanta
Takiya / Gadda
Balti / Mug
Fridge / AC
Pressure Cooker / Kadhai
Tawa / Chakla Belan
Tala / Chabi
Sofa / Kursi
TV / Remote
Almari / Tijori
Sabun / Shampoo
Mombatti / Agarbatti
Ghadi / Calendar
Mixer Grinder / Juicer
Iron / Washing Machine
Parda / Kaleen
Bulb / Tubelight
Thali / Katori
Gas Chulha / Microwave
Matka / Water Bottle
Aaina / Kanghi
Toothbrush / Toothpaste
Chhata / Raincoat
Sui Dhaaga / Kainchi
Darwaza / Khidki
Dustbin / Dabba
Charpai / Jhoola`,
  "School": `
Pen / Pencil
Homework / Assignment
Principal / Teacher
Blackboard / Whiteboard
School Bag / Tiffin Box
Eraser / Sharpener
Library / Computer Lab
Monitor / Prefect
Maths / Physics
Science / Social Science
Morning Assembly / Sports Day
Notebook / Textbook
Compass / Protractor
School Bus / Cycle Stand
Canteen / Staff Room
Attendance / Leave Application
Murga Punishment / Bench Par Khada
Annual Function / Farewell
Hindi Class / English Class
Summer Vacation / Winter Vacation
Best Friend / Bench Partner
Class Teacher / Tuition Teacher
Report Card / School Diary
Kho Kho Period / Drawing Period
Chalk / Duster
Hostel / Boarding School
First Bench / Last Bench
Peon / Watchman
Lunch Break / Free Period
Picnic / School Trip`,
  "Exams": `
Result / Admit Card
JEE / NEET
UPSC / SSC
Topper / Backbencher
Chit / Copying
Viva / Practical
Question Paper / Answer Sheet
Board Exam / Unit Test
Passing Marks / Full Marks
Invigilator / Examiner
Coaching / Self Study
Syllabus / Time Table
MCQ / Long Answer
Negative Marking / Grace Marks
Revision / Mock Test
Exam Hall / Classroom
Supplementary / Re-evaluation
Rank / Percentage
CAT / GATE
Guess Paper / Previous Year Paper
Rough Work / Extra Sheet
Ratta / Short Notes
Kota / Rajinder Nagar
Interview / Group Discussion
Scholarship / Medal
Date Sheet / Roll Number
OMR Sheet / Graph Paper
Night Before Exam / Morning of Exam
Fail / Compartment
Dahi Cheeni / Lucky Pen`,
  "Festivals": `
Diwali / Holi
Rakhi / Bhai Dooj
Mehndi / Haldi
Baraat / Reception
Eid / Christmas
Navratri / Durga Puja
Ganesh Chaturthi / Janmashtami
Lohri / Makar Sankranti
Patakhe / Diya
Rangoli / Toran
Gulaal / Pichkari
Dulha / Dulhan
Garba / Bhangra
Onam / Pongal
Karwa Chauth / Teej
Dussehra / Ram Navami
Santa Claus / Christmas Tree
Independence Day / Republic Day
Birthday / Anniversary
New Year / Valentine's Day
Shaadi Card / Shagun
Jaimala / Saat Phere
Sangeet / Sagai
Mithai Box / Dry Fruits Box
Chhath Puja / Kumbh Mela
Eidi / Sevaiyan
Patang / Manjha
Pandit / DJ Wala
Vidaai / Joota Chupai
Ravan / Holika`,
  "Travel": `
Train / Metro
Hotel / Dharamshala
Ticket / Passport
Beach / Pahaad
Suitcase / Backpack
Airport / Railway Station
Window Seat / Upper Berth
Honeymoon / Family Trip
Trekking / Camping
Google Maps / Tourist Guide
Road Trip / Flight
TTE / Coolie
Tatkal / Waiting List
Boating / Rafting
Desert Safari / Jungle Safari
Selfie Point / Sunset Point
Toll Plaza / Petrol Pump
Air Hostess / Pilot
Visa / Aadhaar Card
Houseboat / Cruise
Sleeper Class / AC Coach
Resort / Homestay
Paragliding / Bungee Jumping
Rajdhani Express / Vande Bharat
Tent / Sleeping Bag
Souvenir / Postcard
Char Dham / Vaishno Devi
Ropeway / Toy Train
Platform / Bus Stand
Travel Vlog / Photo Album`,
  "Internet": `
WhatsApp / Instagram
Reel / Meme
Wi-Fi / Hotspot
Selfie / Video Call
YouTube / Netflix
Like / Comment
Facebook / Twitter
Password / OTP
Charger / Power Bank
Google / ChatGPT
Blue Tick / Last Seen
Emoji / Sticker
Telegram / Snapchat
Screenshot / Screen Recording
Influencer / YouTuber
UPI / Net Banking
Status / Story
Group Admin / Moderator
Data Pack / Recharge
Laptop / Tablet
Spam Call / Wrong Number
Block / Unfollow
Earphones / Bluetooth Speaker
Email / SMS
Podcast / Live Stream
Voice Note / Voice Typing
Dark Mode / Airplane Mode
Hacker / Troll
Online Shopping / Food Delivery
PUBG / Free Fire`,
  "Sports": `
Football / Hockey
Badminton / Tennis
Kabaddi / Kho Kho
Chess / Carrom
Ludo / Saanp Seedhi
Kushti / Boxing
Neeraj Chopra / PV Sindhu
Basketball / Volleyball
Messi / Ronaldo
Olympics / Asian Games
Marathon / Relay Race
Gilli Danda / Kanche
Pitthu / Langdi
Table Tennis / Squash
Long Jump / High Jump
Swimming / Diving
Archery / Shooting
Gold Medal / Trophy
Referee / Linesman
Karate / Judo
Skating / Skateboarding
Yoga / Zumba
Dumbbell / Skipping Rope
Penalty / Free Kick
Mary Kom / Saina Nehwal
Golf / Snooker
Javelin / Discus Throw
Chhupan Chhupai / Pakdam Pakdai
Uno / Teen Patti
Cycling / Horse Riding`,
  "Music": `
Tabla / Dholak
Guitar / Sitar
Arijit Singh / Atif Aslam
Lata Mangeshkar / Asha Bhosle
Flute / Shehnai
Harmonium / Piano
Badshah / Honey Singh
Ghazal / Qawwali
A. R. Rahman / Pritam
Bhajan / Aarti
Rap / Pop
Singer / Lyricist
Indian Idol / Sa Re Ga Ma Pa
Kishore Kumar / Mohammed Rafi
Drum / Dhol
Antakshari / Karaoke
Shreya Ghoshal / Neha Kakkar
Concert / DJ Night
Lori / Nursery Rhyme
Spotify / Gaana
Violin / Sarangi
Mic / Speaker
Headphones / Radio
Diljit Dosanjh / AP Dhillon
National Anthem / Vande Mataram
Remix / Lofi
Kathak / Bharatanatyam
Manjira / Ghungroo
Sonu Nigam / Udit Narayan
Band Baaja / Orchestra`,
  "Jobs": `
Doctor / Nurse
Engineer / Architect
Police / Army
Darzi / Mochi
Vakeel / Judge
Halwai / Chef
Sabziwala / Doodhwala
Driver / Conductor
Mechanic / Plumber
Electrician / Carpenter
Neta / IAS Officer
Reporter / News Anchor
Model / Actor
Scientist / Astronaut
Nai / Makeup Artist
Kisaan / Maali
Photographer / Video Editor
Delivery Boy / Postman
Security Guard / Gatekeeper
CA / Bank Manager
Dentist / Eye Doctor
Fireman / Lifeguard
Software Developer / Graphic Designer
Waiter / Cashier
Jasoos / Chor
Jadugar / Joker
Dhobi / Safai Karamchari
Writer / Poet
HR / Boss
Startup Founder / Dukandaar`,
  "Fruits & Veg": `
Aam / Papita
Seb / Nashpati
Kela / Cheeku
Aloo / Shakarkand
Pyaaz / Lehsun
Tamatar / Shimla Mirch
Bhindi / Karela
Gobhi / Patta Gobhi
Palak / Methi
Santra / Mosambi
Tarbooz / Kharbooja
Angoor / Jamun
Gajar / Mooli
Baingan / Lauki
Anaar / Chukandar
Nimbu / Amla
Dhaniya / Pudina
Adrak / Arbi
Matar / Chana
Nariyal / Khajoor
Strawberry / Cherry
Anaanas / Kathal
Litchi / Aloo Bukhara
Kheera / Kakdi
Kaddu / Tori
Hari Mirch / Laal Mirch
Amrood / Sitaphal
Kiwi / Dragon Fruit
Mushroom / Broccoli
Imli / Kairi`,
  "Vehicles": `
Auto / Taxi
Bike / Scooty
Truck / Bus
Tractor / JCB
Cycle / E-Rickshaw
Aeroplane / Helicopter
Ambulance / Fire Brigade
Thar / Scorpio
Royal Enfield / KTM
Alto / Nano
Naav / Paani Ka Jahaaz
Bullet Train / Local Train
Rocket / Fighter Jet
Submarine / Speed Boat
Bailgaadi / Tonga
Innova / Fortuner
Activa / Pulsar
Tempo / Pickup Van
Steering / Handlebar
Horn / Indicator
Helmet Challan / Parking Challan
Accelerator / Brake
Car Seat Belt / Airbag
Electric Car / Diesel Car
Mercedes / BMW
Ferrari / Lamborghini
Tyre Puncture / Engine Kharab
Driving Licence / Number Plate
Road Roller / Crane
Ola / Uber`,
  "Clothes": `
Saree / Lehenga
Kurta / Sherwani
Jeans / Trousers
T-shirt / Shirt
Joote / Chappal
Dupatta / Stole
Topi / Pagdi
Sweater / Jacket
Moze / Dastane
Chashma / Goggles
Salwar Suit / Anarkali
Lungi / Dhoti
Pajama / Shorts
Belt / Tie
Kangan / Choodi
Bindi / Sindoor
Jhumka / Nose Ring
Payal / Bichhiya
Sneakers / Sandals
High Heels / Kolhapuri
Shawl / Muffler
Nehru Jacket / Blazer
Hoodie / Sweatshirt
Purse / Wallet
Rumaal / Tauliya
Mangalsutra / Haar
School Uniform / Office Formals
Skirt / Gown
Banyan / Vest
Button / Zip`,
  "Superheroes": `
Superman / Batman
Shaktimaan / Captain Vyom
Spider-Man / Ant-Man
Iron Man / Captain America
Thor / Hulk
Chhota Bheem / Motu Patlu
Doraemon / Shinchan
Thanos / Magneto
Wonder Woman / Black Widow
Tom / Jerry
Hanuman / Bal Ganesh
Chacha Chaudhary / Nagraj
Pikachu / Ben 10
Black Panther / Doctor Strange
Deadpool / Wolverine
Invisible Power / Flying Power
Avengers / Justice League
Mask / Cape
Flash / Quicksilver
Loki / Venom
Goku / Naruto
Mickey Mouse / Donald Duck
Oggy / Bob the Cockroach
Mr. India / Junior G
Ninja Hattori / Perman
Aquaman / Green Lantern
Noddy / Oswald
Super Speed / Super Strength
Robin / Alfred
Mighty Raju / Little Singham`,
  "Nature": `
Suraj / Chaand
Nadi / Samundar
Baarish / Toofan
Barf / Ole
Gulaab / Kamal
Neem / Peepal
Indradhanush / Badal
Jungle / Registan
Pahaadi / Ghaati
Taare / Dhoomketu
Garmi / Sardi
Bijli / Garaj
Aag / Dhuaan
Mitti / Ret
Jharna / Talaab
Bhookamp / Jwalamukhi
Subah / Shaam
Kohra / Os
Bargad / Bamboo
Tulsi / Aloe Vera
Genda / Surajmukhi
Ganga / Yamuna
Himalaya / Mount Everest
Phool / Patta
Beej / Jad
Hawa / Aandhi
Baadh / Sukha
Dhoop / Chhaon
Patthar / Heera
Cactus / Money Plant`,
  "Brands": `
Coca-Cola / Pepsi
Amul / Mother Dairy
Parle-G / Good Day
Jio / Airtel
Zomato / Swiggy
Amazon / Flipkart
Nike / Adidas
Apple / Samsung
Bata / Paragon
Lays / Kurkure
Dairy Milk / KitKat
Tata / Reliance
Colgate / Pepsodent
Domino's / Pizza Hut
McDonald's / KFC
Surf Excel / Ghadi Detergent
Paytm / PhonePe
Dettol / Lifebuoy
Haldiram's / Bikaji
Puma / Reebok
Titan / Fastrack
Frooti / Maaza
Fevicol / Feviquick
Bournvita / Horlicks
Maruti / Hyundai
Myntra / Meesho
Thums Up / Sprite
Asian Paints / Berger
Patanjali / Dabur
Hero Cycles / Atlas Cycles`
};
const CATEGORIES = Object.keys(WORDS);
const PAIRS = {};
for (const c of CATEGORIES) {
  PAIRS[c] = WORDS[c].trim().split("\n").map((line) => line.split(" / ").map((w) => w.trim()));
}
if (typeof module !== "undefined") module.exports = { CATEGORIES, PAIRS };
