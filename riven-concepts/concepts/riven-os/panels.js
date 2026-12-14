/* RIVEN OS Preview · module "panels": Quick Settings (+ Wi-Fi and sound sub-pages), Notification Center,
   pop-up notifications, the volume/brightness OSD, Clipboard + Emoji (one panel, two tabs), Snap layouts,
   context menus (engine R.ui.menu in the RivenMenu look) and the desktop right-click menu.
   Real sources (desktop/riven-shell): qml/QuickSettings.qml, ui/Toggle.qml, ui/RivenSlider.qml,
   qml/NotificationCenter.qml, qml/NotificationCard.qml, qml/NotificationPopups.qml, qml/OsdOverlay.qml,
   qml/Clipboard.qml (+ emojidata.js), qml/SnapLayouts.qml, ui/RivenMenu.qml, qml/Background.qml (desktop menu),
   src/shellmanager.cpp (Super+A / N / V / . / Z), src/notifications.cpp (popup timeouts).
   Owns: .ro-quick, .ro-notif, .ro-custom, .ro-clip, .ro-snap, .ro-osd, #ro-toasts, engine .rv-menu. */
(function () {
  'use strict';
  const R = window.Riven, RO = window.RO, $ = R.$, esc = R.esc;
  const Q = new URLSearchParams(location.search);

  // Pop-up notifications are drawn here (NotificationPopups.qml), not by the engine toast renderer.
  RO.cfg.toastHost = null;
  RO.addShortcuts([['Alt + V', 'Clipboard history'], ['Alt + .', 'Emoji'], ['Alt + Z', 'Snap layouts'], ['Win + A / N / V / . / Z', 'Same panels, when the browser passes the Windows key on']]);

  // Emoji data generated from desktop/riven-shell/qml/emojidata.js (gemoji, MIT licence): per category, "emoji<TAB>search words" lines.
  const EMOJI_DATA = ["😀\tgrinning face smile happy\n😃\tgrinning face with big eyes smiley happy joy haha\n😄\tgrinning face with smiling eyes smile happy joy laugh pleased\n😁\tbeaming face with smiling eyes grin\n😆\tgrinning squinting face laughing satisfied happy haha\n😅\tgrinning face with sweat smile hot\n🤣\trolling on the floor laughing rofl lol\n😂\tface with tears of joy\n🙂\tslightly smiling face\n🙃\tupside-down face upside down\n🫠\tmelting face sarcasm dread\n😉\twinking face wink flirt\n😊\tsmiling face with eyes blush proud\n😇\tsmiling face with halo innocent angel\n🥰\tsmiling face with hearts three love\n😍\tsmiling face with heart-eyes heart eyes love crush\n🤩\tstar-struck star struck eyes\n😘\tface blowing a kiss kissing heart flirt\n😗\tkissing face\n☺️\tsmiling face relaxed blush pleased\n😚\tkissing face with closed eyes\n😙\tkissing face with smiling eyes\n🥲\tsmiling face with tear\n😋\tface savoring food yum tongue lick\n😛\tface with tongue stuck out\n😜\twinking face with tongue stuck out eye prank silly\n🤪\tzany face goofy wacky\n😝\tsquinting face with tongue stuck out closed eyes prank\n🤑\tmoney-mouth face money mouth rich\n🤗\tsmiling face with open hands hugs\n🤭\tface with hand over mouth quiet whoops\n🫢\tface with open eyes and hand over mouth gasp shock\n🫣\tface with peeking eye\n🤫\tshushing face silence quiet\n🤔\tthinking face\n🫡\tsaluting face respect\n🤐\tzipper-mouth face zipper mouth silence hush\n🤨\tface with raised eyebrow suspicious\n😐\tneutral face meh\n😑\texpressionless face\n😶\tface without mouth no mute silence\n🫥\tdotted line face invisible\n😶‍🌫️\tface in clouds\n😏\tsmirking face smirk smug\n😒\tunamused face meh\n🙄\tface with rolling eyes roll\n😬\tgrimacing face\n😮‍💨\tface exhaling\n🤥\tlying face liar\n🫨\tshaking face shock\n😌\trelieved face whew\n😔\tpensive face\n😪\tsleepy face tired\n🤤\tdrooling face\n😴\tsleeping face zzz\n😷\tface with medical mask sick ill\n🤒\tface with thermometer sick\n🤕\tface with head-bandage head bandage hurt\n🤢\tnauseated face sick barf disgusted\n🤮\tface vomiting barf sick\n🤧\tsneezing face achoo sick\n🥵\thot face heat sweating\n🥶\tcold face freezing ice\n🥴\twoozy face groggy\n😵\tface with crossed-out eyes dizzy\n😵‍💫\tface with spiral eyes\n🤯\texploding head mind blown\n🤠\tcowboy hat face\n🥳\tpartying face celebration birthday\n🥸\tdisguised face\n😎\tsmiling face with sunglasses cool\n🤓\tnerd face geek glasses\n🧐\tface with monocle\n😕\tconfused face\n🫤\tface with diagonal mouth confused\n😟\tworried face nervous\n🙁\tslightly frowning face\n☹️\tfrowning face\n😮\tface with open mouth surprise impressed wow\n😯\thushed face silence speechless\n😲\tastonished face amazed gasp\n😳\tflushed face\n🥺\tpleading face puppy eyes\n🥹\tface holding back tears gratitude\n😦\tfrowning face with open mouth\n😧\tanguished face stunned\n😨\tfearful face scared shocked oops\n😰\tanxious face with sweat cold nervous\n😥\tsad but relieved face disappointed phew sweat nervous\n😢\tcrying face cry sad tear\n😭\tloudly crying face sob sad cry bawling\n😱\tface screaming in fear scream horror shocked\n😖\tconfounded face\n😣\tpersevering face persevere struggling\n😞\tdisappointed face sad\n😓\tdowncast face with sweat\n😩\tweary face tired\n😫\ttired face upset whine\n🥱\tyawning face\n😤\tface with steam from nose triumph smug\n😡\tenraged face rage pout angry\n😠\tangry face mad annoyed\n🤬\tface with symbols on mouth cursing foul\n😈\tsmiling face with horns imp devil evil\n👿\tangry face with horns imp devil evil\n💀\tskull dead danger poison\n☠️\tskull and crossbones danger pirate\n💩\tpile of poo hankey poop shit crap\n🤡\tclown face\n👹\togre japanese monster\n👺\tgoblin japanese\n👻\tghost halloween\n👽\talien ufo\n👾\talien monster space invader game retro\n🤖\trobot\n😺\tgrinning cat smiley\n😸\tgrinning cat with smiling eyes smile\n😹\tcat with tears of joy\n😻\tsmiling cat with heart-eyes heart eyes\n😼\tcat with wry smile smirk\n😽\tkissing cat\n🙀\tweary cat scream horror\n😿\tcrying cat face sad tear\n😾\tpouting cat\n🙈\tsee-no-evil monkey see no evil blind ignore\n🙉\thear-no-evil monkey hear no evil deaf\n🙊\tspeak-no-evil monkey speak no evil mute hush\n💌\tlove letter email envelope\n💘\theart with arrow cupid love\n💝\theart with ribbon gift chocolates\n💖\tsparkling heart\n💗\tgrowing heart heartpulse\n💓\tbeating heart heartbeat\n💞\trevolving hearts\n💕\ttwo hearts\n💟\theart decoration\n❣️\theart exclamation heavy\n💔\tbroken heart\n❤️‍🔥\theart on fire\n❤️‍🩹\tmending heart\n❤️\tred heart love\n🩷\tpink heart\n🧡\torange heart\n💛\tyellow heart\n💚\tgreen heart\n💙\tblue heart\n🩵\tlight blue heart\n💜\tpurple heart\n🤎\tbrown heart\n🖤\tblack heart\n🩶\tgrey heart\n🤍\twhite heart\n💋\tkiss mark lipstick\n💯\thundred points 100 score perfect\n💢\tanger symbol angry\n💥\tcollision boom explode\n💫\tdizzy star\n💦\tsweat droplets drops water workout\n💨\tdashing away dash wind blow fast\n🕳️\thole\n💬\tspeech balloon comment\n👁️‍🗨️\teye in speech bubble\n🗨️\tleft speech bubble\n🗯️\tright anger bubble\n💭\tthought balloon thinking\n💤\tzzz sleeping","👋\twaving hand wave goodbye\n🤚\traised back of hand\n🖐️\thand with fingers splayed raised\n✋\traised hand highfive stop\n🖖\tvulcan salute prosper spock\n🫱\trightwards hand\n🫲\tleftwards hand\n🫳\tpalm down hand\n🫴\tpalm up hand\n🫷\tleftwards pushing hand\n🫸\trightwards pushing hand\n👌\tok hand\n🤌\tpinched fingers\n🤏\tpinching hand\n✌️\tvictory hand v peace\n🤞\tcrossed fingers luck hopeful\n🫰\thand with index finger and thumb crossed\n🤟\tlove-you gesture love you\n🤘\tsign of the horns metal\n🤙\tcall me hand\n👈\tbackhand index pointing left point\n👉\tbackhand index pointing right point\n👆\tbackhand index pointing up point 2\n🖕\tmiddle finger fu\n👇\tbackhand index pointing down point\n☝️\tindex pointing up point\n🫵\tindex pointing at the viewer\n👍\tthumbs up +1 thumbsup approve ok\n👎\tthumbs down -1 thumbsdown disapprove bury\n✊\traised fist power\n👊\toncoming fist facepunch punch attack\n🤛\tleft-facing fist left\n🤜\tright-facing fist right\n👏\tclapping hands clap praise applause\n🙌\traising hands raised hooray\n🫶\theart hands love\n👐\topen hands\n🤲\tpalms up together\n🤝\thandshake deal\n🙏\tfolded hands pray please hope wish\n✍️\twriting hand\n💅\tnail polish care beauty manicure\n🤳\tselfie\n💪\tflexed biceps muscle flex bicep strong workout\n🦾\tmechanical arm\n🦿\tmechanical leg\n🦵\tleg\n🦶\tfoot\n👂\tear hear sound listen\n🦻\tear with hearing aid\n👃\tnose smell\n🧠\tbrain\n🫀\tanatomical heart\n🫁\tlungs\n🦷\ttooth\n🦴\tbone\n👀\teyes look see watch\n👁️\teye\n👅\ttongue taste\n👄\tmouth lips kiss\n🫦\tbiting lip\n👶\tbaby child newborn\n🧒\tchild\n👦\tboy child\n👧\tgirl child\n🧑\tperson adult\n👱\tperson: blond hair haired person\n👨\tman mustache father dad\n🧔\tperson: beard bearded person\n🧔‍♂️\tman: beard man\n🧔‍♀️\twoman: beard woman\n👨‍🦰\tman: red hair haired man\n👨‍🦱\tman: curly hair haired man\n👨‍🦳\tman: white hair haired man\n👨‍🦲\tman: bald man\n👩\twoman girls\n👩‍🦰\twoman: red hair haired woman\n🧑‍🦰\tperson: red hair person\n👩‍🦱\twoman: curly hair haired woman\n🧑‍🦱\tperson: curly hair person\n👩‍🦳\twoman: white hair haired woman\n🧑‍🦳\tperson: white hair person\n👩‍🦲\twoman: bald woman\n🧑‍🦲\tperson: bald person\n👱‍♀️\twoman: blond hair haired woman blonde\n👱‍♂️\tman: blond hair haired man\n🧓\tolder person adult\n👴\told man older\n👵\told woman older\n🙍\tperson frowning\n🙍‍♂️\tman frowning\n🙍‍♀️\twoman frowning\n🙎\tperson pouting face\n🙎‍♂️\tman pouting\n🙎‍♀️\twoman pouting\n🙅\tperson gesturing no good stop halt denied\n🙅‍♂️\tman gesturing no good ng stop halt denied\n🙅‍♀️\twoman gesturing no good ng stop halt denied\n🙆\tperson gesturing ok\n🙆‍♂️\tman gesturing ok\n🙆‍♀️\twoman gesturing ok\n💁\tperson tipping hand information desk\n💁‍♂️\tman tipping hand sassy information\n💁‍♀️\twoman tipping hand sassy information\n🙋\tperson raising hand\n🙋‍♂️\tman raising hand\n🙋‍♀️\twoman raising hand\n🧏\tdeaf person\n🧏‍♂️\tdeaf man\n🧏‍♀️\tdeaf woman\n🙇\tperson bowing bow respect thanks\n🙇‍♂️\tman bowing respect thanks\n🙇‍♀️\twoman bowing respect thanks\n🤦\tperson facepalming facepalm\n🤦‍♂️\tman facepalming\n🤦‍♀️\twoman facepalming\n🤷\tperson shrugging shrug\n🤷‍♂️\tman shrugging\n🤷‍♀️\twoman shrugging\n🧑‍⚕️\thealth worker\n👨‍⚕️\tman health worker doctor nurse\n👩‍⚕️\twoman health worker doctor nurse\n🧑‍🎓\tstudent\n👨‍🎓\tman student graduation\n👩‍🎓\twoman student graduation\n🧑‍🏫\tteacher\n👨‍🏫\tman teacher school professor\n👩‍🏫\twoman teacher school professor\n🧑‍⚖️\tjudge\n👨‍⚖️\tman judge justice\n👩‍⚖️\twoman judge justice\n🧑‍🌾\tfarmer\n👨‍🌾\tman farmer\n👩‍🌾\twoman farmer\n🧑‍🍳\tcook\n👨‍🍳\tman cook chef\n👩‍🍳\twoman cook chef\n🧑‍🔧\tmechanic\n👨‍🔧\tman mechanic\n👩‍🔧\twoman mechanic\n🧑‍🏭\tfactory worker\n👨‍🏭\tman factory worker\n👩‍🏭\twoman factory worker\n🧑‍💼\toffice worker\n👨‍💼\tman office worker business\n👩‍💼\twoman office worker business\n🧑‍🔬\tscientist\n👨‍🔬\tman scientist research\n👩‍🔬\twoman scientist research\n🧑‍💻\ttechnologist\n👨‍💻\tman technologist coder\n👩‍💻\twoman technologist coder\n🧑‍🎤\tsinger\n👨‍🎤\tman singer rockstar\n👩‍🎤\twoman singer rockstar\n🧑‍🎨\tartist\n👨‍🎨\tman artist painter\n👩‍🎨\twoman artist painter\n🧑‍✈️\tpilot\n👨‍✈️\tman pilot\n👩‍✈️\twoman pilot\n🧑‍🚀\tastronaut\n👨‍🚀\tman astronaut space\n👩‍🚀\twoman astronaut space\n🧑‍🚒\tfirefighter\n👨‍🚒\tman firefighter\n👩‍🚒\twoman firefighter\n👮\tpolice officer cop law\n👮‍♂️\tman police officer policeman law cop\n👮‍♀️\twoman police officer policewoman law cop\n🕵️\tdetective sleuth\n🕵️‍♂️\tman detective male sleuth\n🕵️‍♀️\twoman detective female sleuth\n💂\tguard\n💂‍♂️\tman guard guardsman\n💂‍♀️\twoman guard guardswoman\n🥷\tninja\n👷\tconstruction worker helmet\n👷‍♂️\tman construction worker helmet\n👷‍♀️\twoman construction worker helmet\n🫅\tperson with crown\n🤴\tprince crown royal\n👸\tprincess crown royal\n👳\tperson wearing turban with\n👳‍♂️\tman wearing turban with\n👳‍♀️\twoman wearing turban with\n👲\tperson with skullcap man gua pi mao\n🧕\twoman with headscarf hijab\n🤵\tperson in tuxedo groom marriage wedding\n🤵‍♂️\tman in tuxedo\n🤵‍♀️\twoman in tuxedo\n👰\tperson with veil marriage wedding\n👰‍♂️\tman with veil\n👰‍♀️\twoman with veil bride\n🤰\tpregnant woman\n🫃\tpregnant man\n🫄\tpregnant person\n🤱\tbreast-feeding breast feeding nursing\n👩‍🍼\twoman feeding baby\n👨‍🍼\tman feeding baby\n🧑‍🍼\tperson feeding baby\n👼\tbaby angel\n🎅\tsanta claus christmas\n🤶\tmrs. claus mrs santa\n🧑‍🎄\tmx claus\n🦸\tsuperhero\n🦸‍♂️\tman superhero\n🦸‍♀️\twoman superhero\n🦹\tsupervillain\n🦹‍♂️\tman supervillain\n🦹‍♀️\twoman supervillain\n🧙\tmage wizard\n🧙‍♂️\tman mage wizard\n🧙‍♀️\twoman mage wizard\n🧚\tfairy\n🧚‍♂️\tman fairy\n🧚‍♀️\twoman fairy\n🧛\tvampire\n🧛‍♂️\tman vampire\n🧛‍♀️\twoman vampire\n🧜\tmerperson\n🧜‍♂️\tmerman\n🧜‍♀️\tmermaid\n🧝\telf\n🧝‍♂️\tman elf\n🧝‍♀️\twoman elf\n🧞\tgenie\n🧞‍♂️\tman genie\n🧞‍♀️\twoman genie\n🧟\tzombie\n🧟‍♂️\tman zombie\n🧟‍♀️\twoman zombie\n🧌\ttroll\n💆\tperson getting massage spa\n💆‍♂️\tman getting massage spa\n💆‍♀️\twoman getting massage spa\n💇\tperson getting haircut beauty\n💇‍♂️\tman getting haircut\n💇‍♀️\twoman getting haircut\n🚶\tperson walking\n🚶‍♂️\tman walking\n🚶‍♀️\twoman walking\n🧍\tperson standing\n🧍‍♂️\tman standing\n🧍‍♀️\twoman standing\n🧎\tperson kneeling\n🧎‍♂️\tman kneeling\n🧎‍♀️\twoman kneeling\n🧑‍🦯\tperson with white cane probing\n👨‍🦯\tman with white cane probing\n👩‍🦯\twoman with white cane probing\n🧑‍🦼\tperson in motorized wheelchair\n👨‍🦼\tman in motorized wheelchair\n👩‍🦼\twoman in motorized wheelchair\n🧑‍🦽\tperson in manual wheelchair\n👨‍🦽\tman in manual wheelchair\n👩‍🦽\twoman in manual wheelchair\n🏃\tperson running runner exercise workout marathon\n🏃‍♂️\tman running exercise workout marathon\n🏃‍♀️\twoman running exercise workout marathon\n💃\twoman dancing dancer dress\n🕺\tman dancing dancer\n🕴️\tperson in suit levitating business\n👯\tpeople with bunny ears dancers\n👯‍♂️\tmen with bunny ears dancing\n👯‍♀️\twomen with bunny ears dancing\n🧖\tperson in steamy room sauna\n🧖‍♂️\tman in steamy room sauna\n🧖‍♀️\twoman in steamy room sauna\n🧗\tperson climbing bouldering\n🧗‍♂️\tman climbing bouldering\n🧗‍♀️\twoman climbing bouldering\n🤺\tperson fencing\n🏇\thorse racing\n⛷️\tskier\n🏂\tsnowboarder\n🏌️\tperson golfing\n🏌️‍♂️\tman golfing\n🏌️‍♀️\twoman golfing\n🏄\tperson surfing surfer\n🏄‍♂️\tman surfing\n🏄‍♀️\twoman surfing\n🚣\tperson rowing boat rowboat\n🚣‍♂️\tman rowing boat\n🚣‍♀️\twoman rowing boat\n🏊\tperson swimming swimmer\n🏊‍♂️\tman swimming\n🏊‍♀️\twoman swimming\n⛹️\tperson bouncing ball basketball\n⛹️‍♂️\tman bouncing ball basketball\n⛹️‍♀️\twoman bouncing ball basketball\n🏋️\tperson lifting weights weight gym workout\n🏋️‍♂️\tman lifting weights weight gym workout\n🏋️‍♀️\twoman lifting weights weight gym workout\n🚴\tperson biking bicyclist\n🚴‍♂️\tman biking\n🚴‍♀️\twoman biking\n🚵\tperson mountain biking bicyclist\n🚵‍♂️\tman mountain biking\n🚵‍♀️\twoman mountain biking\n🤸\tperson cartwheeling\n🤸‍♂️\tman cartwheeling\n🤸‍♀️\twoman cartwheeling\n🤼\tpeople wrestling\n🤼‍♂️\tmen wrestling\n🤼‍♀️\twomen wrestling\n🤽\tperson playing water polo\n🤽‍♂️\tman playing water polo\n🤽‍♀️\twoman playing water polo\n🤾\tperson playing handball\n🤾‍♂️\tman playing handball\n🤾‍♀️\twoman playing handball\n🤹\tperson juggling\n🤹‍♂️\tman juggling\n🤹‍♀️\twoman juggling\n🧘\tperson in lotus position meditation\n🧘‍♂️\tman in lotus position meditation\n🧘‍♀️\twoman in lotus position meditation\n🛀\tperson taking bath shower\n🛌\tperson in bed sleeping\n🧑‍🤝‍🧑\tpeople holding hands couple date\n👭\twomen holding hands two couple date\n👫\twoman and man holding hands couple date\n👬\tmen holding hands two couple date\n💏\tkiss couplekiss\n👩‍❤️‍💋‍👨\tkiss: woman, man couplekiss woman\n👨‍❤️‍💋‍👨\tkiss: man, man couplekiss\n👩‍❤️‍💋‍👩\tkiss: woman, woman couplekiss\n💑\tcouple with heart\n👩‍❤️‍👨\tcouple with heart: woman, man heart woman\n👨‍❤️‍👨\tcouple with heart: man, man heart\n👩‍❤️‍👩\tcouple with heart: woman, woman heart\n👪\tfamily home parents child\n👨‍👩‍👦\tfamily: man, woman, boy family man woman\n👨‍👩‍👧\tfamily: man, woman, girl family man woman\n👨‍👩‍👧‍👦\tfamily: man, woman, girl, boy family man woman girl\n👨‍👩‍👦‍👦\tfamily: man, woman, boy, boy family man woman\n👨‍👩‍👧‍👧\tfamily: man, woman, girl, girl family man woman\n👨‍👨‍👦\tfamily: man, boy family man\n👨‍👨‍👧\tfamily: man, girl family man\n👨‍👨‍👧‍👦\tfamily: man, girl, boy family man girl\n👨‍👨‍👦‍👦\tfamily: man, boy, boy family man\n👨‍👨‍👧‍👧\tfamily: man, girl, girl family man\n👩‍👩‍👦\tfamily: woman, boy family woman\n👩‍👩‍👧\tfamily: woman, girl family woman\n👩‍👩‍👧‍👦\tfamily: woman, girl, boy family woman girl\n👩‍👩‍👦‍👦\tfamily: woman, boy, boy family woman\n👩‍👩‍👧‍👧\tfamily: woman, girl, girl family woman\n👨‍👦\tfamily: man, boy family man\n👨‍👦‍👦\tfamily: man, boy, boy family man\n👨‍👧\tfamily: man, girl family man\n👨‍👧‍👦\tfamily: man, girl, boy family man girl\n👨‍👧‍👧\tfamily: man, girl, girl family man\n👩‍👦\tfamily: woman, boy family woman\n👩‍👦‍👦\tfamily: woman, boy, boy family woman\n👩‍👧\tfamily: woman, girl family woman\n👩‍👧‍👦\tfamily: woman, girl, boy family woman girl\n👩‍👧‍👧\tfamily: woman, girl, girl family woman\n🗣️\tspeaking head\n👤\tbust in silhouette user\n👥\tbusts in silhouette users group team\n🫂\tpeople hugging\n👣\tfootprints feet tracks","🐵\tmonkey face\n🐒\tmonkey\n🦍\tgorilla\n🦧\torangutan\n🐶\tdog face pet\n🐕\tdog dog2\n🦮\tguide dog\n🐕‍🦺\tservice dog\n🐩\tpoodle dog\n🐺\twolf\n🦊\tfox face\n🦝\traccoon\n🐱\tcat face pet\n🐈\tcat cat2\n🐈‍⬛\tblack cat\n🦁\tlion\n🐯\ttiger face\n🐅\ttiger tiger2\n🐆\tleopard\n🐴\thorse face\n🫎\tmoose canada\n🫏\tdonkey mule\n🐎\thorse racehorse speed\n🦄\tunicorn\n🦓\tzebra\n🦌\tdeer\n🦬\tbison\n🐮\tcow face\n🐂\tox\n🐃\twater buffalo\n🐄\tcow cow2\n🐷\tpig face\n🐖\tpig pig2\n🐗\tboar\n🐽\tpig nose\n🐏\tram\n🐑\tewe sheep\n🐐\tgoat\n🐪\tcamel dromedary desert\n🐫\ttwo-hump camel\n🦙\tllama\n🦒\tgiraffe\n🐘\telephant\n🦣\tmammoth\n🦏\trhinoceros\n🦛\thippopotamus\n🐭\tmouse face\n🐁\tmouse mouse2\n🐀\trat\n🐹\thamster pet\n🐰\trabbit face bunny\n🐇\trabbit rabbit2\n🐿️\tchipmunk\n🦫\tbeaver\n🦔\thedgehog\n🦇\tbat\n🐻\tbear\n🐻‍❄️\tpolar bear\n🐨\tkoala\n🐼\tpanda face\n🦥\tsloth\n🦦\totter\n🦨\tskunk\n🦘\tkangaroo\n🦡\tbadger\n🐾\tpaw prints feet\n🦃\tturkey thanksgiving\n🐔\tchicken\n🐓\trooster\n🐣\thatching chick\n🐤\tbaby chick\n🐥\tfront-facing baby chick hatched\n🐦\tbird\n🐧\tpenguin\n🕊️\tdove peace\n🦅\teagle\n🦆\tduck\n🦢\tswan\n🦉\towl\n🦤\tdodo\n🪶\tfeather\n🦩\tflamingo\n🦚\tpeacock\n🦜\tparrot\n🪽\twing fly\n🐦‍⬛\tblack bird\n🪿\tgoose honk\n🐸\tfrog\n🐊\tcrocodile\n🐢\tturtle slow\n🦎\tlizard\n🐍\tsnake\n🐲\tdragon face\n🐉\tdragon\n🦕\tsauropod dinosaur\n🦖\tt-rex dinosaur\n🐳\tspouting whale sea\n🐋\twhale whale2\n🐬\tdolphin flipper\n🦭\tseal\n🐟\tfish\n🐠\ttropical fish\n🐡\tblowfish\n🦈\tshark\n🐙\toctopus\n🐚\tspiral shell sea beach\n🪸\tcoral\n🪼\tjellyfish\n🐌\tsnail slow\n🦋\tbutterfly\n🐛\tbug\n🐜\tant\n🐝\thoneybee bee\n🪲\tbeetle\n🐞\tlady beetle bug\n🦗\tcricket\n🪳\tcockroach\n🕷️\tspider\n🕸️\tspider web\n🦂\tscorpion\n🦟\tmosquito\n🪰\tfly\n🪱\tworm\n🦠\tmicrobe germ\n💐\tbouquet flowers\n🌸\tcherry blossom flower spring\n💮\twhite flower\n🪷\tlotus\n🏵️\trosette\n🌹\trose flower\n🥀\twilted flower\n🌺\thibiscus\n🌻\tsunflower\n🌼\tblossom\n🌷\ttulip flower\n🪻\thyacinth\n🌱\tseedling plant\n🪴\tpotted plant\n🌲\tevergreen tree wood\n🌳\tdeciduous tree wood\n🌴\tpalm tree\n🌵\tcactus\n🌾\tsheaf of rice ear\n🌿\therb\n☘️\tshamrock\n🍀\tfour leaf clover luck\n🍁\tmaple leaf canada\n🍂\tfallen leaf autumn\n🍃\tleaf fluttering in wind leaves\n🪹\tempty nest\n🪺\tnest with eggs\n🍄\tmushroom fungus","🍇\tgrapes\n🍈\tmelon\n🍉\twatermelon\n🍊\ttangerine orange mandarin\n🍋\tlemon\n🍌\tbanana fruit\n🍍\tpineapple\n🥭\tmango\n🍎\tred apple\n🍏\tgreen apple fruit\n🍐\tpear\n🍑\tpeach\n🍒\tcherries fruit\n🍓\tstrawberry fruit\n🫐\tblueberries\n🥝\tkiwi fruit\n🍅\ttomato\n🫒\tolive\n🥥\tcoconut\n🥑\tavocado\n🍆\teggplant aubergine\n🥔\tpotato\n🥕\tcarrot\n🌽\tear of corn\n🌶️\thot pepper spicy\n🫑\tbell pepper\n🥒\tcucumber\n🥬\tleafy green\n🥦\tbroccoli\n🧄\tgarlic\n🧅\tonion\n🥜\tpeanuts\n🫘\tbeans\n🌰\tchestnut\n🫚\tginger root\n🫛\tpea pod\n🍞\tbread toast\n🥐\tcroissant\n🥖\tbaguette bread\n🫓\tflatbread\n🥨\tpretzel\n🥯\tbagel\n🥞\tpancakes\n🧇\twaffle\n🧀\tcheese wedge\n🍖\tmeat on bone\n🍗\tpoultry leg meat chicken\n🥩\tcut of meat\n🥓\tbacon\n🍔\thamburger burger\n🍟\tfrench fries\n🍕\tpizza\n🌭\thot dog hotdog\n🥪\tsandwich\n🌮\ttaco\n🌯\tburrito\n🫔\ttamale\n🥙\tstuffed flatbread\n🧆\tfalafel\n🥚\tegg\n🍳\tcooking fried egg breakfast\n🥘\tshallow pan of food paella curry\n🍲\tpot of food stew\n🫕\tfondue\n🥣\tbowl with spoon\n🥗\tgreen salad\n🍿\tpopcorn\n🧈\tbutter\n🧂\tsalt\n🥫\tcanned food\n🍱\tbento box\n🍘\trice cracker\n🍙\trice ball\n🍚\tcooked rice\n🍛\tcurry rice\n🍜\tsteaming bowl ramen noodle\n🍝\tspaghetti pasta\n🍠\troasted sweet potato\n🍢\toden\n🍣\tsushi\n🍤\tfried shrimp tempura\n🍥\tfish cake with swirl\n🥮\tmoon cake\n🍡\tdango\n🥟\tdumpling\n🥠\tfortune cookie\n🥡\ttakeout box\n🦀\tcrab\n🦞\tlobster\n🦐\tshrimp\n🦑\tsquid\n🦪\toyster\n🍦\tsoft ice cream icecream\n🍧\tshaved ice\n🍨\tice cream\n🍩\tdoughnut\n🍪\tcookie\n🎂\tbirthday cake party\n🍰\tshortcake cake dessert\n🧁\tcupcake\n🥧\tpie\n🍫\tchocolate bar\n🍬\tcandy sweet\n🍭\tlollipop\n🍮\tcustard\n🍯\thoney pot\n🍼\tbaby bottle milk\n🥛\tglass of milk\n☕\thot beverage coffee cafe espresso\n🫖\tteapot\n🍵\tteacup without handle tea green breakfast\n🍶\tsake\n🍾\tbottle with popping cork champagne bubbly celebration\n🍷\twine glass\n🍸\tcocktail glass drink\n🍹\ttropical drink summer vacation\n🍺\tbeer mug drink\n🍻\tclinking beer mugs beers drinks\n🥂\tclinking glasses cheers toast\n🥃\ttumbler glass whisky\n🫗\tpouring liquid\n🥤\tcup with straw\n🧋\tbubble tea\n🧃\tbeverage box\n🧉\tmate\n🧊\tice cube\n🥢\tchopsticks\n🍽️\tfork and knife with plate cutlery dining dinner\n🍴\tfork and knife cutlery\n🥄\tspoon\n🔪\tkitchen knife hocho cut chop\n🫙\tjar\n🏺\tamphora","🌍\tglobe showing europe-africa earth africa world international\n🌎\tglobe showing americas earth world international\n🌏\tglobe showing asia-australia earth asia world international\n🌐\tglobe with meridians world global international\n🗺️\tworld map travel\n🗾\tmap of japan\n🧭\tcompass\n🏔️\tsnow-capped mountain snow\n⛰️\tmountain\n🌋\tvolcano\n🗻\tmount fuji\n🏕️\tcamping\n🏖️\tbeach with umbrella\n🏜️\tdesert\n🏝️\tdesert island\n🏞️\tnational park\n🏟️\tstadium\n🏛️\tclassical building\n🏗️\tbuilding construction\n🧱\tbrick bricks\n🪨\trock\n🪵\twood\n🛖\thut\n🏘️\thouses\n🏚️\tderelict house\n🏠\thouse\n🏡\thouse with garden\n🏢\toffice building\n🏣\tjapanese post office\n🏤\tpost office european\n🏥\thospital\n🏦\tbank\n🏨\thotel\n🏩\tlove hotel\n🏪\tconvenience store\n🏫\tschool\n🏬\tdepartment store\n🏭\tfactory\n🏯\tjapanese castle\n🏰\tcastle european\n💒\twedding marriage\n🗼\ttokyo tower\n🗽\tstatue of liberty\n⛪\tchurch\n🕌\tmosque\n🛕\thindu temple\n🕍\tsynagogue\n⛩️\tshinto shrine\n🕋\tkaaba\n⛲\tfountain\n⛺\ttent camping\n🌁\tfoggy karl\n🌃\tnight with stars\n🏙️\tcityscape skyline\n🌄\tsunrise over mountains\n🌅\tsunrise\n🌆\tcityscape at dusk city sunset\n🌇\tsunset city sunrise\n🌉\tbridge at night\n♨️\thot springs hotsprings\n🎠\tcarousel horse\n🛝\tplayground slide\n🎡\tferris wheel\n🎢\troller coaster\n💈\tbarber pole\n🎪\tcircus tent\n🚂\tlocomotive steam train\n🚃\trailway car\n🚄\thigh-speed train bullettrain side\n🚅\tbullet train bullettrain front\n🚆\ttrain train2\n🚇\tmetro\n🚈\tlight rail\n🚉\tstation\n🚊\ttram\n🚝\tmonorail\n🚞\tmountain railway\n🚋\ttram car train\n🚌\tbus\n🚍\toncoming bus\n🚎\ttrolleybus\n🚐\tminibus\n🚑\tambulance\n🚒\tfire engine\n🚓\tpolice car\n🚔\toncoming police car\n🚕\ttaxi\n🚖\toncoming taxi\n🚗\tautomobile car red\n🚘\toncoming automobile\n🚙\tsport utility vehicle blue car\n🛻\tpickup truck\n🚚\tdelivery truck\n🚛\tarticulated lorry\n🚜\ttractor\n🏎️\tracing car\n🏍️\tmotorcycle\n🛵\tmotor scooter\n🦽\tmanual wheelchair\n🦼\tmotorized wheelchair\n🛺\tauto rickshaw\n🚲\tbicycle bike\n🛴\tkick scooter\n🛹\tskateboard\n🛼\troller skate\n🚏\tbus stop busstop\n🛣️\tmotorway\n🛤️\trailway track\n🛢️\toil drum\n⛽\tfuel pump fuelpump\n🛞\twheel\n🚨\tpolice car light rotating 911 emergency\n🚥\thorizontal traffic light\n🚦\tvertical traffic light semaphore\n🛑\tstop sign\n🚧\tconstruction wip\n⚓\tanchor ship\n🛟\tring buoy life preserver\n⛵\tsailboat boat\n🛶\tcanoe\n🚤\tspeedboat ship\n🛳️\tpassenger ship cruise\n⛴️\tferry\n🛥️\tmotor boat\n🚢\tship\n✈️\tairplane flight\n🛩️\tsmall airplane flight\n🛫\tairplane departure flight\n🛬\tairplane arrival flight\n🪂\tparachute\n💺\tseat\n🚁\thelicopter\n🚟\tsuspension railway\n🚠\tmountain cableway\n🚡\taerial tramway\n🛰️\tsatellite artificial orbit space\n🚀\trocket ship launch\n🛸\tflying saucer ufo\n🛎️\tbellhop bell\n🧳\tluggage\n⌛\thourglass done time\n⏳\thourglass not done flowing sand time\n⌚\twatch time\n⏰\talarm clock morning\n⏱️\tstopwatch\n⏲️\ttimer clock\n🕰️\tmantelpiece clock\n🕛\ttwelve o’clock clock12\n🕧\ttwelve-thirty clock1230\n🕐\tone o’clock clock1\n🕜\tone-thirty clock130\n🕑\ttwo o’clock clock2\n🕝\ttwo-thirty clock230\n🕒\tthree o’clock clock3\n🕞\tthree-thirty clock330\n🕓\tfour o’clock clock4\n🕟\tfour-thirty clock430\n🕔\tfive o’clock clock5\n🕠\tfive-thirty clock530\n🕕\tsix o’clock clock6\n🕡\tsix-thirty clock630\n🕖\tseven o’clock clock7\n🕢\tseven-thirty clock730\n🕗\teight o’clock clock8\n🕣\teight-thirty clock830\n🕘\tnine o’clock clock9\n🕤\tnine-thirty clock930\n🕙\tten o’clock clock10\n🕥\tten-thirty clock1030\n🕚\televen o’clock clock11\n🕦\televen-thirty clock1130\n🌑\tnew moon\n🌒\twaxing crescent moon\n🌓\tfirst quarter moon\n🌔\twaxing gibbous moon\n🌕\tfull moon\n🌖\twaning gibbous moon\n🌗\tlast quarter moon\n🌘\twaning crescent moon\n🌙\tcrescent moon night\n🌚\tnew moon face with\n🌛\tfirst quarter moon face with\n🌜\tlast quarter moon face with\n🌡️\tthermometer\n☀️\tsun sunny weather\n🌝\tfull moon face with\n🌞\tsun with face summer\n🪐\tringed planet\n⭐\tstar\n🌟\tglowing star star2\n🌠\tshooting star stars\n🌌\tmilky way\n☁️\tcloud\n⛅\tsun behind cloud partly sunny weather\n⛈️\tcloud with lightning and rain\n🌤️\tsun behind small cloud\n🌥️\tsun behind large cloud\n🌦️\tsun behind rain cloud\n🌧️\tcloud with rain\n🌨️\tcloud with snow\n🌩️\tcloud with lightning\n🌪️\ttornado\n🌫️\tfog\n🌬️\twind face\n🌀\tcyclone swirl\n🌈\trainbow\n🌂\tclosed umbrella weather rain\n☂️\tumbrella open\n☔\tumbrella with rain drops weather\n⛱️\tumbrella on ground parasol beach\n⚡\thigh voltage zap lightning thunder\n❄️\tsnowflake winter cold weather\n☃️\tsnowman with snow winter christmas\n⛄\tsnowman without snow winter\n☄️\tcomet\n🔥\tfire burn\n💧\tdroplet water\n🌊\twater wave ocean sea","🎃\tjack-o-lantern jack o lantern halloween\n🎄\tchristmas tree\n🎆\tfireworks festival celebration\n🎇\tsparkler\n🧨\tfirecracker\n✨\tsparkles shiny\n🎈\tballoon party birthday\n🎉\tparty popper tada hooray\n🎊\tconfetti ball\n🎋\ttanabata tree\n🎍\tpine decoration bamboo\n🎎\tjapanese dolls\n🎏\tcarp streamer flags\n🎐\twind chime\n🎑\tmoon viewing ceremony rice scene\n🧧\tred envelope\n🎀\tribbon\n🎁\twrapped gift present birthday christmas\n🎗️\treminder ribbon\n🎟️\tadmission tickets\n🎫\tticket\n🎖️\tmilitary medal\n🏆\ttrophy award contest winner\n🏅\tsports medal gold winner\n🥇\t1st place medal gold\n🥈\t2nd place medal silver\n🥉\t3rd place medal bronze\n⚽\tsoccer ball sports\n⚾\tbaseball sports\n🥎\tsoftball\n🏀\tbasketball sports\n🏐\tvolleyball\n🏈\tamerican football sports\n🏉\trugby football\n🎾\ttennis sports\n🥏\tflying disc\n🎳\tbowling\n🏏\tcricket game\n🏑\tfield hockey\n🏒\tice hockey\n🥍\tlacrosse\n🏓\tping pong\n🏸\tbadminton\n🥊\tboxing glove\n🥋\tmartial arts uniform\n🥅\tgoal net\n⛳\tflag in hole golf\n⛸️\tice skate skating\n🎣\tfishing pole and fish\n🤿\tdiving mask\n🎽\trunning shirt with sash marathon\n🎿\tskis ski\n🛷\tsled\n🥌\tcurling stone\n🎯\tbullseye dart target\n🪀\tyo-yo yo\n🪁\tkite\n🔫\twater pistol gun shoot weapon\n🎱\tpool 8 ball 8ball billiards\n🔮\tcrystal ball fortune\n🪄\tmagic wand\n🎮\tvideo game play controller console\n🕹️\tjoystick\n🎰\tslot machine\n🎲\tgame die dice gambling\n🧩\tpuzzle piece jigsaw\n🧸\tteddy bear\n🪅\tpiñata pinata\n🪩\tmirror ball disco party\n🪆\tnesting dolls\n♠️\tspade suit spades\n♥️\theart suit hearts\n♦️\tdiamond suit diamonds\n♣️\tclub suit clubs\n♟️\tchess pawn\n🃏\tjoker black\n🀄\tmahjong red dragon\n🎴\tflower playing cards\n🎭\tperforming arts theater drama\n🖼️\tframed picture\n🎨\tartist palette art design paint\n🧵\tthread\n🪡\tsewing needle\n🧶\tyarn\n🪢\tknot","👓\tglasses eyeglasses\n🕶️\tsunglasses dark\n🥽\tgoggles\n🥼\tlab coat\n🦺\tsafety vest\n👔\tnecktie shirt formal\n👕\tt-shirt shirt tshirt\n👖\tjeans pants\n🧣\tscarf\n🧤\tgloves\n🧥\tcoat\n🧦\tsocks\n👗\tdress\n👘\tkimono\n🥻\tsari\n🩱\tone-piece swimsuit one piece\n🩲\tbriefs swim brief\n🩳\tshorts\n👙\tbikini beach\n👚\twoman’s clothes womans\n🪭\tfolding hand fan sensu\n👛\tpurse\n👜\thandbag bag\n👝\tclutch bag pouch\n🛍️\tshopping bags\n🎒\tbackpack school satchel\n🩴\tthong sandal\n👞\tman’s shoe mans\n👟\trunning shoe athletic sneaker sport\n🥾\thiking boot\n🥿\tflat shoe\n👠\thigh-heeled shoe high heel\n👡\twoman’s sandal shoe\n🩰\tballet shoes\n👢\twoman’s boot\n🪮\thair pick\n👑\tcrown king queen royal\n👒\twoman’s hat womans\n🎩\ttop hat tophat classy\n🎓\tgraduation cap mortar board education college university\n🧢\tbilled cap\n🪖\tmilitary helmet\n⛑️\trescue worker’s helmet worker\n📿\tprayer beads\n💄\tlipstick makeup\n💍\tring wedding marriage engaged\n💎\tgem stone diamond\n🔇\tmuted speaker mute sound volume\n🔈\tspeaker low volume\n🔉\tspeaker medium volume sound\n🔊\tspeaker high volume loud sound\n📢\tloudspeaker announcement\n📣\tmegaphone mega\n📯\tpostal horn\n🔔\tbell sound notification\n🔕\tbell with slash no volume off\n🎼\tmusical score\n🎵\tmusical note\n🎶\tmusical notes music\n🎙️\tstudio microphone podcast\n🎚️\tlevel slider\n🎛️\tcontrol knobs\n🎤\tmicrophone sing\n🎧\theadphone headphones music earphones\n📻\tradio podcast\n🎷\tsaxophone\n🪗\taccordion\n🎸\tguitar rock\n🎹\tmusical keyboard piano\n🎺\ttrumpet\n🎻\tviolin\n🪕\tbanjo\n🥁\tdrum\n🪘\tlong drum\n🪇\tmaracas shaker\n🪈\tflute recorder\n📱\tmobile phone iphone smartphone\n📲\tmobile phone with arrow calling call incoming\n☎️\ttelephone phone\n📞\ttelephone receiver phone call\n📟\tpager\n📠\tfax machine\n🔋\tbattery power\n🪫\tlow battery\n🔌\telectric plug\n💻\tlaptop computer desktop screen\n🖥️\tdesktop computer\n🖨️\tprinter\n⌨️\tkeyboard\n🖱️\tcomputer mouse\n🖲️\ttrackball\n💽\tcomputer disk minidisc\n💾\tfloppy disk save\n💿\toptical disk cd\n📀\tdvd\n🧮\tabacus\n🎥\tmovie camera film video\n🎞️\tfilm frames strip\n📽️\tfilm projector\n🎬\tclapper board film\n📺\ttelevision tv\n📷\tcamera photo\n📸\tcamera with flash photo\n📹\tvideo camera\n📼\tvideocassette vhs\n🔍\tmagnifying glass tilted left mag search zoom\n🔎\tmagnifying glass tilted right mag\n🕯️\tcandle\n💡\tlight bulb idea\n🔦\tflashlight\n🏮\tred paper lantern izakaya\n🪔\tdiya lamp\n📔\tnotebook with decorative cover\n📕\tclosed book\n📖\topen book\n📗\tgreen book\n📘\tblue book\n📙\torange book\n📚\tbooks library\n📓\tnotebook\n📒\tledger\n📃\tpage with curl\n📜\tscroll document\n📄\tpage facing up document\n📰\tnewspaper press\n🗞️\trolled-up newspaper roll press\n📑\tbookmark tabs\n🔖\tbookmark\n🏷️\tlabel tag\n💰\tmoney bag moneybag dollar cream\n🪙\tcoin\n💴\tyen banknote\n💵\tdollar banknote money\n💶\teuro banknote\n💷\tpound banknote\n💸\tmoney with wings dollar\n💳\tcredit card subscription\n🧾\treceipt\n💹\tchart increasing with yen\n✉️\tenvelope letter email\n📧\te-mail email\n📨\tincoming envelope\n📩\tenvelope with arrow\n📤\toutbox tray\n📥\tinbox tray\n📦\tpackage shipping\n📫\tclosed mailbox with raised flag\n📪\tclosed mailbox with lowered flag\n📬\topen mailbox with raised flag mail\n📭\topen mailbox with lowered flag no mail\n📮\tpostbox\n🗳️\tballot box with\n✏️\tpencil pencil2\n✒️\tblack nib\n🖋️\tfountain pen\n🖊️\tpen\n🖌️\tpaintbrush\n🖍️\tcrayon\n📝\tmemo pencil document note\n💼\tbriefcase business\n📁\tfile folder directory\n📂\topen file folder\n🗂️\tcard index dividers\n📅\tcalendar date schedule\n📆\ttear-off calendar schedule\n🗒️\tspiral notepad\n🗓️\tspiral calendar\n📇\tcard index\n📈\tchart increasing with upwards trend graph metrics\n📉\tchart decreasing with downwards trend graph metrics\n📊\tbar chart stats metrics\n📋\tclipboard\n📌\tpushpin location\n📍\tround pushpin location\n📎\tpaperclip\n🖇️\tlinked paperclips\n📏\tstraight ruler\n📐\ttriangular ruler\n✂️\tscissors cut\n🗃️\tcard file box\n🗄️\tfile cabinet\n🗑️\twastebasket trash\n🔒\tlocked lock security private\n🔓\tunlocked unlock security\n🔏\tlocked with pen lock ink\n🔐\tlocked with key closed lock security\n🔑\tkey lock password\n🗝️\told key\n🔨\thammer tool\n🪓\taxe\n⛏️\tpick\n⚒️\thammer and pick\n🛠️\thammer and wrench\n🗡️\tdagger\n⚔️\tcrossed swords\n💣\tbomb boom\n🪃\tboomerang\n🏹\tbow and arrow archery\n🛡️\tshield\n🪚\tcarpentry saw\n🔧\twrench tool\n🪛\tscrewdriver\n🔩\tnut and bolt\n⚙️\tgear\n🗜️\tclamp\n⚖️\tbalance scale\n🦯\twhite cane probing\n🔗\tlink\n⛓️\tchains\n🪝\thook\n🧰\ttoolbox\n🧲\tmagnet\n🪜\tladder\n⚗️\talembic\n🧪\ttest tube\n🧫\tpetri dish\n🧬\tdna\n🔬\tmicroscope science laboratory investigate\n🔭\ttelescope\n📡\tsatellite antenna signal\n💉\tsyringe health hospital needle\n🩸\tdrop of blood\n💊\tpill health medicine\n🩹\tadhesive bandage\n🩼\tcrutch\n🩺\tstethoscope\n🩻\tx-ray x ray\n🚪\tdoor\n🛗\televator\n🪞\tmirror\n🪟\twindow\n🛏️\tbed\n🛋️\tcouch and lamp\n🪑\tchair\n🚽\ttoilet wc\n🪠\tplunger\n🚿\tshower bath\n🛁\tbathtub\n🪤\tmouse trap\n🪒\trazor\n🧴\tlotion bottle\n🧷\tsafety pin\n🧹\tbroom\n🧺\tbasket\n🧻\troll of paper toilet\n🪣\tbucket\n🧼\tsoap\n🫧\tbubbles\n🪥\ttoothbrush\n🧽\tsponge\n🧯\tfire extinguisher\n🛒\tshopping cart\n🚬\tcigarette smoking\n⚰️\tcoffin funeral\n🪦\theadstone\n⚱️\tfuneral urn\n🧿\tnazar amulet\n🪬\thamsa\n🗿\tmoai moyai stone\n🪧\tplacard\n🪪\tidentification card","🏧\tatm sign\n🚮\tlitter in bin sign put its place\n🚰\tpotable water\n♿\twheelchair symbol accessibility\n🚹\tmen’s room mens\n🚺\twomen’s room womens\n🚻\trestroom toilet\n🚼\tbaby symbol\n🚾\twater closet wc toilet restroom\n🛂\tpassport control\n🛃\tcustoms\n🛄\tbaggage claim airport\n🛅\tleft luggage\n⚠️\twarning wip\n🚸\tchildren crossing\n⛔\tno entry limit\n🚫\tprohibited no entry sign block forbidden\n🚳\tno bicycles\n🚭\tno smoking\n🚯\tno littering do not litter\n🚱\tnon-potable water\n🚷\tno pedestrians\n📵\tno mobile phones\n🔞\tno one under eighteen underage\n☢️\tradioactive\n☣️\tbiohazard\n⬆️\tup arrow\n↗️\tup-right arrow upper right\n➡️\tright arrow\n↘️\tdown-right arrow lower right\n⬇️\tdown arrow\n↙️\tdown-left arrow lower left\n⬅️\tleft arrow\n↖️\tup-left arrow upper left\n↕️\tup-down arrow up down\n↔️\tleft-right arrow left right\n↩️\tright arrow curving left leftwards with hook return\n↪️\tleft arrow curving right hook\n⤴️\tright arrow curving up heading\n⤵️\tright arrow curving down heading\n🔃\tclockwise vertical arrows\n🔄\tcounterclockwise arrows button sync\n🔙\tback arrow\n🔚\tend arrow\n🔛\ton! arrow on\n🔜\tsoon arrow\n🔝\ttop arrow\n🛐\tplace of worship\n⚛️\tatom symbol\n🕉️\tom\n✡️\tstar of david\n☸️\twheel of dharma\n☯️\tyin yang\n✝️\tlatin cross\n☦️\torthodox cross\n☪️\tstar and crescent\n☮️\tpeace symbol\n🕎\tmenorah\n🔯\tdotted six-pointed star six pointed\n🪯\tkhanda\n♈\taries\n♉\ttaurus\n♊\tgemini\n♋\tcancer\n♌\tleo\n♍\tvirgo\n♎\tlibra\n♏\tscorpio scorpius\n♐\tsagittarius\n♑\tcapricorn\n♒\taquarius\n♓\tpisces\n⛎\tophiuchus\n🔀\tshuffle tracks button twisted rightwards arrows\n🔁\trepeat button loop\n🔂\trepeat single button one\n▶️\tplay button arrow forward\n⏩\tfast-forward button fast forward\n⏭️\tnext track button\n⏯️\tplay or pause button\n◀️\treverse button arrow backward\n⏪\tfast reverse button rewind\n⏮️\tlast track button previous\n🔼\tupwards button arrow up small\n⏫\tfast up button arrow double\n🔽\tdownwards button arrow down small\n⏬\tfast down button arrow double\n⏸️\tpause button\n⏹️\tstop button\n⏺️\trecord button\n⏏️\teject button\n🎦\tcinema film movie\n🔅\tdim button low brightness\n🔆\tbright button high brightness\n📶\tantenna bars signal strength wifi\n🛜\twireless wifi\n📳\tvibration mode\n📴\tmobile phone off mute\n♀️\tfemale sign\n♂️\tmale sign\n⚧️\ttransgender symbol\n✖️\tmultiply heavy multiplication x\n➕\tplus heavy sign\n➖\tminus heavy sign\n➗\tdivide heavy division sign\n🟰\theavy equals sign\n♾️\tinfinity\n‼️\tdouble exclamation mark bangbang\n⁉️\texclamation question mark interrobang\n❓\tred question mark confused\n❔\twhite question mark grey\n❕\twhite exclamation mark grey\n❗\tred exclamation mark heavy bang\n〰️\twavy dash\n💱\tcurrency exchange\n💲\theavy dollar sign\n⚕️\tmedical symbol\n♻️\trecycling symbol recycle environment green\n⚜️\tfleur-de-lis fleur de lis\n🔱\ttrident emblem\n📛\tname badge\n🔰\tjapanese symbol for beginner\n⭕\thollow red circle o\n✅\tcheck mark button white\n☑️\tcheck box with ballot\n✔️\tcheck mark heavy\n❌\tcross mark x\n❎\tcross mark button negative squared\n➰\tcurly loop\n➿\tdouble curly loop\n〽️\tpart alternation mark\n✳️\teight-spoked asterisk eight spoked\n✴️\teight-pointed star eight pointed black\n❇️\tsparkle\n©️\tcopyright\n®️\tregistered\n™️\ttrade mark tm trademark\n#️⃣\tkeycap: # hash number\n*️⃣\tkeycap: * asterisk\n0️⃣\tkeycap: 0 zero\n1️⃣\tkeycap: 1 one\n2️⃣\tkeycap: 2 two\n3️⃣\tkeycap: 3 three\n4️⃣\tkeycap: 4 four\n5️⃣\tkeycap: 5 five\n6️⃣\tkeycap: 6 six\n7️⃣\tkeycap: 7 seven\n8️⃣\tkeycap: 8 eight\n9️⃣\tkeycap: 9 nine\n🔟\tkeycap: 10 keycap ten\n🔠\tinput latin uppercase capital abcd letters\n🔡\tinput latin lowercase abcd\n🔢\tinput numbers 1234\n🔣\tinput symbols\n🔤\tinput latin letters abc alphabet\n🅰️\ta button (blood type)\n🆎\tab button (blood type)\n🅱️\tb button (blood type)\n🆑\tcl button\n🆒\tcool button\n🆓\tfree button\nℹ️\tinformation source\n🆔\tid button\nⓂ️\tcircled m\n🆕\tnew button fresh\n🆖\tng button\n🅾️\to button (blood type) o2\n🆗\tok button yes\n🅿️\tp button parking\n🆘\tsos button help emergency\n🆙\tup! button up\n🆚\tvs button\n🈁\tjapanese “here” button koko\n🈂️\tjapanese “service charge” button sa\n🈷️\tjapanese “monthly amount” button u6708\n🈶\tjapanese “not free of charge” button u6709\n🈯\tjapanese “reserved” button u6307\n🉐\tjapanese “bargain” button ideograph advantage\n🈹\tjapanese “discount” button u5272\n🈚\tjapanese “free of charge” button u7121\n🈲\tjapanese “prohibited” button u7981\n🉑\tjapanese “acceptable” button accept\n🈸\tjapanese “application” button u7533\n🈴\tjapanese “passing grade” button u5408\n🈳\tjapanese “vacancy” button u7a7a\n㊗️\tjapanese “congratulations” button congratulations\n㊙️\tjapanese “secret” button secret\n🈺\tjapanese “open for business” button u55b6\n🈵\tjapanese “no vacancy” button u6e80\n🔴\tred circle\n🟠\torange circle\n🟡\tyellow circle\n🟢\tgreen circle\n🔵\tblue circle large\n🟣\tpurple circle\n🟤\tbrown circle\n⚫\tblack circle\n⚪\twhite circle\n🟥\tred square\n🟧\torange square\n🟨\tyellow square\n🟩\tgreen square\n🟦\tblue square\n🟪\tpurple square\n🟫\tbrown square\n⬛\tblack large square\n⬜\twhite large square\n◼️\tblack medium square\n◻️\twhite medium square\n◾\tblack medium-small square medium small\n◽\twhite medium-small square medium small\n▪️\tblack small square\n▫️\twhite small square\n🔶\tlarge orange diamond\n🔷\tlarge blue diamond\n🔸\tsmall orange diamond\n🔹\tsmall blue diamond\n🔺\tred triangle pointed up small\n🔻\tred triangle pointed down small\n💠\tdiamond with a dot shape inside\n🔘\tradio button\n🔳\twhite square button\n🔲\tblack square button","🏁\tchequered flag checkered milestone finish\n🚩\ttriangular flag on post\n🎌\tcrossed flags\n🏴\tblack flag\n🏳️\twhite flag\n🏳️‍🌈\trainbow flag pride\n🏳️‍⚧️\ttransgender flag\n🏴‍☠️\tpirate flag\n🇦🇨\tflag: ascension island\n🇦🇩\tflag: andorra\n🇦🇪\tflag: united arab emirates\n🇦🇫\tflag: afghanistan\n🇦🇬\tflag: antigua & barbuda\n🇦🇮\tflag: anguilla\n🇦🇱\tflag: albania\n🇦🇲\tflag: armenia\n🇦🇴\tflag: angola\n🇦🇶\tflag: antarctica\n🇦🇷\tflag: argentina\n🇦🇸\tflag: american samoa\n🇦🇹\tflag: austria\n🇦🇺\tflag: australia\n🇦🇼\tflag: aruba\n🇦🇽\tflag: åland islands aland\n🇦🇿\tflag: azerbaijan\n🇧🇦\tflag: bosnia & herzegovina\n🇧🇧\tflag: barbados\n🇧🇩\tflag: bangladesh\n🇧🇪\tflag: belgium\n🇧🇫\tflag: burkina faso\n🇧🇬\tflag: bulgaria\n🇧🇭\tflag: bahrain\n🇧🇮\tflag: burundi\n🇧🇯\tflag: benin\n🇧🇱\tflag: st. barthélemy st barthelemy\n🇧🇲\tflag: bermuda\n🇧🇳\tflag: brunei\n🇧🇴\tflag: bolivia\n🇧🇶\tflag: caribbean netherlands\n🇧🇷\tflag: brazil\n🇧🇸\tflag: bahamas\n🇧🇹\tflag: bhutan\n🇧🇻\tflag: bouvet island\n🇧🇼\tflag: botswana\n🇧🇾\tflag: belarus\n🇧🇿\tflag: belize\n🇨🇦\tflag: canada\n🇨🇨\tflag: cocos (keeling) islands keeling\n🇨🇩\tflag: congo - kinshasa\n🇨🇫\tflag: central african republic\n🇨🇬\tflag: congo - brazzaville\n🇨🇭\tflag: switzerland\n🇨🇮\tflag: côte d’ivoire cote divoire ivory\n🇨🇰\tflag: cook islands\n🇨🇱\tflag: chile\n🇨🇲\tflag: cameroon\n🇨🇳\tflag: china cn\n🇨🇴\tflag: colombia\n🇨🇵\tflag: clipperton island\n🇨🇷\tflag: costa rica\n🇨🇺\tflag: cuba\n🇨🇻\tflag: cape verde\n🇨🇼\tflag: curaçao curacao\n🇨🇽\tflag: christmas island\n🇨🇾\tflag: cyprus\n🇨🇿\tflag: czechia czech republic\n🇩🇪\tflag: germany de flag\n🇩🇬\tflag: diego garcia\n🇩🇯\tflag: djibouti\n🇩🇰\tflag: denmark\n🇩🇲\tflag: dominica\n🇩🇴\tflag: dominican republic\n🇩🇿\tflag: algeria\n🇪🇦\tflag: ceuta & melilla\n🇪🇨\tflag: ecuador\n🇪🇪\tflag: estonia\n🇪🇬\tflag: egypt\n🇪🇭\tflag: western sahara\n🇪🇷\tflag: eritrea\n🇪🇸\tflag: spain es\n🇪🇹\tflag: ethiopia\n🇪🇺\tflag: european union eu\n🇫🇮\tflag: finland\n🇫🇯\tflag: fiji\n🇫🇰\tflag: falkland islands\n🇫🇲\tflag: micronesia\n🇫🇴\tflag: faroe islands\n🇫🇷\tflag: france fr french\n🇬🇦\tflag: gabon\n🇬🇧\tflag: united kingdom gb uk flag british\n🇬🇩\tflag: grenada\n🇬🇪\tflag: georgia\n🇬🇫\tflag: french guiana\n🇬🇬\tflag: guernsey\n🇬🇭\tflag: ghana\n🇬🇮\tflag: gibraltar\n🇬🇱\tflag: greenland\n🇬🇲\tflag: gambia\n🇬🇳\tflag: guinea\n🇬🇵\tflag: guadeloupe\n🇬🇶\tflag: equatorial guinea\n🇬🇷\tflag: greece\n🇬🇸\tflag: south georgia & sandwich islands\n🇬🇹\tflag: guatemala\n🇬🇺\tflag: guam\n🇬🇼\tflag: guinea-bissau guinea bissau\n🇬🇾\tflag: guyana\n🇭🇰\tflag: hong kong sar china\n🇭🇲\tflag: heard & mcdonald islands\n🇭🇳\tflag: honduras\n🇭🇷\tflag: croatia\n🇭🇹\tflag: haiti\n🇭🇺\tflag: hungary\n🇮🇨\tflag: canary islands\n🇮🇩\tflag: indonesia\n🇮🇪\tflag: ireland\n🇮🇱\tflag: israel\n🇮🇲\tflag: isle of man\n🇮🇳\tflag: india\n🇮🇴\tflag: british indian ocean territory\n🇮🇶\tflag: iraq\n🇮🇷\tflag: iran\n🇮🇸\tflag: iceland\n🇮🇹\tflag: italy it\n🇯🇪\tflag: jersey\n🇯🇲\tflag: jamaica\n🇯🇴\tflag: jordan\n🇯🇵\tflag: japan jp\n🇰🇪\tflag: kenya\n🇰🇬\tflag: kyrgyzstan\n🇰🇭\tflag: cambodia\n🇰🇮\tflag: kiribati\n🇰🇲\tflag: comoros\n🇰🇳\tflag: st. kitts & nevis st\n🇰🇵\tflag: north korea\n🇰🇷\tflag: south korea kr\n🇰🇼\tflag: kuwait\n🇰🇾\tflag: cayman islands\n🇰🇿\tflag: kazakhstan\n🇱🇦\tflag: laos\n🇱🇧\tflag: lebanon\n🇱🇨\tflag: st. lucia st\n🇱🇮\tflag: liechtenstein\n🇱🇰\tflag: sri lanka\n🇱🇷\tflag: liberia\n🇱🇸\tflag: lesotho\n🇱🇹\tflag: lithuania\n🇱🇺\tflag: luxembourg\n🇱🇻\tflag: latvia\n🇱🇾\tflag: libya\n🇲🇦\tflag: morocco\n🇲🇨\tflag: monaco\n🇲🇩\tflag: moldova\n🇲🇪\tflag: montenegro\n🇲🇫\tflag: st. martin st\n🇲🇬\tflag: madagascar\n🇲🇭\tflag: marshall islands\n🇲🇰\tflag: north macedonia\n🇲🇱\tflag: mali\n🇲🇲\tflag: myanmar (burma) burma\n🇲🇳\tflag: mongolia\n🇲🇴\tflag: macao sar china macau\n🇲🇵\tflag: northern mariana islands\n🇲🇶\tflag: martinique\n🇲🇷\tflag: mauritania\n🇲🇸\tflag: montserrat\n🇲🇹\tflag: malta\n🇲🇺\tflag: mauritius\n🇲🇻\tflag: maldives\n🇲🇼\tflag: malawi\n🇲🇽\tflag: mexico\n🇲🇾\tflag: malaysia\n🇲🇿\tflag: mozambique\n🇳🇦\tflag: namibia\n🇳🇨\tflag: new caledonia\n🇳🇪\tflag: niger\n🇳🇫\tflag: norfolk island\n🇳🇬\tflag: nigeria\n🇳🇮\tflag: nicaragua\n🇳🇱\tflag: netherlands\n🇳🇴\tflag: norway\n🇳🇵\tflag: nepal\n🇳🇷\tflag: nauru\n🇳🇺\tflag: niue\n🇳🇿\tflag: new zealand\n🇴🇲\tflag: oman\n🇵🇦\tflag: panama\n🇵🇪\tflag: peru\n🇵🇫\tflag: french polynesia\n🇵🇬\tflag: papua new guinea\n🇵🇭\tflag: philippines\n🇵🇰\tflag: pakistan\n🇵🇱\tflag: poland\n🇵🇲\tflag: st. pierre & miquelon st\n🇵🇳\tflag: pitcairn islands\n🇵🇷\tflag: puerto rico\n🇵🇸\tflag: palestinian territories\n🇵🇹\tflag: portugal\n🇵🇼\tflag: palau\n🇵🇾\tflag: paraguay\n🇶🇦\tflag: qatar\n🇷🇪\tflag: réunion reunion\n🇷🇴\tflag: romania\n🇷🇸\tflag: serbia\n🇷🇺\tflag: russia ru\n🇷🇼\tflag: rwanda\n🇸🇦\tflag: saudi arabia\n🇸🇧\tflag: solomon islands\n🇸🇨\tflag: seychelles\n🇸🇩\tflag: sudan\n🇸🇪\tflag: sweden\n🇸🇬\tflag: singapore\n🇸🇭\tflag: st. helena st\n🇸🇮\tflag: slovenia\n🇸🇯\tflag: svalbard & jan mayen\n🇸🇰\tflag: slovakia\n🇸🇱\tflag: sierra leone\n🇸🇲\tflag: san marino\n🇸🇳\tflag: senegal\n🇸🇴\tflag: somalia\n🇸🇷\tflag: suriname\n🇸🇸\tflag: south sudan\n🇸🇹\tflag: são tomé & príncipe sao tome principe\n🇸🇻\tflag: el salvador\n🇸🇽\tflag: sint maarten\n🇸🇾\tflag: syria\n🇸🇿\tflag: eswatini swaziland\n🇹🇦\tflag: tristan da cunha\n🇹🇨\tflag: turks & caicos islands\n🇹🇩\tflag: chad\n🇹🇫\tflag: french southern territories\n🇹🇬\tflag: togo\n🇹🇭\tflag: thailand\n🇹🇯\tflag: tajikistan\n🇹🇰\tflag: tokelau\n🇹🇱\tflag: timor-leste timor leste\n🇹🇲\tflag: turkmenistan\n🇹🇳\tflag: tunisia\n🇹🇴\tflag: tonga\n🇹🇷\tflag: turkey tr\n🇹🇹\tflag: trinidad & tobago\n🇹🇻\tflag: tuvalu\n🇹🇼\tflag: taiwan\n🇹🇿\tflag: tanzania\n🇺🇦\tflag: ukraine\n🇺🇬\tflag: uganda\n🇺🇲\tflag: u.s. outlying islands us\n🇺🇳\tflag: united nations\n🇺🇸\tflag: united states us flag america\n🇺🇾\tflag: uruguay\n🇺🇿\tflag: uzbekistan\n🇻🇦\tflag: vatican city\n🇻🇨\tflag: st. vincent & grenadines st\n🇻🇪\tflag: venezuela\n🇻🇬\tflag: british virgin islands\n🇻🇮\tflag: u.s. virgin islands us\n🇻🇳\tflag: vietnam\n🇻🇺\tflag: vanuatu\n🇼🇫\tflag: wallis & futuna\n🇼🇸\tflag: samoa\n🇽🇰\tflag: kosovo\n🇾🇪\tflag: yemen\n🇾🇹\tflag: mayotte\n🇿🇦\tflag: south africa\n🇿🇲\tflag: zambia\n🇿🇼\tflag: zimbabwe\n🏴󠁧󠁢󠁥󠁮󠁧󠁿\tflag: england\n🏴󠁧󠁢󠁳󠁣󠁴󠁿\tflag: scotland\n🏴󠁧󠁢󠁷󠁬󠁳󠁿\tflag: wales"];

  const I = (n, s, c) => RO.icon(n, s, c);
  const pad2 = (n) => String(n).padStart(2, '0');
  const hhmm = (t) => { const d = new Date(t || Date.now()); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };
  const fmt = (d, o) => d.toLocaleDateString('en-GB', o);
  const reduced = () => R.pref('motion') === 'reduced';
  const copyReal = (t) => { try { navigator.clipboard && navigator.clipboard.writeText(t).catch(() => {}); } catch (e) { /* no clipboard access */ } };
  // theme icons the real shell draws with skip glyphs (media-skip-backward/forward)
  const SKIP = (fwd) => `<svg class="ro-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">${fwd ? '<path d="M6 6l9 6-9 6z"/><path d="M18 6v12"/>' : '<path d="M18 6l-9 6 9 6z"/><path d="M6 6v12"/>'}</svg>`;

  RO.register('panels', function (RO, R) {
    const desk = RO.desk;

    // ------------------------------------------------------------ preview state (stands in for the services)
    const S = {
      page: 'main', scanning: false, expanded: -1, msg: null, inUse: 'Nighthawk-5G',
      nets: [{ ssid: 'Nighthawk-5G', signal: 92, sec: true }, { ssid: 'RIVEN-Lab', signal: 78, sec: true }, { ssid: 'Vodafone-7C21', signal: 61, sec: true },
        { ssid: 'FRITZ!Box 7590 KL', signal: 44, sec: true }, { ssid: 'Cafe Lumen', signal: 31, sec: false }],
      sinks: [{ id: 'analog', d: 'Built-in Audio Analog Stereo' }, { id: 'hdmi', d: 'HDMI / DisplayPort 1 Output' }, { id: 'bt', d: 'Bluetooth headphones' }],
      sink: 'analog', mic: 70, micMuted: false, profiles: ['power-saver', 'balanced', 'performance'], profile: 'balanced', playing: false,
      month: new Date(),
      tab: 'clipboard', cat: 0, sel: 0, q: '',
      clip: [{ text: 'sudo apt update && sudo apt full-upgrade', pinned: true }, { text: 'rivenfetch' }, { text: 'Meet at 18:30 by the north entrance' },
        { text: 'const total = items.reduce((sum, x) => sum + x.price, 0);' }, { text: 'ssh len@192.168.1.20' }],
    };
    R.state.muted = R.state.muted || false;

    // ============================================================ QUICK SETTINGS (QuickSettings.qml)
    const QW = $('.ro-quick');
    QW.innerHTML = `<div class="ro-pn ro-chamfer" style="--ro-cut:16px"><div class="ro-q-body"></div></div>`;
    const QB = QW.querySelector('.ro-q-body');
    RO.pop.register('quick', QW, () => { if (!RO.pop.isOpen('quick')) { S.page = 'main'; S.expanded = -1; S.msg = null; } drawQuick(); });

    function tile(o) {
      return `<div class="ro-tile${o.on ? ' on' : ''}${o.avail === false ? ' na' : ''}" data-tile="${o.id}" tabindex="0" role="button" aria-pressed="${!!o.on}">
        ${I(o.icon, 18, 'ro-tile-ico')}<span class="ro-tile-txt"><b>${esc(o.label)}</b>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</span>
        ${o.more ? `<button class="ro-tile-more" data-more="${o.id}" aria-label="Networks">${I('right', 13)}</button>` : ''}</div>`;
    }
    function slider(id, o) {
      const f = R.clamp((o.value - o.from) / (o.to - o.from), 0, 1);
      return `<div class="ro-sl${o.muted ? ' muted' : ''}" data-sl="${id}" data-from="${o.from}" data-to="${o.to}" data-v="${o.value}" style="--f:${f}" tabindex="0" role="slider" aria-label="${id}" aria-valuenow="${o.value}">
        <button class="ro-sl-ico" data-slico="${id}" tabindex="-1">${I(o.icon, 16)}</button>
        <div class="ro-sl-track"><i class="ro-sl-rail"></i><i class="ro-sl-fill"></i><i class="ro-sl-knob"></i></div>
        <span class="ro-sl-val">${Math.round(o.value)}</span></div>`;
    }
    const lb = (icon, attr, cls) => `<button class="ro-lb${cls ? ' ' + cls : ''}" ${attr}>${I(icon, 16)}</button>`;
    const mediaOn = () => !!(RO.media || R.wm.wins.some((w) => w.appId === 'music'));

    function drawQuick() {
      const wifi = R.tog('wifi'), vpn = R.tog('vpn'), bt = R.tog('bluetooth'), air = R.tog('airplane'), night = R.tog('night');
      if (S.page !== 'main') { QB.innerHTML = quickSub(); return; }
      const tiles = [
        { id: 'wifi', icon: 'wifi', label: 'Wi-Fi', sub: !wifi.on ? 'Off' : (S.inUse || 'Not connected'), on: wifi.on, more: true },
        { id: 'vpn', icon: 'lock', label: 'VPN', sub: vpn.on ? 'Connected' : 'WireGuard', on: vpn.on },
        { id: 'bluetooth', icon: 'bluetooth', label: 'Bluetooth', sub: bt.on ? 'On' : 'Off', on: bt.on },
        { id: 'airplane', icon: 'send', label: 'Airplane', sub: air.on ? 'On' : 'Off', on: air.on },
        { id: 'dnd', icon: 'moon', label: 'Focus', sub: R.state.dnd ? 'Urgent only' : 'Off', on: !!R.state.dnd },
        { id: 'performance', icon: 'gauge', label: 'Performance', sub: R.pref('performance') ? 'Fewer effects' : 'Off', on: !!R.pref('performance') },
        { id: 'night', icon: 'sun', label: 'Night light', sub: night.on ? 'On' : 'Off', on: night.on },
        { id: 'power', icon: 'bolt', label: 'Power', sub: S.profile === 'performance' ? 'Fast' : S.profile === 'power-saver' ? 'Saver' : 'Balanced', on: S.profile === 'performance' },
      ];
      const m = RO.media || { title: 'Music', artist: 'Music', playing: S.playing };
      QB.innerHTML = `<div class="ro-q-grid">${tiles.map(tile).join('')}</div>
        <div class="ro-q-sliders">
          <div class="ro-q-vol">${slider('volume', { icon: R.state.muted ? 'mute' : 'volume', from: 0, to: 100, value: R.state.volume, muted: R.state.muted })}${lb('right', 'data-out aria-label="Sound output"')}</div>
          <div class="ro-q-bri">${slider('brightness', { icon: 'sun', from: 1, to: 100, value: R.state.brightness })}</div>
        </div>
        ${mediaOn() ? `<div class="ro-q-media"><div class="ro-q-art">${m.art ? `<img src="${esc(m.art)}" alt="">` : I('music', 18)}</div>
          <div class="ro-q-mt"><b>${esc(m.title)}</b><small>${esc(m.artist)}</small></div>
          <div class="ro-q-mc"><button class="ro-ib" data-media="prev" aria-label="Previous">${SKIP(false)}</button>${lb(m.playing ? 'pause' : 'play', 'data-media="play" aria-label="Play or pause"')}<button class="ro-ib" data-media="next" aria-label="Next">${SKIP(true)}</button></div></div>` : ''}
        <div class="ro-q-foot"><span class="ro-q-batt">${I('battery', 16)}<em>${R.sys.battery}%</em></span>
          <span class="ro-q-fbtn">${lb('settings', 'data-qs="settings" aria-label="Control Center"')}${lb('lock', 'data-qs="lock" aria-label="Lock"')}${lb('power', 'data-qs="power" aria-label="Power"', 'danger')}</span></div>`;
    }
    function quickSub() {
      const wifiPage = S.page === 'wifi';
      let h = `<div class="ro-q-subhead">${lb('left', 'data-back aria-label="Back"')}<b>${wifiPage ? 'Wi-Fi' : 'Sound output'}</b>${wifiPage ? lb('refresh', 'data-scan aria-label="Scan for networks"', S.scanning ? 'spin' : '') : ''}</div>`;
      if (wifiPage) {
        const nets = R.tog('wifi').on ? S.nets.slice().sort((a, b) => (b.ssid === S.inUse) - (a.ssid === S.inUse) || b.signal - a.signal) : [];
        h += `<div class="ro-q-list">${!nets.length ? `<p class="ro-q-empty">${S.scanning ? 'Looking for networks…' : 'No networks found'}</p>` : ''}${nets.map((n) => {
          const i = S.nets.indexOf(n), use = n.ssid === S.inUse, exp = S.expanded === i;
          return `<div class="ro-net${use ? ' use' : ''}${exp ? ' exp' : ''}"><div class="ro-net-top" data-net="${i}">${I(n.sec ? 'wifi_sec' : 'wifi', 16, n.signal > 50 ? 'hi' : '')}<span>${esc(n.ssid)}</span><em class="${use ? 'c' : ''}">${use ? 'Connected' : n.signal + '%'}</em></div>
            ${exp ? `<div class="ro-net-pw"><input type="password" placeholder="Password" data-pw="${i}" aria-label="Password"><button data-connect="${i}">Connect</button></div>` : ''}</div>`;
        }).join('')}${S.msg ? `<p class="ro-q-msg${S.msg.ok ? ' ok' : ''}">${esc(S.msg.text)}</p>` : ''}</div>`;
      } else {
        h += `<div class="ro-q-list">${S.sinks.map((s) => `<div class="ro-sink${s.id === S.sink ? ' def' : ''}" data-sink="${s.id}">${I('sound', 16)}<span>${esc(s.d)}</span>${s.id === S.sink ? I('check', 14, 'ro-sink-ok') : ''}</div>`).join('')}
          <p class="ro-q-label">Input</p>${slider('mic', { icon: S.micMuted ? 'mute' : 'mic', from: 0, to: 100, value: S.mic, muted: S.micMuted })}</div>`;
      }
      return h;
    }
    function tileAction(id) {
      if (id === 'performance') R.setPref('performance', !R.pref('performance'));
      else if (id === 'power') S.profile = S.profiles[(S.profiles.indexOf(S.profile) + 1) % S.profiles.length];
      else R.toggle(id);
      drawQuick();
    }
    function connect(i) {
      const n = S.nets[i], pw = QB.querySelector(`[data-pw="${i}"]`);
      if (n.sec && pw && !pw.value) { S.msg = { ok: false, text: `Could not connect to ${n.ssid}: Secrets were required, but not provided` }; drawQuick(); return; }
      S.inUse = n.ssid; S.expanded = -1; S.msg = { ok: true, text: `Connected to ${n.ssid}` }; R.tog('wifi').sub = n.ssid; R.emit('toggles');
    }
    QW.addEventListener('click', (e) => {
      const t = e.target;
      const more = t.closest('[data-more]'); if (more) { S.page = 'wifi'; S.msg = null; scan(); return; }
      const ti = t.closest('[data-tile]'); if (ti) return tileAction(ti.dataset.tile);
      if (t.closest('[data-out]')) { S.page = 'audio'; return drawQuick(); }
      if (t.closest('[data-back]')) { S.page = 'main'; return drawQuick(); }
      if (t.closest('[data-scan]')) return scan();
      const net = t.closest('[data-net]'); if (net) { const i = +net.dataset.net, n = S.nets[i]; if (n.ssid === S.inUse) return; if (!n.sec) return connect(i); S.expanded = S.expanded === i ? -1 : i; drawQuick(); if (S.expanded === i) QB.querySelector('[data-pw]').focus(); return; }
      const c = t.closest('[data-connect]'); if (c) return connect(+c.dataset.connect);
      const sk = t.closest('[data-sink]'); if (sk) { S.sink = sk.dataset.sink; return drawQuick(); }
      const ico = t.closest('[data-slico]'); if (ico) { if (ico.dataset.slico === 'volume') { R.state.muted = !R.state.muted; R.emit('level', 'volume', R.state.volume); drawQuick(); } else if (ico.dataset.slico === 'mic') { S.micMuted = !S.micMuted; drawQuick(); } return; }
      const md = t.closest('[data-media]'); if (md) { const a = md.dataset.media; if (RO.media && RO.media[a === 'play' ? 'toggle' : a]) RO.media[a === 'play' ? 'toggle' : a](); else if (a === 'play') S.playing = !S.playing; return drawQuick(); }
      const qs = t.closest('[data-qs]'); if (qs) {
        const k = qs.dataset.qs; RO.pop.close('quick');
        if (k === 'settings') R.wm.open('control');
        else if (k === 'lock') RO.lock();
        else RO.pop.toggle('launcher', true);   // the real power button opens the start menu (its power row)
      }
    });
    QW.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-tile]')) { e.preventDefault(); tileAction(e.target.dataset.tile); }
      if (e.key === 'Enter' && e.target.matches('[data-pw]')) connect(+e.target.dataset.pw);
    });
    function scan() { S.scanning = true; drawQuick(); setTimeout(() => { S.scanning = false; if (RO.pop.isOpen('quick')) drawQuick(); }, 900); }

    // ---- RivenSlider behaviour: drag, wheel, arrow keys (moved(value) per step)
    function slideTo(el, v, emit) {
      const from = +el.dataset.from, to = +el.dataset.to; v = R.clamp(emit ? Math.round(v / 5) * 5 : Math.round(v), from, to);   // step 5, like RivenSlider
      el.dataset.v = v; el.style.setProperty('--f', (v - from) / (to - from)); el.querySelector('.ro-sl-val').textContent = v; el.setAttribute('aria-valuenow', v);
      if (!emit) return;
      const id = el.dataset.sl;
      if (id === 'volume' || id === 'brightness') R.setLevel(id, v); else if (id === 'mic') S.mic = v;
    }
    function fromX(el, x) { const r = el.querySelector('.ro-sl-track').getBoundingClientRect(); const f = R.clamp((x - r.left - 7) / Math.max(1, r.width - 14), 0, 1); return +el.dataset.from + f * (+el.dataset.to - +el.dataset.from); }
    QW.addEventListener('pointerdown', (e) => {
      const tr = e.target.closest('.ro-sl-track'); if (!tr) return;
      const el = tr.closest('.ro-sl'); e.preventDefault(); el.classList.add('drag'); slideTo(el, fromX(el, e.clientX), true);
      const mv = (ev) => slideTo(el, fromX(el, ev.clientX), true);
      const up = () => { el.classList.remove('drag'); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
      addEventListener('pointermove', mv); addEventListener('pointerup', up);
    });
    QW.addEventListener('wheel', (e) => { const el = e.target.closest('.ro-sl'); if (!el) return; e.preventDefault(); slideTo(el, +el.dataset.v + (e.deltaY < 0 ? 5 : -5), true); }, { passive: false });
    QW.addEventListener('keydown', (e) => { const el = e.target.closest('.ro-sl'); if (!el || !/^Arrow(Left|Right)$/.test(e.key)) return; e.preventDefault(); slideTo(el, +el.dataset.v + (e.key === 'ArrowRight' ? 5 : -5), true); });
    R.on('level', (k, v) => {
      osd(k, v, k === 'volume' && R.state.muted);
      const el = QB.querySelector(`[data-sl="${k}"]`); if (el && !el.classList.contains('drag')) slideTo(el, v, false);
    });
    R.on('toggles', () => { RO.pop.redraw('quick'); RO.pop.redraw('notif'); });
    R.on('pref', (k) => { if (k === 'performance' || k === 'nightLight') RO.pop.redraw('quick'); });
    R.on('wins', () => { if (RO.pop.isOpen('quick') && S.page === 'main' && !!QB.querySelector('.ro-q-media') !== mediaOn()) drawQuick(); });

    // ============================================================ NOTIFICATION CENTER (NotificationCenter.qml)
    const NW = $('.ro-notif');
    NW.innerHTML = `<div class="ro-pn"></div>`;
    const NB = NW.firstChild;
    RO.pop.register('notif', NW, () => { if (!RO.pop.isOpen('notif')) S.month = new Date(); drawNotif(); });

    function card(n, popup) {
      const crit = n.urgency === 'critical' || n.urgency === 2;
      const app = n.sim ? 'RIVEN Preview' : (n.app || 'Notification');
      const title = n.sim && /prototype/i.test(n.title || '') ? 'Not part of the preview' : (n.title || '');
      const acts = n.actions || [];
      return `<div class="ro-nc${popup ? ' pop' : ''}${crit ? ' crit' : ''}" data-nid="${esc(n.id)}">
        <span class="ro-nc-ico">${I(n.icon || 'bell', 18)}</span>
        <div class="ro-nc-col"><div class="ro-nc-app"><span>${esc(app)}</span><i>·</i><time>${hhmm(n.t)}</time></div>
          <b class="ro-nc-title" data-text="${esc(title)}">${esc(title)}</b>${n.body ? `<p>${esc(n.body)}</p>` : ''}
          ${acts.length ? `<div class="ro-nc-acts">${acts.map((a, i) => `<button data-act="${i}">${esc(a.label)}</button>`).join('')}</div>` : ''}</div>
        <button class="ro-nc-x" data-x aria-label="Dismiss">${I('close', 12)}</button></div>`;
    }
    function drawNotif() {
      const today = new Date(), m = S.month, y = m.getFullYear(), mo = m.getMonth();
      const first = (new Date(y, mo, 1).getDay() + 6) % 7, days = new Date(y, mo + 1, 0).getDate(), rows = Math.ceil((first + days) / 7);
      const isThis = today.getMonth() === mo && today.getFullYear() === y;
      const list = R.state.notifications, dnd = !!R.state.dnd;
      NB.innerHTML = `<div class="ro-n-head"><div><b>${fmt(today, { weekday: 'long' })}</b><span>${fmt(today, { day: 'numeric', month: 'long', year: 'numeric' })}</span></div>
          <button class="ro-n-focus${dnd ? ' on' : ''}" data-focus>${I('moon', 13)}<span>${dnd ? 'Focus on' : 'Focus'}</span></button></div>
        <div class="ro-cal${innerHeight < 900 ? ' short' : ''}"><div class="ro-cal-bar"><b>${fmt(m, { month: 'long', year: 'numeric' })}</b><button data-mon="-1" aria-label="Previous month">${I('left', 13)}</button><button data-mon="1" aria-label="Next month">${I('right', 13)}</button></div>
          <div class="ro-cal-grid">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => `<i>${x}</i>`).join('')}${Array.from({ length: rows * 7 }, (_, i) => { const d = i - first + 1, inM = d >= 1 && d <= days; return `<span class="${inM && isThis && d === today.getDate() ? 'today' : ''}">${inM ? d : ''}</span>`; }).join('')}</div></div>
        <div class="ro-n-lhead"><b>Notifications</b>${list.length ? '<button data-clear>Clear all</button>' : ''}</div>
        <div class="ro-n-list">${list.length ? list.map((n) => card(n, false)).join('') : `<div class="ro-n-empty">${I('bell', 22)}<span>You're all caught up</span></div>`}</div>`;
    }
    NW.addEventListener('click', (e) => {
      const t = e.target;
      if (t.closest('[data-focus]')) { R.toggle('dnd'); return; }
      const mon = t.closest('[data-mon]'); if (mon) { S.month = new Date(S.month.getFullYear(), S.month.getMonth() + +mon.dataset.mon, 1); return drawNotif(); }
      if (t.closest('[data-clear]')) return R.clearNotifications();
      const c = t.closest('[data-nid]'); if (!c) return;
      const n = R.state.notifications.find((x) => String(x.id) === c.dataset.nid);
      if (t.closest('[data-x]')) return R.dismiss(c.dataset.nid);
      const a = t.closest('[data-act]'); if (a && n) { const act = n.actions[+a.dataset.act]; RO.pop.close('notif'); R.dismiss(n.id); act && act.run && act.run(); }
    });
    R.on('notifications', () => RO.pop.redraw('notif'));

    // ============================================================ POP-UPS (NotificationPopups.qml + NotificationCard popup)
    const TW = $('#ro-toasts');
    TW.classList.add('ro-popups');
    const GLYPHS = '▓▒░<>/\\|=+*#%01ΣΔΞ';
    function decrypt(el) {   // DecryptText.qml: 260 ms, 30 ms frames
      const target = el.dataset.text || ''; if (reduced() || !target) return;
      let f = 0; const frames = Math.max(1, Math.round(260 / 30));
      const tick = () => {
        f++; const solved = Math.floor(target.length * f / frames); let s = target.slice(0, solved);
        for (let i = solved; i < target.length; i++) s += target[i] === ' ' ? ' ' : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        el.textContent = f >= frames ? target : s; if (f < frames) setTimeout(tick, 30);
      };
      tick();
    }
    function popup(n) {
      const el = R.el(card(n, true)); TW.prepend(el);
      decrypt(el.querySelector('.ro-nc-title'));
      const crit = n.urgency === 'critical' || n.urgency === 2;
      const ms = (n.body || '').length > 120 ? 8000 : 5500;   // src/notifications.cpp; critical ones stay
      let timer = null;
      const kill = () => { clearTimeout(timer); if (el.classList.contains('out')) return; el.classList.add('out'); setTimeout(() => el.remove(), RO.ms('base') + 20); };
      const arm = () => { if (!crit) timer = setTimeout(kill, ms); };
      el.addEventListener('mouseenter', () => clearTimeout(timer));
      el.addEventListener('mouseleave', arm);
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-x]')) return kill();
        const a = e.target.closest('[data-act]'); if (a) { const act = n.actions[+a.dataset.act]; kill(); act && act.run && act.run(); return; }
        kill();   // click = default action, then the popup goes
      });
      arm();
      while (TW.children.length > 5) TW.lastChild.remove();
    }
    R.on('toast', popup);

    // first start: the history the real shell would have collected (no pop-ups)
    if (!R.state.notifications.length) {
      const now = Date.now();
      R.state.notifications.push(
        { id: R.uid('n'), t: now - 3 * 60e3, app: 'Update Center', icon: 'update', title: '12 updates', body: '', urgency: 'normal', actions: [] },
        { id: R.uid('n'), t: now - 9 * 60e3, app: 'LibreWolf', icon: 'browser', title: 'Download finished: debian-13.2.0-amd64-netinst.iso', body: 'The file was saved to ~/Downloads. It is 754 MB and passed its checksum.', urgency: 'normal',
          actions: [{ label: 'Open file', run: () => R.sim('Opening the ISO would hand it to its default application.') }, { label: 'Show in folder', run: () => R.wm.open('files') }] });
      R.emit('notifications', R.state.notifications);
    }

    // ============================================================ OSD (OsdOverlay.qml)
    const OW = $('.ro-osd');
    OW.innerHTML = `<span class="ro-osd-ico"></span><i class="ro-osd-lvl"><b></b></i><span class="ro-osd-num"></span>`;
    let osdT = null;
    function osd(kind, v, muted, keep) {
      OW.hidden = false; OW.classList.toggle('muted', !!muted);
      OW.querySelector('.ro-osd-ico').innerHTML = I(kind === 'brightness' ? 'sun' : (muted || !v ? 'mute' : 'volume'), 18);
      OW.querySelector('.ro-osd-lvl b').style.transform = `scaleX(${R.clamp(v / 100, 0, 1)})`;
      OW.querySelector('.ro-osd-num').textContent = v;
      requestAnimationFrame(() => OW.classList.add('on'));
      clearTimeout(osdT); if (keep) return; osdT = setTimeout(() => { OW.classList.remove('on'); setTimeout(() => { if (!OW.classList.contains('on')) OW.hidden = true; }, 200); }, 1800);
    }
    RO.osd = osd;

    // ============================================================ CLIPBOARD + EMOJI (Clipboard.qml)
    const CW = $('.ro-clip');
    CW.innerHTML = `<div class="ro-pn"><div class="ro-cb-head"><div class="ro-cb-seg"><button data-tab="emoji">Emoji</button><button data-tab="clipboard">Clipboard</button></div><button class="ro-cb-clear" data-clipclear>Clear all</button></div>
      <label class="ro-cb-search">${I('search', 15)}<input type="text" spellcheck="false" aria-label="Search"></label><div class="ro-cb-body"></div></div>`;
    const CB = CW.querySelector('.ro-cb-body'), CI = CW.querySelector('input');
    RO.pop.register('clip', CW, () => { if (!RO.pop.isOpen('clip')) { S.q = ''; S.sel = 0; CI.value = ''; } drawClip(); }, { focus: 'input' });
    let EMO = null;
    const emoji = () => EMO || (EMO = [].concat(...EMOJI_DATA.map((s, c) => s.split('\n').map((l) => { const t = l.indexOf('\t'); return [l.slice(0, t), l.slice(t + 1), c]; }))));
    const CATS = ['😀', '👋', '🐶', '🍔', '✈️', '⚽', '💡', '❤️', '🏁'];
    const shownClip = () => S.clip.map((it, i) => Object.assign({ index: i }, it)).filter((it) => !S.q || it.text.toLowerCase().includes(S.q.toLowerCase()));
    function openClip(tab) {
      if (RO.pop.isOpen('clip')) { if (S.tab === tab) return RO.pop.close('clip'); S.tab = tab; drawClip(); CI.focus(); return; }
      S.tab = tab; RO.pop.toggle('clip', true);
    }
    RO.clip = openClip;
    function drawClip() {
      const em = S.tab === 'emoji';
      CW.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === S.tab));
      CW.querySelector('[data-clipclear]').hidden = em || !S.clip.length;
      CI.placeholder = em ? 'Search emoji' : 'Search what you copied';
      drawClipBody();
    }
    function drawClipBody() {
      if (S.tab === 'emoji') {
        const q = S.q.trim().toLowerCase();
        const list = q ? emoji().filter((e) => e[1].includes(q)).slice(0, 400) : emoji().filter((e) => e[2] === S.cat);
        CB.className = 'ro-cb-body emoji';
        CB.innerHTML = `${q ? '' : `<div class="ro-cb-cats">${CATS.map((c, i) => `<button class="${i === S.cat ? 'on' : ''}" data-cat="${i}" title="${esc(['Smileys & Emotion', 'People & Body', 'Animals & Nature', 'Food & Drink', 'Travel & Places', 'Activities', 'Objects', 'Symbols', 'Flags'][i])}">${c}</button>`).join('')}</div><hr>`}
          <div class="ro-cb-grid">${list.length ? list.map((e) => `<button data-emo="${e[0]}" title="${esc(e[1].split(' ').slice(0, 4).join(' '))}">${e[0]}</button>`).join('') : '<p class="ro-cb-none">No emoji match</p>'}</div>
          <p class="ro-cb-hint">Click to copy, then paste with Ctrl+V</p>`;
      } else {
        const list = shownClip(); S.sel = R.clamp(S.sel, 0, Math.max(0, list.length - 1));
        CB.className = 'ro-cb-body clip';
        CB.innerHTML = list.length ? list.map((it, i) => `<div class="ro-cb-row${i === S.sel ? ' sel' : ''}" data-ci="${it.index}"><span class="${/[{};$<>]/.test(it.text) ? 'mono' : ''}">${esc(it.text.length > 400 ? it.text.slice(0, 400) + '…' : it.text)}</span>
            <span class="ro-cb-tools"><button class="${it.pinned ? 'pinned' : ''}" data-pin="${it.index}" aria-label="Pin">${I('pin', 13)}</button><button data-del="${it.index}" aria-label="Forget">${I('close', 13)}</button></span></div>`).join('')
          : `<p class="ro-cb-none">${S.q ? 'Nothing matches' : 'Copy something and it shows up here.<br>Nothing is saved to disk.'}</p>`;
      }
    }
    function addClip(text) { if (!text) return; S.clip = S.clip.filter((c) => c.text !== text || c.pinned); if (!S.clip.some((c) => c.text === text)) S.clip.unshift({ text }); if (S.clip.length > 50) S.clip.pop(); }
    function pickClip(i) { const it = S.clip[i]; if (!it) return; copyReal(it.text); if (!it.pinned) { S.clip.splice(i, 1); S.clip.unshift(it); } RO.pop.close('clip'); }
    function pickEmoji(e) { copyReal(e); addClip(e); RO.pop.close('clip'); }
    CW.addEventListener('click', (e) => {
      const t = e.target;
      const tab = t.closest('[data-tab]'); if (tab) { S.tab = tab.dataset.tab; drawClip(); CI.focus(); return; }
      if (t.closest('[data-clipclear]')) { S.clip = S.clip.filter((c) => c.pinned); return drawClip(); }
      const cat = t.closest('[data-cat]'); if (cat) { S.cat = +cat.dataset.cat; drawClipBody(); CB.querySelector('.ro-cb-grid').scrollTop = 0; return; }
      const em = t.closest('[data-emo]'); if (em) return pickEmoji(em.dataset.emo);
      const pin = t.closest('[data-pin]'); if (pin) { const it = S.clip[+pin.dataset.pin]; it.pinned = !it.pinned; return drawClipBody(); }
      const del = t.closest('[data-del]'); if (del) { S.clip.splice(+del.dataset.del, 1); return drawClip(); }
      const row = t.closest('[data-ci]'); if (row) return pickClip(+row.dataset.ci);
    });
    CI.addEventListener('input', () => { S.q = CI.value; S.sel = 0; drawClipBody(); });
    CI.addEventListener('keydown', (e) => {
      const em = S.tab === 'emoji', list = em ? null : shownClip();
      if (e.key === 'ArrowDown' && !em) { e.preventDefault(); S.sel = Math.min(S.sel + 1, list.length - 1); drawClipBody(); }
      else if (e.key === 'ArrowUp' && !em) { e.preventDefault(); S.sel = Math.max(0, S.sel - 1); drawClipBody(); }
      else if (e.key === 'Enter') { e.preventDefault(); if (em) { const f = CB.querySelector('[data-emo]'); if (f) pickEmoji(f.dataset.emo); } else if (list[S.sel]) pickClip(list[S.sel].index); }
      else if (e.key === 'Delete' && !em && !CI.value && list[S.sel]) { S.clip.splice(list[S.sel].index, 1); drawClip(); }
      else if (e.key === 'Escape') RO.pop.close('clip');
    });
    // text copied anywhere in the preview lands in the history (what wl-clipboard does on RIVEN)
    document.addEventListener('copy', () => setTimeout(() => { const s = String(window.getSelection() || '').trim(); if (s) { addClip(s); RO.pop.redraw('clip'); } }, 0));

    // ============================================================ SNAP LAYOUTS (SnapLayouts.qml)
    const SW = $('.ro-snap');
    SW.classList.add('ro-pop');
    const LAYOUTS = [
      [['Left Half', 0, 0, .5, 1], ['Right Half', .5, 0, .5, 1]],
      [['Left Two Thirds', 0, 0, .667, 1], ['Right Third', .667, 0, .333, 1]],
      [['Left Third', 0, 0, .333, 1], ['Center Third', .333, 0, .334, 1], ['Right Third', .667, 0, .333, 1]],
      [['Top Left', 0, 0, .5, .5], ['Top Right', .5, 0, .5, .5], ['Bottom Left', 0, .5, .5, .5], ['Bottom Right', .5, .5, .5, .5]],
      [['Left Half', 0, 0, .5, 1], ['Top Right', .5, 0, .5, .5], ['Bottom Right', .5, .5, .5, .5]],
      [['Left Quarter', 0, 0, .25, 1], ['Right Three Quarters', .25, 0, .75, 1]],
    ];
    const ZONE_NAME = { 'Left Half': 'Left half', 'Right Half': 'Right half', 'Left Two Thirds': 'Left two thirds', 'Right Third': 'Right third', 'Left Third': 'Left third', 'Center Third': 'Middle third',
      'Top Left': 'Top left', 'Top Right': 'Top right', 'Bottom Left': 'Bottom left', 'Bottom Right': 'Bottom right', 'Left Quarter': 'Left quarter', 'Right Three Quarters': 'Right three quarters' };
    const HINT = 'Click where the window you were using should go';
    function drawSnap() {
      SW.innerHTML = `<div class="ro-pn"><div class="ro-sn-head"><b>Snap layouts</b><kbd>Super+Z</kbd></div>
        <div class="ro-sn-grid">${LAYOUTS.map((lay, li) => `<div class="ro-sn-lay">${lay.map((z, zi) => `<i data-z="${li}:${zi}" style="left:${7 + z[1] * 154}px;top:${7 + z[2] * 90}px;width:${z[3] * 154 - 4}px;height:${z[4] * 90 - 4}px"></i>`).join('')}</div>`).join('')}</div>
        <p class="ro-sn-hint">${HINT}</p></div>`;
    }
    RO.pop.register('snap', SW, drawSnap);
    RO.snapLayouts = (show) => RO.pop.toggle('snap', show == null ? undefined : !!show);
    SW.addEventListener('mouseover', (e) => {
      const z = e.target.closest('[data-z]'), h = SW.querySelector('.ro-sn-hint'); if (!h) return;
      SW.querySelectorAll('.ro-sn-lay').forEach((l) => l.classList.toggle('hot', !!z && l.contains(z)));
      if (z) { const [li, zi] = z.dataset.z.split(':').map(Number); h.textContent = ZONE_NAME[LAYOUTS[li][zi][0]]; h.classList.add('on'); } else { h.textContent = HINT; h.classList.remove('on'); }
    });
    SW.addEventListener('click', (e) => {
      const z = e.target.closest('[data-z]'); if (!z) return;
      const [li, zi] = z.dataset.z.split(':').map(Number), zone = LAYOUTS[li][zi];
      RO.pop.close('snap');
      const w = R.wm.focused; if (!w || w.min) return;
      const quick = { 'Left Half': 'left', 'Right Half': 'right', 'Top Left': 'tl', 'Top Right': 'tr', 'Bottom Left': 'bl', 'Bottom Right': 'br' }[zone[0]];
      if (quick) return R.wm.snapTo(w, quick);
      const a = R.wm.area();
      if (!w.snap) w.pre = { x: w.x, y: w.y, w: w.w, h: w.h };
      w.snap = 'zone'; w.max = false; w.el.classList.remove('rv-max'); w.el.classList.add('rv-animating'); setTimeout(() => w.el.classList.remove('rv-animating'), 260);
      [w.x, w.y, w.w, w.h] = [a.x + zone[1] * a.w, a.y + zone[2] * a.h, zone[3] * a.w, zone[4] * a.h].map(Math.round);
      Object.assign(w.el.style, { left: w.x + 'px', top: w.y + 'px', width: w.w + 'px', height: w.h + 'px' }); R.emit('wins');
    });

    // ============================================================ CUSTOMISE POPOVER (kept from phase 1)
    $('.ro-custom').classList.add('ro-glass', 'ro-e2');
    RO.pop.register('custom', $('.ro-custom'), drawCustom);
    function drawCustom() {
      const C = $('.ro-custom');
      C.innerHTML = `<div class="ro-c-head"><b>Customise</b><button class="rv-icon-btn" data-close aria-label="Close">${I('close', 15)}</button></div>
        <h4>Wallpaper</h4><div class="ro-c-walls">${R.wallpaperList().map((w) => `<button class="${w.id === R.state.wallpaper ? 'on' : ''}" data-wall="${w.id}" title="${esc(w.name)}" style="background:${w.css || `url('${w.url}') center/cover`}"></button>`).join('')}</div>
        <h4>Accent</h4><div class="ro-c-acc">${R.accents.map((a) => `<button class="${a.hex.toLowerCase() === R.state.accent.toLowerCase() ? 'on' : ''}" style="--c:${a.hex}" data-acc="${a.hex}" title="${a.name}"></button>`).join('')}</div>
        <h4>Layout</h4>${R.config.desktopOptions.map((o) => `<div class="ro-c-row"><span>${o.label}</span>${o.type === 'switch' ? R.ui.switch(R.pref(o.id), `data-pref="${o.id}"`) : R.ui.seg(o.options, R.pref(o.id), `data-pref="${o.id}"`)}</div>`).join('')}
        <div class="ro-c-row"><span>Windows</span>${R.ui.seg([['float', 'Floating'], ['tile', 'Tiling']], R.wm.mode, 'data-wm')}</div>
        <button class="rv-btn rv-btn-sm rv-btn-block" data-open>All appearance settings</button>`;
      C.onclick = (e) => {
        if (e.target.closest('[data-close]')) RO.pop.close('custom');
        const w = e.target.closest('[data-wall]'); if (w) { R.setWallpaper(w.dataset.wall); drawCustom(); }
        const a = e.target.closest('[data-acc]'); if (a) { R.setAccent(a.dataset.acc); drawCustom(); }
        if (e.target.closest('[data-open]')) { R.wm.open('control', { args: { page: 'appearance' } }); RO.pop.close('custom'); }
      };
      if (!C.dataset.wired) { C.dataset.wired = 1; C.addEventListener('rv-change', (e) => { const p = e.target.closest('[data-pref]'); if (p) R.setPref(p.dataset.pref, e.detail.value); if (e.target.closest('[data-wm]')) R.wm.setMode(e.detail.value); }); }
    }

    // ============================================================ MENUS (ui/RivenMenu.qml)
    // Same call as the engine: R.ui.menu(x, y, [{ label|text, icon, hint, run|action, disabled, danger, sub, checked } | '-' | { separator: true }]).
    const ui = R.ui;
    ui.menu = function (x, y, items) {
      ui.closeMenu();
      items = (items || []).filter(Boolean);
      const sep = (it) => it === '-' || it.separator;
      const m = R.el(`<div class="rv-menu ro-menu" role="menu" tabindex="-1">${items.map((it, i) => sep(it) ? '<hr>' : `<button role="menuitem" tabindex="-1" data-i="${i}" class="${it.danger ? 'danger' : ''}${it.sub ? ' two' : ''}" ${it.disabled || it.enabled === false ? 'disabled' : ''}>
        ${it.icon ? I(it.icon, 16, 'ro-m-ico') : ''}<span><b>${esc(it.label || it.text || '')}</b>${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</span>${it.hint ? `<kbd>${esc(it.hint)}</kbd>` : ''}${it.checked ? I('check', 14, 'ro-m-tick') : ''}</button>`).join('')}</div>`);
      document.body.appendChild(m);
      const r = m.getBoundingClientRect();
      m.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px';
      m.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
      const btns = [...m.querySelectorAll('button:not(:disabled)')];
      let cur = -1;
      const run = (b) => { const it = items[+b.dataset.i]; ui.closeMenu(); (it.run || it.action || (() => {}))(); };
      m.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b && !b.disabled) run(b); });
      m.addEventListener('mousemove', () => { if (cur >= 0) { btns[cur].classList.remove('kb'); cur = -1; } });
      m.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (cur >= 0) btns[cur].classList.remove('kb'); cur = (cur + (e.key === 'ArrowDown' ? 1 : -1) + btns.length) % btns.length; btns[cur].classList.add('kb'); }
        else if (e.key === 'Enter' && cur >= 0) { e.preventDefault(); run(btns[cur]); }
        else if (e.key === 'Escape') { e.stopPropagation(); ui.closeMenu(); }
      });
      m.focus({ preventScroll: true });
      setTimeout(() => document.addEventListener('pointerdown', ui._menuAway = (e) => { if (!m.contains(e.target)) ui.closeMenu(); }, true), 0);
      return m;
    };

    // desktop right-click (qml/Background.qml desktopMenu)
    function desktopMenu(x, y) {
      ui.menu(x, y, [
        { label: 'Personalize', icon: 'image', run: () => R.wm.open('control', { args: { page: 'appearance' } }) },
        { label: 'Display settings', icon: 'display', run: () => R.wm.open('control', { args: { page: 'display' } }) },
        { label: 'Next wallpaper', icon: 'refresh', run: () => { const l = R.wallpaperList(); const i = l.findIndex((w) => w.id === R.state.wallpaper); R.setWallpaper(l[(i + 1) % l.length].id); } },
        { label: 'Widgets…', icon: 'grid', run: () => { const W = RO.widgets; if (W && W.openGallery) W.openGallery(); else if (RO.openWidgetGallery) RO.openWidgetGallery(); else R.setPref('widgets', true); } },
        '-',
        { label: 'Open Terminal', icon: 'terminal', run: () => R.wm.open('terminal', { forceNew: true }) },
        { label: 'Control Center', icon: 'settings', run: () => R.wm.open('control') },
      ]);
    }
    RO.desktopMenu = desktopMenu;
    desk.addEventListener('contextmenu', (e) => {
      if (e.defaultPrevented || e.target.closest('.rv-win, .ro-panel, .ro-pop, .rv-menu, #ro-toasts, input, textarea')) return;
      e.preventDefault(); RO.pop.closeAll(); desktopMenu(e.clientX, e.clientY);
    });

    // ============================================================ KEYS (src/shellmanager.cpp global shortcuts)
    const ACT = {
      quick: () => RO.pop.toggle('quick'), notif: () => RO.pop.toggle('notif'),
      clip: () => openClip('clipboard'), emoji: () => openClip('emoji'), snap: () => RO.pop.toggle('snap'),
    };
    RO.key('alt+a', ACT.quick); RO.key('alt+n', ACT.notif); RO.key('alt+v', ACT.clip);
    RO.key('alt+.', ACT.emoji); RO.key('alt+;', ACT.emoji); RO.key('alt+z', ACT.snap);
    // Super+A / N / V / . / ; / Z, for browsers that hand the Windows key to the page (most Linux desktops)
    document.addEventListener('keydown', (e) => {
      if (!e.metaKey || e.ctrlKey || e.altKey || !RO.started || desk.hidden || desk.classList.contains('ro-locked') || !$('#ro-login').hidden) return;
      const f = { a: ACT.quick, n: ACT.notif, v: ACT.clip, '.': ACT.emoji, ';': ACT.emoji, z: ACT.snap }[e.key.toLowerCase()];
      if (f) { e.preventDefault(); e.stopPropagation(); f(); }
    }, true);

    // ============================================================ test hooks
    // ?ui=emoji|clipboard|osd|menu|popups|wifi|sound; a comma list (?ui=quick,snap,osd,menu,popups) shows several
    // of this module's surfaces at once for one screenshot (single popover names are opened by base).
    const SHOW = { quick: [QW, () => { S.page = 'main'; drawQuick(); }], notif: [NW, drawNotif], clip: [CW, drawClip], snap: [SW, drawSnap] };
    function force(name) { const [el, draw] = SHOW[name]; draw(); el.hidden = false; requestAnimationFrame(() => el.classList.add('on')); }
    R.on('ro:desktop', () => {
      const list = (Q.get('ui') || '').split(',').filter(Boolean); if (!list.length) return;
      // headless screenshots run on virtual time, which freezes CSS transitions half-way: test URLs show the end state
      document.documentElement.classList.add('ro-still');
      setTimeout(() => list.forEach((u) => {
        if (list.length > 1 && SHOW[u]) force(u);
        else if (u === 'emoji' || u === 'clipboard') { if (list.length > 1) { S.tab = u; force('clip'); } else openClip(u); }
        else if (u === 'osd') osd('volume', 64, false, true);
        else if (u === 'menu') desktopMenu(Math.round(innerWidth * 0.42), Math.round(innerHeight * 0.38));
        else if (u === 'wifi' || u === 'sound') { if (list.length > 1) force('quick'); else RO.pop.toggle('quick', true); S.page = u === 'wifi' ? 'wifi' : 'audio'; drawQuick(); }
        else if (u === 'popups') {
          const L = R.state.notifications.slice(0, 2);
          if (L[1]) popup(L[1]);
          R.notify({ app: 'RIVEN', icon: 'disk', title: 'The system disk is almost full', body: '3.2 GB free. Delete old snapshots in Settings, Backup & recovery, or remove files you no longer need.', urgency: 'critical' });
          if (L[0]) popup(L[0]);
        }
      }), 650);
    });
  });
})();
