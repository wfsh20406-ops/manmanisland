'use strict';
/* ===== 居民的日子：更多對話、好感劇情、生日、串門子 ===== */
const BDAY = { doudou: [1, 9], mixiang: [2, 22], heitang: [3, 12], yuyuan: [4, 7], luming: [5, 21], bingkuai: [6, 13], fengfeng: [7, 30], guaji: [8, 18], mianmian: [9, 5], tangyuan: [10, 16], hupi: [11, 11], youyou: [12, 28] };
const LIKEN = { fruit: '水果', fish: '魚', flower: '花', shell: '貝殼', bug: '蟲', veg: '蔬菜' };
const CHAT2 = {
  doudou: ['我量過了，從碼頭跑到瀑布，剛好是一首歌的時間。', '下坡的時候不要踩煞車。這是我跌倒三次學到的……不對，學到相反的。', '我今天的早操是追自己的尾巴，追到了，很暈。', '橋上跑起來有鼓聲，叩叩叩叩，超有精神！', '如果有人在島上掉了一隻左腳的襪子，那是我的。', '你有沒有發現，跑步的時候風都是涼的？所以夏天要跑快一點！', '我幫每一塊石頭都取了名字。那顆叫阿硬。', '運動完要喝水，喝水之前要先運動。所以我現在很渴。'],
  mixiang: ['我把午睡分成三段：睡前、睡中、睡後。', '長椅第二塊木板最暖，不要跟別人說。', '剛才有一隻蝴蝶停在我鼻子上，我們對看了好久。', '我沒有在躲誰，我只是剛好坐在樹後面。', '會打呼嚕不是缺點，是內建的音樂。', '魚躍出水面的那一下，我心也跳了一下。', '今天的雲有一朵很像鮪魚。我看著它走遠，有點難過。', '紙箱比沙發好坐。這件事科學還解釋不了。'],
  heitang: ['我在數蜜蜂。數到七的時候，牠們換位置了。', '早上的草地有露水，躺下去會叫一聲，然後就很舒服。', '我煮東西都不看時間，聞到香味就是好了。', '昨天搬石頭，搬到一半忘記要搬去哪裡，就坐在上面了。', '花開的時候沒有聲音，可是我覺得有。', '有些話我想很久才說，想著想著，天就黑了。', '你慢慢來沒關係，我也是慢慢來的。', '抱起來最舒服的樹在池塘旁邊，第二棵。'],
  yuyuan: ['今天的髮型是「剛睡醒的雲」，特別設計過的！', '我練習在月光下旋轉，結果把星星轉暈了！', '等我出名了，第一張唱片的封面要用你家門口拍！', '我把水桶倒過來當鼓，全島最好的那顆是阿濤的，他還不知道。', '唱高音的秘訣：想像前面有一整排紅蘿蔔！', '你有沒有聽過花開的歌？啦——就是這個音！', '下次煙火的時候，我要站在橋的正中間唱！', '有時候沒人聽也沒關係，螃蟹會打拍子。'],
  luming: ['我把海浪的次數記下來了，然後發現沒有人需要這個數字。', '一本書最好的部分，是夾在裡面的那片葉子。', '有人問我在等什麼。我說，等一個適合的形容詞。', '路是走的人決定的，不過你鋪得很好看。', '孤單跟安靜，看起來像雙胞胎，其實不熟。', '我的角有時候會勾到晾衣繩，那天就會很有生活感。', '每顆貝殼都是一封沒有寫字的信。', '今天的風有舊書的味道，可能要下雨了。'],
  bingkuai: ['……我沒有在練習打招呼。', '這座島的冰塊用得太快了。不是說我，是說真的冰塊。', '滑倒跟滑行的差別，在表情。', '……你吃飯了沒。隨便問的。', '浪大的時候我會去看海。它比我會生氣。', '我不怕黑。我只是喜歡離路燈近一點。', '領結歪了要說。不要忍笑。', '……昨天的事，謝了。什麼事你自己想。'],
  fengfeng: ['顏色不會打架，是搭配的人在打架，呵呵。', '你的門口很有潛力，差一盆花和一點自信。', '我每天換一條圍巾，心情就會跟著換季。', '舊的東西不要急著丟，放遠一點看，常常就變成風格了。', '今天的重點是袖口。沒有人注意到，但是我知道。', '逛商店要先看最上面那排，好東西都怕高。', '把房子漆亮一點，連信都會變多喔。', '時髦就是，明明很冷也要說剛剛好。……哈啾。'],
  guaji: ['我發明了一種新的跳法，叫做「忘記怎麼落地」。', '為什麼海是鹹的？因為魚都在裡面流汗，呱！', '我去報名歌唱比賽，評審說我很有「蛙」力。', '今天的天氣是晴時多雲，偶爾有我。', '我把荷葉當雨傘，結果荷葉說它也怕淋濕。', '有一天我不好笑了，你要提醒我。不過那天不會來，呱哈哈！', '石頭、剪刀、布，我永遠出布，因為我手指張開比較帥。', '我跟影子比賽誰先跳起來，目前平手三百次。'],
  mianmian: ['毛線球滾走的時候，不要追，等它自己累。', '每個人都有一個適合的顏色，你的我還在想。', '下雨的聲音很適合織直線，打雷就只能織花樣了。', '我替路燈織了一條圍巾，它看起來比較不孤單了。', '抱枕要拍三下，它才會醒過來。', '如果你累了，坐下來就好，不用說原因。', '昨天織錯一排，後來發現錯的那排最好看。', '早上的茶要用雙手捧，才算開始一天。'],
  tangyuan: ['我夢到一張很大的床，醒來發現是草地。也不差。', '菜園最重要的工具是耐心，第二重要的是叉子。', '你有沒有試過把南瓜抱著睡？形狀很剛好。', '我正在進行一項研究：坐著睡跟躺著睡，哪個比較餓。', '走太快會錯過點心時間。', '有人說我懶，我想反駁，可是要站起來。', '湯的靈魂是最後加的那一點點鹽，和第一個喝的人。', '竹子最好吃的地方是第三節，專業的都知道。'],
  hupi: ['我今天對自己說了三十次「加油」，第三十一次有回音！', '輸了就再比一次！贏了也再比一次！', '長大以後的夢想？我現在就在做了！就是現在！', '昨天的我已經追不上今天的我了！', '流汗的時候，覺得自己在發光。真的有在發光嗎？', '你要是沒力氣了，我可以借你一半！我有很多！', '瀑布下面站三分鐘，什麼煩惱都會沖走，連毛巾也是！', '喊口號要用肚子的力量！喝——！嚇到你了嗎？'],
  youyou: ['今天寫了一首短的：天亮。還早。再睡。', '樹洞裡住著昨天的風。', '我把名字寫在沙灘上，海看完就收走了。', '月亮不說話，可是每次都在聽。', '打哈欠的時候，嘴巴裡會飛出一點點夢。', '葉子的背面，寫著夏天。', '慢慢吃，慢慢走，慢慢島。這個名字我很喜歡。', '有人送我一個形容詞，我捨不得用。'],
};
for (const k in CHAT2) CHAT[k].push(...CHAT2[k]);

/* ----- 好感劇情：每位居民三段，照好感度慢慢解鎖 -----
   at 需要的好感；need 要幫忙帶的東西；q/a 選項與回應；g 謝禮 */
const STORY = {
  doudou: [
    { t: '第四圈', at: 20, L: ['其實我有一本祕密筆記，寫的是繞島跑一圈的時間。', '最好的紀錄，是被一隻蝴蝶打斷的那次。我追牠去了。', '你覺得我應該專心跑，還是追蝴蝶？'], q: ['專心跑', '追蝴蝶'], a: [['對！紀錄就是要拿來破的！', '不過如果蝴蝶真的很漂亮，我可以停三秒嗎？'], ['我就知道你懂！', '路上遇到的東西，也算成績的一部分嘛！']], g: 'd_donut' },
    { t: '開口笑的鞋', at: 45, L: ['我的跑鞋開口笑了。不是比喻，是真的裂開。', '阿濤說墊一塊木片還能跑，可以幫我找木材嗎？'], need: ['mu', 4], D: ['叩、叩、叩，修好了！', '跑起來有木魚的聲音，這下全島都知道我來了！'], g: 'f_qizhi' },
    { t: '用走的一圈', at: 75, L: ['今天早上，我第一次用走的繞島一圈。', '結果看到一堆沒看過的東西：樹洞、小花，還有你家的煙囪。', '原來不是島太小，是我跑太快了。', '這個給你。背面我寫了：和好朋友一起走，時間不計。'] },
  ],
  mixiang: [
    { t: '左邊的位置', at: 20, L: ['那張長椅的左邊，我訂了很久，你知道為什麼嗎？', '因為右邊要留給別人坐。', '一直沒有人來坐，我就一直睡著了。'], q: ['下次我去坐', '你可以躺平用兩個位置'], a: [['……嗯。那我會把毛先拍乾淨。'], ['你怎麼這麼聰明。', '可是這樣就沒有等人的感覺了。']], g: 'd_cocoa' },
    { t: '魚的味道', at: 45, L: ['小時候外婆會把魚烤到皮翹起來，一條分四口吃。', '我試過好多次，都少一個味道。', '可以給我一條剛釣上來的魚嗎？哪一種都好。'], need: ['@fish', 1], D: ['……有了。就是這個味道。', '原來少的不是調味料，是有人把魚拿來給我。'], g: 'f_dunzhu' },
    { t: '有人坐在右邊', at: 75, L: ['昨天下午，你在我旁邊坐了一下，記得嗎？', '你沒有說話，我也沒有睡著。', '那是我最清醒的一個下午。', '這個放你家。想睡的時候看一下，就不會孤單了。'] },
  ],
  heitang: [
    { t: '慢半拍', at: 20, L: ['我講話很慢，大家常常先走掉。', '你有聽完耶。你是不是……有很多時間？'], q: ['我喜歡聽你說', '我也在發呆'], a: [['那我下次……想一個長一點的故事。'], ['哈哈，那我們同一國。', '發呆國，沒有國王，只有椅子。']], g: 'd_pump' },
    { t: '蜜蜂搬家', at: 45, L: ['樹上那窩蜜蜂要搬家，牠們好像喜歡花多的地方。', '我想在門口種一點，可是我種的都長成草。', '可以分我幾朵花嗎？'], need: ['@flower', 3], D: ['牠們來看過了，好像很滿意。', '以後有蜂蜜，我留最上面那層給你。'], g: 'f_huatan' },
    { t: '想了很久的話', at: 75, L: ['有一句話，我想了三個月。', '剛搬來的時候，我以為住一下就會走。', '後來發現，每天早上我都在想，今天會不會遇到你。', '……這樣講會不會太長？我想說的是，謝謝你。'] },
  ],
  yuyuan: [
    { t: '沒有觀眾的演唱會', at: 20, L: ['噓——告訴你一個祕密，我的第一場演唱會，觀眾是零。', '我還是唱完了整整八首！安可也是自己喊的！'], q: ['第二場我會去', '螃蟹也算觀眾'], a: [['真的？真的真的？', '那我要準備你的名字燈牌！'], ['對耶！那天有兩隻螃蟹！', '太好了，所以是兩位！']], g: 'd_cake' },
    { t: '會發光的舞台', at: 45, L: ['我想要一個會閃閃發亮的舞台！', '聽說星星掉下來會變成碎片，撿到的人可以許願。', '如果你有星星碎片，可以借我一片嗎？'], need: ['xing', 1], D: ['好亮！好暖！好想唱歌！', '我把它放在舞台正中間，只要一抬頭就看得到。'], g: 'f_xingdeng' },
    { t: '寫給你的歌', at: 75, L: ['登登！新歌寫好了！歌名叫〈剛好路過〉！', '唱的是一個人，每天都剛好路過我家，然後停下來聽我說話。', '副歌我寫了十七遍，因為每次都寫到哭。', '不准笑！……好啦，可以笑，但是要拍手！'] },
  ],
  luming: [
    { t: '墊桌腳的詩', at: 20, L: ['我拿去墊桌腳的那首詩，昨天又把它拿出來了。', '桌子晃了一下，我忽然覺得，其實寫得還可以。', '你會把不滿意的東西丟掉嗎？'], q: ['先留著', '丟掉重來'], a: [['嗯。時間是很好的編輯。'], ['也是一種勇氣。', '不過桌子會很困擾。']], g: 'yinghuabei' },
    { t: '沒有寄的信', at: 45, L: ['我有一封信，寫給以前住的地方的朋友。', '寫好兩年了，一直覺得少一點什麼。', '如果能放一顆夜光蠑螺進去，也許就不用寫結尾了。'], need: ['yeguang', 1], D: ['剛剛好。', '他打開的時候，會看到我們這邊晚上的顏色。', '……我這就拿去寄。'], g: 'f_shuben' },
    { t: '回信', at: 75, L: ['他回信了。只有一行。', '「那邊好像很好，你好像也很好。」', '我看了很久，想起這兩年，都是你在旁邊。', '下一首詩，我不打算墊桌腳了。'] },
  ],
  bingkuai: [
    { t: '練習中', at: 20, L: ['……你剛剛有聽到嗎？', '我在練習說「早安，今天天氣不錯」。', '太長了。'], q: ['說「早」就好', '我每天陪你練'], a: [['早。', '……這個可以。'], ['……不用每天。', '兩天一次。']], g: 'd_ice' },
    { t: '瓶中信', at: 45, L: ['海邊的瓶子是我放的。每天一支。', '裡面寫的都是別人教我的東西，留著可惜。', '紙快沒了。樹枝可以做紙。……你有的話。'], need: ['zhi', 10], D: ['夠寫到夏天。', '……這件事不要說出去。'], g: 'f_guanzi' },
    { t: '一句長的話', at: 75, L: ['我準備好了。聽好。', '「早安，今天天氣不錯，我很高興你來。」', '……', '說完了。這個拿去，不要一直看我。'] },
  ],
  fengfeng: [
    { t: '第一條圍巾', at: 20, L: ['你問這條圍巾？呵呵，它其實破了三個洞。', '我把洞都繡成了星星，大家就說很時髦。'], q: ['這就是品味', '洞比較好看'], a: [['哎呀，嘴真甜。', '改天幫你搭一套。'], ['說得對。', '沒有破過的東西，通常也沒有故事。']], g: 'baoluo' },
    { t: '櫥窗', at: 45, L: ['我想在家門口做一個小櫥窗，擺這座島的顏色。', '底座要用真的石頭才有重量，幫我找一些好嗎？'], need: ['shi', 6], D: ['擺好了，你看，今天放的是黃昏。', '明天放你釣魚的樣子，呵呵。'], g: 'f_xueqiu' },
    { t: '沒有流行這回事', at: 75, L: ['以前我住在很大的城市，每個禮拜都有新的流行。', '我追得很累，最後連自己喜歡什麼都忘了。', '搬來這裡，你第一天穿的衣服，現在還是很好看。', '我才想起來，喜歡的東西，不會過期。'] },
  ],
  guaji: [
    { t: '講不完的笑話', at: 20, L: ['你知道我為什麼一直講笑話嗎？', '因為停下來的話，會聽到自己在想事情，呱。'], q: ['那我陪你安靜一下', '再講一個'], a: [['…………', '……咦，好像也沒那麼可怕。'], ['從前有一個人，牠聽完一百個笑話都沒有走。', '講完了。謝謝牠。']], g: 'd_burger' },
    { t: '失蹤的觀眾', at: 45, L: ['慘了！我的三隻蟋蟀觀眾少了一隻！', '少一隻就不能算「全場爆滿」了！', '隨便一隻蟲都可以，拜託幫我補位！'], need: ['@bug', 1], D: ['新觀眾入座！全場爆滿！', '牠笑了！我看到牠笑了！呱哈哈！'], g: 'f_daocaoren' },
    { t: '沒有笑點', at: 75, L: ['今天這個不好笑，你先坐好。', '以前我怕大家覺得我無聊，就會離開。', '可是你有好幾次，在我還沒講笑話之前就來了。', '所以……沒有笑點。就是很開心。呱。'] },
  ],
  mianmian: [
    { t: '第二張坐墊', at: 20, L: ['我說要幫全島的椅子織坐墊，其實有點後悔。', '椅子比我想的多好多。', '你覺得我要繼續嗎？'], q: ['慢慢織就好', '我少擺一點椅子'], a: [['嗯。一天一排，也是會到的。'], ['呵呵，不要。', '有很多椅子，表示有很多人會坐下來。']], g: 'd_tea' },
    { t: '染一個藍色', at: 45, L: ['我想染一種天快亮的藍，可是手邊沒有材料。', '聽說稻草泡久一點，會出來很溫柔的底色。', '可以分我一些雜草嗎？別人丟掉的，我覺得很好。'], need: ['cao', 12], D: ['你看，是不是很像早上五點？', '這一塊留給你，天冷的時候蓋。'], g: 'f_yuandi' },
    { t: '最後一張', at: 75, L: ['織完了。全島的椅子都有坐墊了。', '最後一張花最久，因為一直捨不得收針。', '它是你家的。', '以後不管誰來坐，都會先坐到我的「歡迎你」。'] },
  ],
  tangyuan: [
    { t: '床底下的零食', at: 20, L: ['我跟你說，我床底下有緊急糧食。', '可是我每天都覺得很緊急。'], q: ['藏到樹上', '一起吃掉'], a: [['好主意……可是要爬上去。', '算了，還是放床底下。'], ['你是天才。', '吃掉就不用擔心了。']], g: 'sun' },
    { t: '世界第一的湯', at: 45, L: ['我想煮一鍋湯，讓全島的人都睡得很好。', '食譜寫著「很多很多高麗菜」，沒有寫多少。', '先給我 3 顆試試看好不好？'], need: ['cabbage', 3], D: ['咕嘟咕嘟……完成。', '阿濤喝完站著睡著了。成功。'], g: 'f_canzhuo' },
    { t: '不想睡的一天', at: 75, L: ['今天我沒有午睡。', '不是睡不著，是不想錯過。', '你等一下可能會來，我就坐在這裡等。', '你看，真的來了。……好，我現在可以睡了。'] },
  ],
  hupi: [
    { t: '對著海喊', at: 20, L: ['我每天早上都對海喊夢想！', '今天忽然想到，我從來沒問過你的！', '你的夢想是什麼！'], q: ['每天開心過日子', '把島變成最棒的'], a: [['這個好！而且今天就能完成！', '明天再完成一次！'], ['喔喔喔！燃起來了！', '算我一份！我可以搬石頭！']], g: 'd_dinner' },
    { t: '獎盃的位置', at: 45, L: ['我清出一個架子要放獎盃，可是我還沒贏過。', '架子空空的有點刺眼，先放別的好了！', '幫我找鐵礦，我自己打一座練習用的！'], need: ['tie', 4], D: ['鏘鏘！上面寫「一直有在努力」獎！', '看著它，我就覺得明天會贏！'], g: 'f_tongbei' },
    { t: '第八次', at: 75, L: ['跌倒七次，站起來八次，我終於算懂了！', '第八次不是自己站起來的，是有人伸手拉我！', '那個人就是你！', '這個給你！以後換我拉你！'] },
  ],
  youyou: [
    { t: '很短的詩', at: 20, L: ['我的詩都很短，因為寫到一半就睡著了。', '你幫我想下一句好不好。', '「海邊有一張椅子——」'], q: ['「剛好兩個人」', '「風先坐了」'], a: [['「剛好兩個人。」', '……這首我不敢睡著了，怕忘記。'], ['「風先坐了，不好意思。」', '嗯，它是常客。']] },
    { t: '會唱歌的樹', at: 45, L: ['我抱過島上每一棵樹，只有一棵會唱歌。', '後來發現，是上面掛著東西。', '我也想做一個，可以給我兩顆貝殼嗎？'], need: ['@shell', 2], D: ['叮……叮……', '你聽，它在唸我寫的詩。'], g: 'f_fengling' },
    { t: '很長的詩', at: 75, L: ['我寫了一首長的，第一次沒有睡著。', '「有個人每天經過，帶著魚腥味、泥土，和一點點趕。', '然後他停下來，問我今天寫了什麼。」', '後面還沒寫。因為你明天還會來。'] },
  ],
};
STORY.youyou[0].g = 'sap_oak';
/* 每位居民最後一段故事的紀念品：相框 */
const KEEP = Object.keys(STORY).map(k => ({ id: 'f_ph_' + k, n: NPC[k].n + '的相框', m: '@ph_' + k, s: 1, w: 1, d: 1, buy: 9000, p: 10, rec: null, o: {}, cat: 'furn', keep: 1, t: `${NPC[k].n}送的。背面寫著：給最好的朋友。` }));
FURN.push(...KEEP); for (const f of KEEP) { ITEM[f.id] = f; NOSHOP.add(f.id); }
for (const k in STORY) STORY[k][2].g = 'f_ph_' + k;
{ const old = GEO.special; GEO.special = k => { if (!k.startsWith('@ph_')) return old(k); const v = k.slice(4), n = NPC[v], s = new Shape(), W = '#8f5f3d', h = new Shape(); s.box(.92, 1.0, .07, 0, .66, 0, W, { r: [-.12, 0, 0] }); s.box(.76, .84, .03, 0, .665, .04, shade(n.color, 1.12), { r: [-.12, 0, 0], shade: .05 }); s.box(.08, .5, .06, 0, .3, -.17, W, { r: [.35, 0, 0] }); low(() => { HEADS[n.a](h); h.add(eyesGeo(EYES[n.a]), null); }); s.add(h.geo(), null, { p: [0, .34, .1], s: [.62, .62, .2], r: [-.12, 0, 0] }); for (const [x, y] of [[-.4, .24], [.4, .24], [-.4, 1.08], [.4, 1.08]]) s.ball(.05, .05, .04, x, y, .04 - (y - .66) * .12, '#ffcb3d', { seg: 8, ring: 6 }); return s.geo(); }; }

/* ----- 居民之間的閒聊（頭上冒泡泡） ----- */
const BANTER = [
  ['你今天有看到海鷗嗎？', '有，牠看起來很忙。', '真羨慕。'], ['我昨天夢到你耶。', '我在夢裡做什麼？', '也在散步。'], ['這陣風好舒服。', '借你吹一下。', '謝謝喔。'], ['晚餐吃什麼？', '昨天剩的。', '昨天的我好體貼。'],
  ['你換洗髮精了？', '沒有，是掉進花叢。', '很適合你。'], ['要不要去池塘？', '去做什麼？', '去了再想。'], ['我覺得今天會有好事。', '你昨天也這樣說。', '昨天也有啊。'], ['你的影子好長。', '因為太陽想下班了。', '辛苦它了。'],
  ['阿濤又在追海鷗。', '這次有追到嗎？', '海鷗追他。'], ['龜伯剛剛跟我說話。', '說什麼？', '還沒說完。'], ['借過一下。', '你先。', '你先啦。'], ['你聽，有人在唱歌。', '那是芋……風聲吧。', '嗯，風聲。'],
  ['這朵花昨天沒有。', '它可能在等你發現。', '那我來了。'], ['我們認識多久了？', '好像很久。', '好像昨天。'], ['你信不信我會翻跟斗？', '信。', '……其實我不會。'], ['石頭好燙！', '你為什麼要摸？', '想知道燙不燙。'],
];
const PAIRS = {
  'doudou+hupi': ['來比誰先到橋！', '好！三、二——', '你偷跑！'], 'mixiang+tangyuan': ['你在睡嗎？', '沒有。你呢？', '……呼。'], 'guaji+bingkuai': ['我講一個冷笑話！', '……夠冷了。', '你笑了！你笑了！'], 'luming+youyou': ['今天寫了什麼？', '「天亮。」', '結尾很有力。'],
  'fengfeng+mianmian': ['這個織法好細緻。', '是跟雲學的。', '呵呵，真有眼光。'], 'heitang+mixiang': ['……', '……', '今天聊得真開心。'], 'yuyuan+guaji': ['我唱歌你打鼓！', '呱！咚！呱！', '安可！安可！'], 'doudou+mixiang': ['起來跑步嘛！', '我在跑了，在心裡。', '那你好快喔！'],
};

/* ----- 每天的狀況 ----- */
const Folk = {
  today() { const d = now(), m = d.getMonth() + 1, k = d.getDate(); return Object.keys(BDAY).find(v => BDAY[v][0] === m && BDAY[v][1] === k && Game.S.villagers.includes(v)) || null; },
  prog: v => { const S = Net.own || Game.S; return (S.story && S.story[v]) || 0; },
  next(v) { const L = STORY[v], c = this.prog(v); return L && c < 3 && ((Game.S.fr[v] || 0) >= L[c].at || Game.S.storyW && Game.S.storyW[v]) ? L[c] : null; },
  done: () => Object.values((Net.own || Game.S).story || {}).filter(n => n >= 3).length,
  stock(k) { const c = { '@bug': BUGS, '@shell': SHELL, '@flower': FLOWERS }[k]; return c ? c.reduce((a, i) => a + have(i.id), 0) : Life.stock(k); },
  use(k, n) { const c = { '@bug': BUGS, '@shell': SHELL, '@flower': FLOWERS }[k]; if (!c) return Life.use(k, n); for (const i of [...c].sort((a, b) => a.p - b.p)) while (n > 0 && have(i.id)) { addItem(i.id, -1); n--; } },
  nm: k => ({ '@bug': '任何一種蟲', '@shell': '任何貝殼', '@flower': '任何顏色的花', '@fish': '任何魚' }[k] || ITEM[k].n),
  // 說一段故事
  async tell(npc) {
    const S = Game.S, id = npc.id, c = this.prog(id), q = STORY[id][c], w = S.storyW[id]; if (!w) { const r = await UI.say(npc, q.L, q.q); if (q.q) await UI.say(npc, q.a[r]); if (q.need) { S.storyW[id] = 1; UI.toast(`${npc.n.n}想要：${this.nm(q.need[0])} ×${q.need[1]}`); Save.touch(); if (this.stock(q.need[0]) < q.need[1]) return; const g = await UI.say(npc, '你身上好像剛好就有？', ['給你', '等一下再給']); if (g) return; } }
    if (q.need) { if (this.stock(q.need[0]) < q.need[1]) return UI.say(npc, `${this.nm(q.need[0])}要 ${q.need[1]} 個，不急，有遇到再說，${npc.n.cry}。`); this.use(q.need[0], q.need[1]); npc.a.play('cheer', { once: true }); await UI.say(npc, q.D); delete S.storyW[id]; }
    S.story[id] = c + 1; stat('story'); Sound.fx('heart'); FXP.burst(npc.pos.x, npc.pos.y + 1.6, npc.pos.z, 14, { c: ['#ff8fa0', '#ffcb3d'], v: .8, up: 1.3, g: -.2, s: .07, d: 1.4 }); Talk.love(npc, 6); Save.touch(); after(.4, () => { UI.toast(`${npc.n.n}的故事「${q.t}」（${c + 1}/3）`); getItem(q.g); });
  },
  async bday(npc) { const S = Game.S, id = npc.id, y = now().getFullYear(); npc.a.play('cheer', { once: true }); Sound.fx('win'); S.bd[id] = y; const up = Talk.love(npc, 10); await UI.say(npc, [`你記得！你真的記得今天是我生日，${npc.n.cry}！`, pick(['這塊蛋糕最大的一塊留給你。', '剛剛許的願望裡面有你，不過不能說。', '又長大一歲了，還好旁邊的人都還在。'])]); addItem('d_cake'); UI.got('d_cake'); if (up) await Talk.level(npc); },
  /* 兩位居民遇到了，聊個幾句 */
  tag(n) { return n.tag || (n.tag = Net.tag('')); },
  meet(dt) {
    this.mt = (this.mt || 4) - dt; const m = this.m; if (m) { const [a, b] = m.p, dead = a.gone || b.gone || a.talking || b.talking || Trip.on; m.t += dt; if (dead || m.t > 26) return this.part(); const d = Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z); if (!m.on) { if (d < 1.35) { m.on = 1; m.i = 0; m.w = .3; for (const n of m.p) { n.st = 'idle'; n.mate = n === a ? b : a; n.a.hold(null); n.a.play('idle'); } } else if (a.st !== 'walk') { a.g = [b.pos.x + (a.pos.x > b.pos.x ? 1 : -1), b.pos.z + .1]; a.st = 'walk'; a.t = 9; m.r = (m.r || 0) + 1; if (m.r > 3) return this.part(); } return; } m.w -= dt; if (m.w < 0) { if (m.i >= m.L.length) return this.part(); const n = m.p[m.i % 2], s = m.L[m.i++]; if (s !== '……') Net.bubble(this.tag(n), s); else Net.bubble(this.tag(n), '……'); n.a.play(pick(['interact', 'interact', 'cheer']), { once: true, force: true }); m.w = 2.5; if (Math.hypot(n.pos.x - Player.pos.x, n.pos.z - Player.pos.z) < 9) Sound.voice(n.n.pitch); } return; }
    if (this.mt > 0 || Trip.on || Game.zone !== 'out' || UI.open) return; this.mt = rand(9, 18); const P = Player.pos, L = NPCS.filter(n => !n.fixed && !n.away && !n.talking && n.st === 'idle' && Math.hypot(n.pos.x - P.x, n.pos.z - P.z) < 15); if (L.length < 2) return; const a = pick(L), b = L.filter(n => n !== a && Math.abs(n.pos.y - a.pos.y) < .3).sort((x, y) => Math.hypot(x.pos.x - a.pos.x, x.pos.z - a.pos.z) - Math.hypot(y.pos.x - a.pos.x, y.pos.z - a.pos.z))[0]; if (!b || Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z) > 8) return; const s = PAIRS[a.id + '+' + b.id], r = PAIRS[b.id + '+' + a.id]; b.t = 14; this.m = { p: r ? [b, a] : [a, b], t: 0, L: s || r || pick(BANTER) }; if (r) a.t = 14;
  },
  part() { const m = this.m; this.m = null; if (m) for (const n of m.p) { n.mate = null; if (!n.gone && n.st !== 'seat') n.rest(); } },
  /* 你在家的時候，有人來串門子 */
  visit() {
    const S = Game.S; this.leave(); if (Net.own || S.vis === dayN() || !S.house) return; const h = hourF(); if (h < 8 || h > 22 || Math.random() > .5) return; const L = S.villagers.filter(v => (S.fr[v] || 0) >= 12); if (!L.length) return; S.vis = dayN(); const id = pick(L), n = NPC[id], r = HOUSES[S.house].room / 2; let at = null; for (let i = 0; i < 40 && !at; i++) { const x = Math.round(rand(-r + 1.2, r - 1.2)), z = Math.round(rand(-r + 1.2, r - 2)); if (!Occ.room.has(kk(x, z)) && !(Math.abs(x) < 1.2 && z > r - 2.4)) at = [x, z]; } if (!at) return;
    const g = this.g = { id, n, a: new Actor({ animal: n.a, body: n.body, color: n.color, accent: n.accent, scale: n.scale, scarf: n.scarf }), pos: V3(200 + at[0], 0, at[1]), dir: 0, t: 0, guest: 1, talking: false }; World.scene.add(g.a.root); after(.7, () => { if (this.g === g) { Sound.fx('door'); UI.toast(`${n.n}來你家作客了！`); } });
  },
  leave() { if (this.g) { this.g.a.dispose(); this.g = null; } },
  async host(g) {
    const S = Game.S, n = g.n, cry = `，${n.cry}`; g.talking = true; Player.face(g.pos.x, g.pos.z); if (g.done) { await UI.say(g, pick(['我再坐一下就回去。', `你家好好待喔${cry}。`, '不用招呼我，我看看就好。'])); return; }
    const F = S.room.filter(o => !ITEM[o.id].o.flat), o = F.length ? pick(F) : null, L = [pick([`打擾了${cry}！剛好經過，就想進來看看。`, `我敲門了喔，你可能沒聽到${cry}。`, `你家的燈亮著，我就來了${cry}。`])]; if (S.room.some(q => q.id === 'f_ph_' + g.id)) L.push('咦，這不是我送你的相框嗎？你真的有擺出來……'); else if (o) L.push(pick([`這個「${ITEM[o.id].n}」放在這裡，看起來很開心的樣子。`, `我喜歡這個「${ITEM[o.id].n}」，很像你會選的東西。`, `原來「${ITEM[o.id].n}」還可以這樣擺，學到了。`])); else L.push('空空的也不錯，講話有回音，好像比較大聲。'); if (F.length > 12) L.push('東西好多，每一樣都想問你是哪裡來的。');
    const r = await UI.say(g, L, ['請你喝茶', '隨便坐', '一起聊聊天']); g.done = 1; const up = Talk.love(g, 6); if (r === 2) await UI.say(g, pick(CHAT[g.id])); else await UI.say(g, r ? [`那我就不客氣了${cry}！`] : ['哇，好香。', `下次換你來我家${cry}。`]); const gift = pick(['d_tea', 'pingguo', 'juzi', 'taozi', 'd_donut', 'cs_tomato', 'cs_carrot', 'haixing', 'zhi']); addItem(gift); UI.toast(`${n.n}帶了一點小東西給你`); UI.got(gift); stat('visit'); if (up) await Talk.level(g); Save.touch();
  },
  update(dt) {
    if (Game.mode !== 'play') return; for (const n of NPCS) if (n.tag) Net.put(n.tag, n.pos, Game.zone === 'out' && !n.away && n.a.root.visible); if (Game.zone === 'out') this.meet(dt); const g = this.g; if (g) { if (Game.zone !== 'in') { this.leave(); return; } g.t += dt; const P = Player.pos, d = Math.hypot(P.x - g.pos.x, P.z - g.pos.z); if (g.talking || d < 2.4) g.dir += angDiff(g.dir, Math.atan2(P.x - g.pos.x, P.z - g.pos.z)) * Math.min(1, dt * 5); g.a.root.position.copy(g.pos); g.a.root.rotation.y = g.dir; if (!g.talking && g.a.cur !== 'idle') g.a.play('idle'); g.a.update(dt); }
  },
  /* 平常的招呼也會看你最近做了什麼 */
  extra(npc) {
    const S = Game.S, L = [], b = this.today(), t = S.trip || { seen: {} }, isl = Object.keys(t.seen).length, bn = b && NPC[b].n; if (b && b !== npc.id) L.push(`今天是${bn}的生日喔，你跟他說了沒？`, `我準備了禮物要給${bn}，你不要先說。`); for (let i = 1; i < 6 && !b; i++) { const d = new Date(now().getTime() + i * 864e5), v = S.villagers.find(v => BDAY[v][0] === d.getMonth() + 1 && BDAY[v][1] === d.getDate()); if (v && v !== npc.id) { L.push(`再過 ${i} 天就是${NPC[v].n}的生日了。`); break; } }
    if (isl) L.push(isl > 5 ? '海上的島你都快走完了吧？下次講給我聽。' : '聽說你跟大河出海了，外面是什麼樣子？'); if (S.house >= 3) L.push('你家現在好氣派，我每次經過都多看兩眼。'); if (S.tiles && Object.keys(S.tiles).length > 25) L.push('新鋪的路好好走，鞋底都變乾淨了。'); if (S.works.bell) L.push('鐘樓的聲音一響，我就知道該吃飯了。'); if (S.works.play) L.push('我昨天去盪鞦韆，盪到忘記回家。'); if (S.works.spa) L.push('泡完溫泉再吹風，會想唱歌。'); if (S.works.lamp) L.push('晚上散步亮亮的，心情都好了。'); if (Object.keys(S.donate).length >= 30) L.push('博物館我昨天逛了三個小時，還沒逛完。'); if ((S.fr[npc.id] || 0) >= 80) L.push('看到你，今天就算是好日子了。', '不用說話也可以，坐一下吧。'); return L;
  },
};
