'use strict';
/* ===== 魚：z 水域 r河 p池 s海；h 出沒時段；w 稀有度權重；cm 尺寸 ===== */
const FISH = [
  ['xige', '溪哥', 'r', [0, 24], 10, 90, [8, 15], { b: '#8fb8b0', v: '#f3f7ee', f: '#e88a5a', l: .9, h: .5 }, '個子小，跑得倒是很快！'],
  ['jiyu', '鯽魚', 'rp', [0, 24], 10, 120, [12, 26], { b: '#9a9a78', v: '#e9e6cc', f: '#7d7a5c', h: .85 }, '不急不急，慢慢釣就有。'],
  ['liyu', '鯉魚', 'rp', [0, 24], 7, 300, [35, 80], { b: '#a8814e', v: '#ead9a8', f: '#8a5f36', l: 1.15, h: .85 }, '離龍門還差一點點，先跟我回家。'],
  ['wuguo', '吳郭魚', 'rp', [6, 20], 8, 180, [20, 38], { b: '#7c8790', v: '#d9dcd6', f: '#5a646e', h: 1.05, st: '#5a646e' }, '到哪裡都能活，值得學習。'],
  ['nianyu', '鯰魚', 'rp', [18, 8], 6, 800, [40, 85], { b: '#5d5a66', v: '#cfc9c2', f: '#47444f', l: 1.3, h: .55, wh: 1 }, '鬍子比龜伯還長。'],
  ['xiangyu', '香魚', 'r', [5, 11], 5, 900, [14, 26], { b: '#8aa06a', v: '#f5f0c9', f: '#f0b84d', l: 1.1, h: .5 }, '真的有小黃瓜的香味耶。'],
  ['yinghua', '櫻花鉤吻鮭', 'r', [4, 9], 1.6, 6800, [20, 32], { b: '#7f9a8c', v: '#fbeae6', f: '#e58f8f', l: 1.1, h: .62, st: '#5d6f6b' }, '國寶級的客人！看一眼就很幸福。'],
  ['luman', '鱸鰻', 'r', [20, 5], 1.6, 7600, [80, 150], { b: '#6e6444', v: '#d8cc98', f: '#50482f', k: 'eel' }, '比我還高……這算釣到還是被釣？'],
  ['jinyu', '金魚', 'p', [0, 24], 7, 650, [5, 12], { b: '#ff7a45', v: '#ffd2a0', f: '#ffb27d', l: .75, h: .95, tail: 1.6 }, '夜市的回憶游過來了。'],
  ['koi', '錦鯉', 'p', [5, 19], 3.5, 3000, [40, 75], { b: '#ffffff', v: '#ffffff', f: '#ff8f6b', l: 1.15, h: .8, sp: '#f2553d' }, '好運上鉤，不用轉發。'],
  ['longyu', '紅龍', 'p', [17, 7], 1, 12000, [50, 85], { b: '#d8432f', v: '#ffb35c', f: '#b5261f', l: 1.35, h: .72, st: '#ffb35c' }, '一整池的氣勢都在牠身上。'],
  ['frogf', '小青蛙', 'p', [0, 24], 6, 200, [4, 9], { b: '#6cc06a', k: 'frog' }, '呱吉說這是遠房表弟，要放回去。'],
  ['zhujia', '竹筴魚', 's', [0, 24], 11, 160, [15, 32], { b: '#6f93a6', v: '#eef3f0', f: '#c9c06a', h: .55 }, '今天的晚餐準時報到。'],
  ['xiaochou', '小丑魚', 's', [0, 24], 8, 650, [6, 11], { b: '#ff8a2a', v: '#ff9f4d', f: '#ff7418', l: .8, h: .85, st: '#ffffff' }, '別緊張，我不是牙醫。'],
  ['hetun', '河豚', 's', [18, 6], 7, 420, [15, 35], { b: '#a89464', v: '#fbf7ea', f: '#d6bb74', k: 'puff' }, '氣噗噗的，先道歉再說。'],
  ['haima', '海馬', 's', [0, 24], 5, 1100, [5, 12], { b: '#ffc24d', v: '#ffe39a', k: 'horse' }, '不能騎，但可以欣賞。'],
  ['guitou', '鬼頭刀', 's', [6, 18], 4, 2800, [80, 150], { b: '#3aa58c', v: '#ffe26b', f: '#2b6fae', l: 1.4, h: .7 }, '一道會發光的彩虹撞上釣竿！'],
  ['maguro', '黑鮪魚', 's', [4, 21], 1.5, 9000, [180, 290], { b: '#2f4a75', v: '#e8eef2', f: '#f2c94c', l: 1.4, h: .85 }, '手臂要斷了，但是很值得！'],
  ['fanche', '翻車魚', 's', [6, 19], 1.4, 7200, [150, 300], { b: '#8d9aa8', v: '#cdd6dc', k: 'sun' }, '牠只是躺著曬太陽，打擾了。'],
  ['jingsha', '小鯨鯊', 's', [10, 18], .8, 14000, [250, 480], { b: '#55738f', v: '#eef4f7', f: '#46617b', l: 1.6, h: .7, dots: 1 }, '海裡最溫柔的大個子。看完要放回去喔。'],
].map(([id, n, z, h, w, p, cm, m, t]) => ({ id, n, z, h, w, p, cm, m, t, cat: 'fish' }));
/* ===== 蟲：at 出現位置 air花間 tree樹幹 gnd草地 water水邊 flower花上 ===== */
const BUGS = [
  ['wenbai', '紋白蝶', 'air', [4, 19], 11, 160, { k: 'bf', c: '#ffffff', d: '#5a6470' }, '春天的信紙，自己飛過來。'],
  ['huangdie', '荷氏黃蝶', 'air', [4, 19], 10, 180, { k: 'bf', c: '#ffe04a', d: '#a8882a' }, '像一片會轉彎的陽光。'],
  ['fengdie', '大鳳蝶', 'air', [5, 18], 6, 500, { k: 'bf', c: '#2f3650', d: '#e8505a', big: 1 }, '這件禮服是訂做的吧。'],
  ['ziban', '紫斑蝶', 'air', [8, 17], 5, 900, { k: 'bf', c: '#4a4fc4', d: '#f0f0ff', big: 1 }, '轉個角度，紫色就跑出來了。'],
  ['kuanwei', '寬尾鳳蝶', 'air', [8, 16], 1.1, 6500, { k: 'bf', c: '#3b3340', d: '#ff6b6b', big: 1.25 }, '夢幻等級！手不要抖！'],
  ['qingting', '蜻蜓', 'water', [7, 18], 8, 260, { k: 'dr', c: '#4f9fc9' }, '直升機降落，請讓開。'],
  ['hongqing', '紅蜻蜓', 'water', [9, 19], 5, 520, { k: 'dr', c: '#e5483f' }, '晚霞剪下來的一小段。'],
  ['yinghuo', '螢火蟲', 'water', [18, 4], 9, 600, { k: 'fly', c: '#3a3a42' }, '把燈關掉，看牠表演。'],
  ['piaochong', '七星瓢蟲', 'flower', [7, 18], 9, 220, { k: 'be', c: '#ee4b3a', dots: 1, s: .7 }, '數過了，真的是七顆。'],
  ['tanglang', '螳螂', 'flower', [7, 18], 6, 480, { k: 'ma', c: '#83c24e' }, '別擺架勢了，我們是朋友。'],
  ['xishuai', '蟋蟀', 'gnd', [17, 7], 8, 300, { k: 'cr', c: '#5b4032' }, '難怪昨晚有人開演唱會。'],
  ['zhameng', '蚱蜢', 'gnd', [7, 18], 8, 200, { k: 'cr', c: '#8cc455' }, '草地的跳遠冠軍。'],
  ['chan', '熊蟬', 'tree', [6, 18], 7, 350, { k: 'ci', c: '#3f4a44' }, '夏天的音量鍵找到了。'],
  ['jinguizi', '金龜子', 'tree', [0, 24], 8, 240, { k: 'be', c: '#3fae6b', s: .8 }, '背上有一片小小的極光。'],
  ['qiaoxing', '扁鍬形蟲', 'tree', [18, 7], 5, 1800, { k: 'be', c: '#3b2a26', horn: 'stag' }, '頭上的剪刀請收好。'],
  ['dujiao', '獨角仙', 'tree', [18, 7], 5, 1500, { k: 'be', c: '#6b3b22', horn: 'rhino' }, '力氣大，脾氣好。'],
  ['changji', '長戟大兜蟲', 'tree', [19, 5], 1, 11000, { k: 'be', c: '#c9b25a', horn: 'herc', s: 1.35 }, '蟲界的重量級冠軍來了！'],
  ['huange', '皇蛾', 'tree', [19, 5], 2, 3200, { k: 'bf', c: '#c2653a', d: '#f6dfb0', big: 1.4, moth: 1 }, '翅膀上有兩條蛇在值班。'],
].map(([id, n, at, h, w, p, m, t]) => ({ id, n, at, h, w, p, m, t, cat: 'bug' }));
const FOSSIL = [['sanye', '三葉蟲化石', 1300, '五億年前就在這裡散步。'], ['juhe', '菊石', 1100, '海浪把時間捲了起來。'], ['hupo', '琥珀', 1600, '裡面的小蟲還在午睡。'], ['konglongdan', '恐龍蛋化石', 2400, '孵了一億年，還沒有要出來。'], ['jiaoyin', '恐龍腳印', 1500, '走路很大聲的鄰居。'], ['baolong', '暴龍牙齒', 3600, '刷牙大概要一個下午。']].map(([id, n, p, t]) => ({ id, n, p, t, cat: 'fossil' }));
const SHELL = [['yinghuabei', '櫻花貝', 90, '像剛剪下來的指甲油。'], ['wenge', '文蛤', 60, '今晚喝湯嗎？'], ['baoluo', '寶螺', 140, '以前真的可以當錢用。'], ['haixing', '海星', 200, '從天上掉到海裡的。'], ['yeguang', '夜光蠑螺', 800, '把月光收在裡面。']].map(([id, n, p, t]) => ({ id, n, p, t, cat: 'shell' }));
const MATS = [['zhi', '樹枝', 8, '路邊就有，用處很多。'], ['mu', '木材', 25, '帶一點樹脂香味。'], ['shi', '石頭', 30, '安安靜靜的一塊石頭。'], ['tu', '黏土', 40, '捏一捏，心情會變好。'], ['tie', '鐵塊', 150, '沉甸甸，敲起來叮叮響。'], ['jin', '金塊', 5000, '真的假的！'], ['cao', '雜草', 5, '一把青草，也能做東西。']].map(([id, n, p, t]) => ({ id, n, p, t, cat: 'mat' }));
const FRUIT = [['pingguo', '蘋果', '#f0483c'], ['juzi', '橘子', '#ff9d2e'], ['taozi', '桃子', '#ffa0a8'], ['mangguo', '芒果', '#ffc233'], ['yezi', '椰子', '#7a5138']].map(([id, n, c]) => ({ id, n, c, p: 100, t: '島上自己長的，特別甜。', cat: 'fruit' }));
const FCOL = { red: ['紅', '#ef4d4d'], white: ['白', '#ffffff'], yellow: ['黃', '#ffd23f'], orange: ['橘', '#ff9440'], pink: ['粉紅', '#ff9ac0'], purple: ['紫', '#a878e8'], blue: ['藍', '#4b8df5'] };
const FKIND = { tulip: '鬱金香', cosmos: '波斯菊', rose: '玫瑰', lily: '百合' };
const FLOWERS = []; for (const k in FKIND) for (const c in FCOL) FLOWERS.push({ id: k + '_' + c, n: FCOL[c][0] + FKIND[k], k, c, p: { red: 40, white: 40, yellow: 40, orange: 120, pink: 120, purple: 400, blue: 1200 }[c], t: c === 'blue' ? '傳說中的藍色，種出來了！' : '可以種回地上，也可以送人。', cat: 'flower' });
const SEEDS = []; for (const k in FKIND) for (const c of ['red', 'white', 'yellow']) SEEDS.push({ id: 'seed_' + k + '_' + c, n: FCOL[c][0] + FKIND[k] + '種子', k, c, p: 20, buy: 80, t: '種在草地上，幾天後會開花。每天澆水更容易長出新花。', cat: 'seed' });
const SAPS = [['sap_oak', '闊葉樹苗', 'oak', 240], ['sap_pine', '松樹苗', 'pine', 240], ['sap_fruit', '果樹苗', 'fruit', 480]].map(([id, n, k, b]) => ({ id, n, k, buy: b, p: 60, t: '種下去，大約三天長成大樹。', cat: 'sap' }));
/* ===== 家具：模型、縮放、佔地 w×d、售價、材料 ===== */
const K = .56;
const FURN = [
  ['yizi', '木頭椅子', 'chair', K, 1, 1, 360, { mu: 4 }, { seat: .28 }], ['dengzi', '小板凳', 'stool', K, 1, 1, 260, { mu: 3 }, { seat: .27 }], ['xiaozhuo', '小方桌', 'table_s', K * 1.5, 1, 1, 480, { mu: 5 }, { top: .84 }], ['canzhuo', '木餐桌', 'table_m', K * 1.6, 2, 2, 900, { mu: 9 }], ['aizhuo', '和室矮桌', 'table_l', K * 1.45, 2, 1, 700, { mu: 7 }],
  ['changdeng', '公園長椅', 'bench', K * 1.6, 2, 1, 620, { mu: 6, tie: 1 }, { seat: .43 }], ['shafa', '黃色沙發', 'couch', K * 1.1, 2, 1, 2400, null, { seat: .3 }], ['danshafa', '單人沙發', 'armchair', K, 1, 1, 1500, null, { seat: .28 }], ['danchuang', '單人床', 'bed1', K * 1.05, 1, 2, 1800, null, { bed: 1 }], ['shuangchuang', '雙人床', 'bed2', K * 1.08, 2, 2, 3200, null, { bed: 1 }],
  ['guizi', '五斗櫃', 'cabinet', K, 1, 1, 1200, { mu: 8, tie: 1 }], ['xiaogui', '床頭櫃', 'cabinet_s', K, 1, 1, 780, { mu: 5 }], ['lideng', '立燈', 'lamp', K, 1, 1, 980, null, { light: 1.25 }], ['taideng', '小桌燈', 'lamp_t', K, 1, 1, 640, null, { light: .5 }], ['shuben', '一疊書', 'books', K, 1, 1, 300, null], ['xianrenzhang', '仙人掌盆栽', 'cactus', K, 1, 1, 420, null], ['xiaoduorou', '小多肉', 'cactus_s', K * 1.3, 1, 1, 260, null],
  ['yuandi', '橢圓地毯', 'rug_o', K, 2, 1, 700, null, { flat: 1 }], ['tiaodi', '條紋地毯', 'rug_r', K, 2, 1, 700, null, { flat: 1 }], ['luzi', '復古爐台', 'stove', K * .95, 1, 1, 2600, null], ['bingxiang', '薄荷綠冰箱', 'fridge', K, 1, 1, 3000, null], ['liulitai', '洗碗流理台', 'sink', K * .95, 2, 1, 2200, null], ['yuanzhuo', '咖啡圓桌', 'rtable', K, 2, 2, 1100, { mu: 6, tie: 1 }],
  ['denglong', '落地燈籠', 'lantern', K * 1.2, 1, 1, 560, { shi: 3, tie: 1 }, { light: .4, warm: 1 }], ['ludeng', '木頭路燈', 'post', K * 1.35, 1, 1, 980, { mu: 5, tie: 2 }, { light: 1.5, warm: 1, solid: .2 }], ['yinghuo_', '營火', 'campfire', 1.5, 1, 1, 300, { zhi: 8, shi: 3 }, { light: .3, warm: 1, fire: 1 }], ['laohu', '蠟燭組', 'candles', K * 1.2, 1, 1, 340, null, { light: .7, warm: 1 }],
  ['mulan', '木柵欄', 'woodfence', 1.08, 1, 1, 90, { zhi: 4 }, { fence: 1 }], ['tielan', '鐵柵欄', 'ironfence', .27, 1, 1, 200, { tie: 1, shi: 1 }, { fence: 1 }], ['shibanlu', '石板路', 'pathA', K * .95, 1, 1, 50, { shi: 1 }, { flat: 1, path: 1 }], ['suishilu', '碎石路', 'pathB', K * .95, 1, 1, 50, { shi: 1 }, { flat: 1, path: 1 }], ['shigong', '石拱門', 'arch', K * .98, 3, 1, 2400, { shi: 12, tu: 4 }, { arch: 1 }],
  ['mutong', '木桶', 'barrel', 3.6, 1, 1, 260, { mu: 3, tie: 1 }], ['tuiche', '手推車', 'wheelbarrow', 3.2, 1, 2, 520, { mu: 5, tie: 1 }], ['mumu', '木頭堆', 'lumber', 2.6, 2, 1, 200, { mu: 6 }], ['mabudai', '麻布袋', 'sack', 3.4, 1, 1, 180, { cao: 8 }], ['muxiang', '木箱', 'crate', 2.8, 1, 1, 180, { mu: 3 }], ['luobo', '紅蘿蔔箱', 'crate_c', K * .82, 1, 1, 420, { mu: 3, cao: 5 }], ['fanqie', '番茄箱', 'crate_t', K * .82, 1, 1, 420, { mu: 3, cao: 5 }],
  ['nangua', '大南瓜', 'pumpkin', K * 1.4, 1, 1, 300, { cao: 6, tu: 1 }], ['muzhuang', '樹樁椅', 'stump', 1.9, 1, 1, 220, { mu: 2 }, { seat: .36 }], ['daomu', '倒木長凳', 'log', 1.55, 2, 1, 320, { mu: 5 }, { seat: .5 }], ['zhangpeng', '紅色帳篷', 'tent', 2.3, 2, 2, 1300, { zhi: 10, cao: 10 }], ['shizhu', '白石柱', 'column', 1.7, 1, 1, 640, { shi: 6 }], ['jingshi', '紫水晶', 'crystal', .55, 1, 1, 4200, { shi: 8, tie: 3 }, { light: .5 }], ['fangjian', '方尖碑', 'obelisk', 2.4, 1, 1, 900, { shi: 8 }],
  ['baoxiang', '寶箱', 'chest', .75, 1, 1, 1600, { mu: 6, tie: 3 }], ['qizhi', '紅旗子', 'flag', 1.8, 1, 1, 240, { zhi: 4, cao: 4 }], ['dangao', '生日蛋糕', 'cake', 1.2, 1, 1, 880, null, { light: .5, warm: 1 }], ['pisa', '披薩', 'pizza', 1, 1, 1, 400, null], ['dunzhu', '燉菜鍋', 'stew', K * 1.2, 1, 1, 420, null], ['guanzi', '糖果罐', 'jar', K * 1.2, 1, 1, 260, { tu: 3 }], ['jinxiang', '小金字塔', '@gold', 1, 1, 1, 26000, { jin: 3 }], ['shengdanshu', '聖誕樹', '@xmas', 1, 1, 1, 2500, { mu: 6, zhi: 6 }, { light: 1.2, warm: 1 }], ['xueren', '雪人', '@snowman', 1, 1, 1, 600, { shi: 2, zhi: 2, cao: 2 }], ['fengling', '貝殼風鈴', '@chime', 1, 1, 1, 680, { zhi: 3, yinghuabei: 2, baoluo: 2 }], ['huaquan', '花圈拱架', '@wreath', 1, 1, 1, 760, { zhi: 6, cao: 6 }], ['yugang', '小魚缸', '@tank', 1, 1, 1, 1400, { tie: 2, tu: 2, shi: 2 }],
].map(([id, n, m, s, w, d, p, r, o]) => ({ id: 'f_' + id, n, m, s, w, d, buy: p, p: Math.round(p / 4), rec: r, o: o || {}, cat: 'furn', t: '可以擺在島上或家裡。' }));
const ITEM = {}; for (const l of [FISH, BUGS, FOSSIL, SHELL, MATS, FRUIT, FLOWERS, SEEDS, SAPS, FURN]) for (const i of l) ITEM[i.id] = i;
const BOOK = { fish: FISH, bug: BUGS, fossil: FOSSIL, shell: SHELL }, BOOKN = { fish: '魚', bug: '蟲', fossil: '化石', shell: '貝殼' };
const START_REC = ['f_yizi', 'f_dengzi', 'f_yinghuo_', 'f_mulan', 'f_shibanlu', 'f_muzhuang'];
const PAPER = [['米白條紋', '#fff3dc', '#f7e3c0'], ['薄荷', '#cdebdc', '#bfe2d1'], ['天空', '#c9e4f5', '#b8d8ee'], ['櫻花', '#fbd9de', '#f6c9d0'], ['檸檬', '#fdeea6', '#f8e48c'], ['深藍星夜', '#3f5487', '#4b6197']];
const FLOOR = [['橡木地板', '#d59a62', '#c98c54'], ['深色木地板', '#8d5b3f', '#7f5037'], ['榻榻米', '#c9cf8f', '#bcc37f'], ['白色磁磚', '#f3f5f4', '#dfe6e6'], ['紅磚', '#cf7458', '#c1664b'], ['草皮', '#8fcf6e', '#82c462']];

/* ===== 居民 ===== */
const NPC = {
  tao: { n: '阿濤', a: 'otter', pitch: 300, body: 'Barbarian', color: '#3b9bb0', accent: '#f6b73c', job: '島務兼雜貨店', scale: .58 },
  gui: { n: '龜伯', a: 'turtle', pitch: 190, body: 'Mage', color: '#8b5e83', accent: '#e8d9b0', job: '博物館館長', scale: .56 },
  doudou: { n: '豆豆', a: 'shiba', pitch: 430, body: 'Rogue', color: '#e24e42', accent: '#ffe7b8', cry: '汪', home: 'home_red', type: '運動', like: 'fruit' },
  mixiang: { n: '米香', a: 'cat', pitch: 360, body: 'Mage', color: '#f2a93b', accent: '#fff6e3', cry: '喵嗚', home: 'home_yellow', type: '悠閒', like: 'fish' },
  heitang: { n: '黑糖', a: 'bear', pitch: 210, body: 'Barbarian', color: '#7fb069', accent: '#f4e3b2', cry: '呼嚕', home: 'home_green', type: '溫吞', like: 'flower', scale: .62 },
  yuyuan: { n: '芋圓', a: 'rabbit', pitch: 560, body: 'Mage', color: '#b48be0', accent: '#fff0fa', cry: '蹦蹦', home: 'home_red', type: '元氣', like: 'flower', scale: .53 },
  luming: { n: '鹿鳴', a: 'deer', pitch: 330, body: 'Rogue', color: '#4c7a78', accent: '#f1e2c4', cry: '嗯哼', home: 'home_blue', type: '文青', like: 'shell' },
  bingkuai: { n: '冰塊', a: 'penguin', pitch: 260, body: 'Barbarian', color: '#e8eef4', accent: '#f0625a', cry: '啪嗒', home: 'home_blue', type: '酷酷', like: 'fish', scale: .52 },
  fengfeng: { n: '楓楓', a: 'fox', pitch: 400, body: 'Mage', color: '#2f8f83', accent: '#ffe9c9', cry: '呵呵', home: 'home_yellow', type: '時尚', like: 'shell', scarf: '#ffd05a' },
  guaji: { n: '呱吉', a: 'frog', pitch: 290, body: 'Rogue', color: '#ffb632', accent: '#4f8fd8', cry: '呱', home: 'home_green', type: '搞笑', like: 'bug' },
};
const NEWCOMERS = ['heitang', 'yuyuan', 'luming', 'bingkuai', 'fengfeng', 'guaji'];
const CHAT = {
  doudou: ['我今天已經繞島跑三圈了！第四圈你要不要一起？', '蚱蜢跳得比我遠。這件事我不能接受，正在特訓中。', '你知道嗎？慢慢走靠近蟲子，牠們就不會跑。但是慢慢走對我來說超難的！', '早餐吃什麼不重要，重要的是要吃兩份。', '我把石頭當啞鈴舉，結果石頭被別人敲走了。', '河裡有黑影就快點下竿！猶豫就會……就會沒魚！'],
  mixiang: ['我在練習一種很難的瑜珈，叫做躺著不動。', '你身上有魚的味道。沒有別的意思，只是說說。', '下午的陽光剛好照到長椅的左邊，那個位置我已經訂了。', '等浮標整個沉下去再拉竿。前面那幾下只是魚在試吃。', '我昨天做了一個在吃魚的夢，醒來發現在咬枕頭。', '如果有人問我在忙什麼，就說我在顧雲。'],
  heitang: ['嗯……我本來要說什麼……啊，今天的風好舒服。', '花澆了水，隔天旁邊可能會長出小寶寶喔。不同顏色會混在一起。', '我胸口的月牙不是畫的啦。你可以慢慢看。', '蜂蜜和芋頭，你站哪一邊？我站中間。', '我搬來以後胖了一點點。是島的錯，太好睡了。', '下雨的時候不用躲，聽一聽，很像在鼓掌。'],
  yuyuan: ['登登！今天也是閃閃發亮的一天！', '我在寫新歌，歌名叫〈雜草拔光光〉，你要聽副歌嗎？', '粉紅色的花是紅色加白色生出來的，是不是很浪漫！', '我的耳朵可以收訊號，剛剛收到「有人想吃蛋糕」。', '你走路的節奏很好耶，要不要當我的鼓手？', '晚上的路燈下面就是我的舞台，記得多放幾盞！'],
  luming: ['我在想，浪來了又走，是不是也算一種散步。', '撿貝殼的時候，不要只看大的。小的那些通常比較有故事。', '昨晚我寫了一首詩，早上看了一遍，決定拿去墊桌腳。', '地上有星形裂縫的地方，挖下去說不定是幾億年前的事。', '咖啡涼掉以後，才會說真話。', '黃昏大概只有二十分鐘，建議你每天都挪一點時間給它。'],
  bingkuai: ['……你來了。沒什麼，剛好在這裡而已。', '海邊的瓶中信，每天都會漂來一支。別問我為什麼知道。', '熱。', '月光下的海面很適合耍帥。我試過了，沒人看到。', '大魚的影子大。小魚的影子小。這就是人生。', '……這條圍裙是我自己挑的。好看就說。'],
  fengfeng: ['哎呀，你今天的穿搭很有主見，我喜歡。', '擺家具的秘訣是留白。不過你想擺滿也可以，呵呵。', '長椅旁邊放一盞燈，晚上就會有人想坐下來。', '夜光蠑螺磨成鈕扣最美了，看到記得幫我留意。', '下雨天的顏色比較誠實，適合挑布。', '櫻花貝配白襯衫，這是常識喔。'],
  guaji: ['我跟你說一個笑話，從前有一隻青蛙，牠跳走了。講完了。', '昨天的演唱會很成功，觀眾是三隻蟋蟀。', '你猜我為什麼不怕下雨？因為雨怕我，呱哈哈！', '晚上樹幹上會有大隻的甲蟲，燈籠旁邊也找找看！', '我挑戰憋氣一分鐘，結果第十秒就想到好笑的事。', '龜伯說話很慢，所以我都先去吃個飯再回來聽結局。'],
};
const SMALL = {
  rain: ['下雨天，魚比較願意上鉤喔。', '雨下得真認真。今天就不用澆花了！'], snow: ['雪花掉在鼻子上，好冰！', '今天適合堆雪人，還有喝熱湯。'], night: ['這麼晚還沒睡？我也是。', '你看，星星出來加班了。'], morning: ['早安！今天的空氣是新的。', '早啊，你吃早餐了嗎？'], eve: ['晚霞好漂亮，走慢一點看。', '一天又要收工了，辛苦啦。'], weed: ['島上的雜草有點多耶，有空一起拔吧。'], pretty: ['我們的島越來越漂亮了，住在這裡真好。'], xmas: ['聖誕快樂！你有收到想要的禮物嗎？', '廣場的聖誕樹你看到了嗎？下面還有禮物喔。']
};
const QUEST = [
  { t: '在島上撿 5 根樹枝', d: '地上會有，搖一搖樹也會掉。', n: 5, f: S => S.stat.zhi || 0, say: ['五根都到齊了！我現場示範一下……這樣綁、那樣繞……', '完成！一支釣竿、一把捕蟲網，送你。', '站在水邊就能甩竿；蟲子要慢慢靠近，跑步會把牠們嚇飛。各抓一隻給我看看吧！'], r: S => { S.tool.rod = S.tool.net = 1; } },
  { t: '釣 1 條魚、抓 1 隻蟲', d: '水邊會出現「釣魚」，靠近蟲子會出現「揮網」。', n: 2, f: S => Math.min(1, S.stat.fish || 0) + Math.min(1, S.stat.bug || 0), say: ['哇，第一天就有收穫，你有天分！', '那這些也交給你：斧頭、鏟子、澆水壺。', '砍樹拿木材，敲石頭拿礦，地上有星形裂縫就挖挖看。接下來，做一件家具擺在外面吧，這座島需要一點生活感。'], r: S => { S.tool.axe = S.tool.shovel = S.tool.can = 1; addItem('mu', 4); } },
  { t: '製作家具並擺在戶外', d: '從「製作」做一張椅子，再從背包點它來擺放。', n: 1, f: S => S.stat.placeOut || 0, say: ['放在那裡剛剛好！看起來就有人住了。', '說到住……我偷偷把你的帳篷升級成小木屋了！驚不驚喜？', '費用 8,000 貝幣，不用利息，也不用急。店裡可以賣東西換貝幣喔。', '還有幾包菜種子送你，種在草地上澆澆水，收成了可以煮來吃！'], r: S => { S.house = 1; S.loan = 8000; S.mail.push({ f: 'he', t: ['我是大河，船停在南邊的碼頭。聽說你的房子蓋好了，恭喜！', '附近海上有很多沒有名字的小島，有竹林、有雪、有火山，還有人說藏著寶藏。', '每天第一趟免費。準備好了就來碼頭找我，記得帶鏟子！'], g: 'd_dinner', n: 1, r: 0 }); World.rebuildHomes(); for (const v of VEG) addItem('cs_' + v.id, 2); } },
  { t: '捐 5 樣收藏給龜伯', d: '魚、蟲、化石、貝殼都可以。博物館在廣場西邊。', n: 5, f: S => Object.keys(S.donate).length, say: ['龜伯剛剛高興到走路變快了，我差點認不出來。', '而且有新鄰居看到博物館的消息，決定搬過來！去跟他打聲招呼吧。', '這些種子給你，花種得好，旁邊會長出新的顏色。'], r: S => { addItem('seed_cosmos_red', 3); addItem('seed_cosmos_white', 3); joinNext(); } },
  { t: '還清第一筆房貸', d: '找阿濤選「房子的事」。賣魚、賣蟲、賣貝殼都行。', n: 1, f: S => S.paid >= 1 ? 1 : 0, say: ['還清了！你比我想的可靠多了。', '房子還能再擴建，想要的話隨時跟我說。', '對了，大家都在猜，我們的島有沒有機會拿到三顆星。種花、擺家具、拔雜草、捐收藏，都會加分！'], r: S => { S.coins += 1500; } },
  { t: '島嶼評價達到 3 星', d: '在「小島」頁可以看到評價和建議。', n: 3, f: () => stars().n, say: ['三顆星！剛剛郵差還特地繞過來看。', '我想來點大的：公共工程。橋、樓梯、水井、風車，選一個你喜歡的蓋起來吧。'], r: S => { addItem('sap_fruit', 3); joinNext(); } },
  { t: '完成 1 項公共工程', d: '找阿濤選「公共工程」。', n: 1, f: S => Object.keys(S.works).length, say: ['完工！第一天就有人在那裡拍照了。', '接下來的目標，只剩下五星小島了。慢慢來，這裡最不缺的就是時間。'], r: S => { S.coins += 5000; joinNext(); } },
  { t: '島嶼評價達到 5 星', d: '讓每個角落都有你喜歡的樣子。', n: 5, f: () => stars().n, say: ['五顆星……我、我眼睛進沙子了。', '剛來的時候這裡只有雜草跟一頂帳篷，你還記得嗎？', '今晚廣場有煙火，全島的人都會來。這是屬於你的慶典！'], r: S => { S.coins += 50000; S.fest = 1; addItem('f_jinxiang', 1); } },
];
const WORKS = { bridge2: { n: '南邊的木橋', p: 12000, t: '河的下游多一座橋，去東岸更快。' }, ramp2: { n: '東側石階', p: 15000, t: '從東岸直接走上高台。' }, well: { n: '廣場水井', p: 18000, t: '廣場旁邊的藍屋頂水井。' }, light: { n: '海角燈塔', p: 30000, t: '東南海岸的紅白燈塔，晚上會發出光束。' }, mill: { n: '高台風車', p: 50000, t: '全島都看得到的紅色大風車。' } };
const HOUSES = [{ n: '帳篷', room: 0 }, { n: '小木屋', room: 6, next: 20000 }, { n: '大木屋', room: 8, next: 60000 }, { n: '兩層樓房', room: 10 }];

/* ===== 物品模型 ===== */
const GEO = {
  fish(m) {
    const s = new Shape(), L = .5 * (m.l || 1), H = .24 * (m.h || .7), b = m.b, v = m.v || b, f = m.f || b;
    const eye = (x, y, z, r = .035) => { for (const q of [-1, 1]) { s.ball(r, r, r * .6, x, y, q * z, '#ffffff', { shade: 0 }); s.ball(r * .62, r * .62, r * .5, x + r * .25, y, q * (z + r * .32), '#23202b', { shade: 0 }); } };
    if (m.k === 'eel') { for (let i = 0; i < 12; i++) { const t = i / 11; s.ball(.1, .085 * (1 - t * .55), .075 * (1 - t * .6), .5 - t * 1.15, Math.sin(t * 7) * .06, Math.cos(t * 5) * .07, b); s.ball(.08, .05 * (1 - t * .5), .06 * (1 - t * .6), .5 - t * 1.15, Math.sin(t * 7) * .06 - .035, Math.cos(t * 5) * .07, v); } eye(.55, .03, .13, .025); return s.geo(); }
    if (m.k === 'frog') { s.ball(.2, .15, .17, 0, .15, 0, b); s.ball(.15, .08, .15, .05, .1, 0, '#e6f5c4'); for (const q of [-1, 1]) { s.ball(.055, .055, .055, .1, .29, q * .09, b); s.ball(.03, .03, .025, .13, .3, q * .115, '#23202b', { shade: 0 }); s.ball(.12, .06, .06, -.1, .07, q * .17, b); s.ball(.05, .025, .04, .14, .03, q * .13, b); } return s.geo(); }
    if (m.k === 'puff') { s.ball(.3, .28, .28, 0, 0, 0, b); s.ball(.28, .22, .265, .015, -.07, 0, v); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 1 - 2 * (i + .5) / 26, r = Math.sqrt(1 - y * y), d = V3(Math.cos(a) * r, y, Math.sin(a) * r), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d)); s.add(new THREE.ConeGeometry(.02, .09, 5), '#e9ddb8', { p: [d.x * .31, d.y * .29, d.z * .29], r: [e.x, e.y, e.z] }); } eye(.2, .08, .2, .05); s.ball(.03, .025, .05, .3, -.02, 0, '#e88f7a'); s.ball(.1, .06, .015, -.34, 0, 0, f); for (const q of [-1, 1]) s.ball(.07, .05, .015, -.03, 0, q * .32, f, { r: [0, q * .6, 0] }); return s.geo(); }
    if (m.k === 'horse') { for (let i = 0; i < 14; i++) { const t = i / 13, a = t * 4.4; s.ball(.075 - t * .045, .075 - t * .045, .06 - t * .035, t < .5 ? Math.sin(t * 5) * .07 : .02 + Math.sin(a) * .08, .28 - t * .62, 0, i % 2 ? b : v); } s.ball(.09, .08, .065, .03, .37, 0, b); s.cyl(.02, .03, .14, .14, .34, 0, b, { r: [0, 0, 1.4] }); s.ball(.02, .05, .02, -.02, .46, 0, v); s.ball(.05, .08, .012, -.1, .16, 0, v); eye(.05, .385, .055, .02); return s.geo(); }
    if (m.k === 'sun') { s.ball(.34, .36, .11, 0, 0, 0, b, { seg: 18 }); s.ball(.3, .28, .115, .03, -.05, 0, v, { seg: 18 }); s.ball(.07, .24, .025, -.17, .43, 0, b, { r: [0, 0, .12] }); s.ball(.07, .24, .025, -.17, -.43, 0, b, { r: [0, 0, -.12] }); s.ball(.06, .27, .04, -.31, 0, 0, b); eye(.22, .06, .1, .04); s.ball(.025, .03, .03, .33, -.01, 0, '#e8a89c'); return s.geo(); }
    s.ball(L, H, H * .62, 0, 0, 0, b, { seg: 18 }); s.ball(L * .93, H * .72, H * .6, .01, -H * .24, 0, v, { seg: 18 });
    const T = m.tail || 1; for (const q of [-1, 1]) s.ball(.13 * T, .055 * T, .018, -L - .06 * T, q * .065 * T, 0, f, { r: [0, 0, -q * .75] });
    s.ball(L * .34, .075, .018, -.02, H * 1.02, 0, f, { r: [0, 0, -.12] }); s.ball(L * .15, .05, .016, -L * .45, -H * .85, 0, f, { r: [0, 0, .5] }); for (const q of [-1, 1]) s.ball(.085, .04, .014, L * .28, -H * .3, q * H * .62, f, { r: [q * .5, q * .7, -.5] });
    eye(L * .68, H * .16, H * .42, .042); s.ball(.025, .012, .03, L * .985, -H * .12, 0, '#c97a70', { shade: 0 });
    if (m.st) for (const x of [.3, -.05, -.42]) s.ball(.035, H * Math.sqrt(1 - (x / 1.02) ** 2) * .98, H * .635 * Math.sqrt(1 - (x / 1.02) ** 2), x * L, 0, 0, m.st);
    if (m.sp) for (const [x, y, r] of [[.35, .5, .16], [-.1, .6, .2], [-.5, .4, .13]]) s.ball(r * .8, H * .55, H * .58, x * L, y * H * .55, 0, m.sp);
    if (m.dots) for (let i = 0; i < 18; i++) { const x = (hash2(i, 1) - .5) * 1.3 * L, y = hash2(i, 2) * .7 * H; for (const q of [-1, 1]) s.ball(.02, .02, .01, x, y, q * H * .62 * Math.sqrt(Math.max(.02, 1 - (x / L) ** 2 - (y / H) ** 2)), '#eaf3f8', { shade: 0 }); }
    if (m.wh) for (const q of [-1, 1]) s.cyl(.006, .012, .28, L * 1.05, -.03, q * .1, '#3b3843', { r: [q * 1.0, 0, -1.1] });
    return s.geo();
  },
  wing(m, side) { const s = new Shape(), k = (m.big || .85), c = m.c, d = m.d; s.ball(.19 * k, .012, .15 * k, side * .16 * k, 0, .09 * k, c, { shade: .04, r: [0, side * .5, 0] }); s.ball(.13 * k, .012, .12 * k, side * .12 * k, 0, -.11 * k, c, { shade: .04 }); s.ball(.05 * k, .015, .045 * k, side * .22 * k, .002, .13 * k, d, { shade: 0 }); s.ball(.045 * k, .015, .045 * k, side * .13 * k, .002, -.13 * k, d, { shade: 0 }); if (m.big > 1 && !m.moth) s.ball(.03 * k, .011, .08 * k, side * .13 * k, 0, -.25 * k, c, { shade: 0 }); return s.geo(); },
  bugBody(m) { const s = new Shape(); s.ball(.024, .024, .12, 0, 0, 0, m.moth ? '#a8552f' : '#3a3540'); s.ball(.03, .03, .03, 0, 0, .13, m.moth ? '#a8552f' : '#3a3540'); for (const q of [-1, 1]) s.cyl(.004, .004, .13, q * .035, .03, .2, '#3a3540', { r: [1.2, 0, -q * .4] }); return s.geo(); },
  bug(m) {
    const s = new Shape(), c = m.c;
    if (m.k === 'bf') { for (const q of [-1, 1]) s.add(GEO.wing(m, q), null, { r: [0, 0, q * .35] }); s.add(GEO.bugBody(m), null); }
    else if (m.k === 'dr') { for (let i = 0; i < 6; i++)s.ball(.022, .022, .045, 0, 0, -.05 - i * .06, c); s.ball(.045, .045, .06, 0, 0, .02, c); s.ball(.05, .045, .04, 0, .005, .1, c); for (const q of [-1, 1]) { s.ball(.03, .03, .03, q * .035, .02, .115, '#23303a', { shade: 0 }); s.ball(.17, .006, .035, q * .19, .03, .03, '#dff1f7', { shade: 0, r: [0, q * .15, 0] }); s.ball(.15, .006, .035, q * .17, .03, -.05, '#dff1f7', { shade: 0, r: [0, -q * .2, 0] }); } }
    else if (m.k === 'fly') { s.ball(.05, .035, .09, 0, 0, 0, c); s.ball(.045, .035, .035, 0, 0, .09, '#d9534a'); s.ball(.042, .034, .05, 0, -.008, -.085, '#e8ff70', { shade: 0 }); }
    else if (m.k === 'be') { const k = m.s || 1; s.ball(.13 * k, .09 * k, .16 * k, 0, .07 * k, -.03 * k, c, { seg: 16 }); s.box(.006, .01, .27 * k, 0, .157 * k, -.05 * k, '#2a1f22', { shade: 0 }); s.ball(.1 * k, .07 * k, .07 * k, 0, .065 * k, .13 * k, m.horn === 'herc' ? '#2b2426' : shade(c, .72)); s.ball(.06 * k, .045 * k, .05 * k, 0, .055 * k, .2 * k, m.dots || m.horn ? '#2b2426' : shade(c, .6)); for (const q of [-1, 1]) for (const z of [.1, 0, -.1]) s.cyl(.009 * k, .012 * k, .15 * k, q * .15 * k, .03 * k, z * k, '#2b2224', { r: [0, 0, q * 1.1] }); if (m.dots) for (const [x, z] of [[.06, .03], [-.06, .03], [.08, -.07], [-.08, -.07], [.04, -.14], [-.04, -.14], [0, .08]]) s.ball(.022 * k, .012, .022 * k, x * k, (.07 + .09 * Math.sqrt(1 - (x / .13) ** 2 - ((z + .03) / .16) ** 2)) * k, z * k, '#2b2224', { shade: 0 }); if (m.horn === 'rhino') { s.cyl(.012, .025, .17, 0, .13, .25, '#4a2616', { r: [.7, 0, 0] }); for (const q of [-1, 1]) s.cyl(.008, .012, .07, q * .03, .21, .31, '#4a2616', { r: [.6, 0, -q * .8] }); } if (m.horn === 'herc') { s.cyl(.012, .03, .34, 0, .15 * k, .3 * k, '#2b2426', { r: [1.25, 0, 0] }); s.cyl(.01, .025, .24, 0, .06 * k, .3 * k, '#2b2426', { r: [1.75, 0, 0] }); } if (m.horn === 'stag') for (const q of [-1, 1]) { s.add(new THREE.TorusGeometry(.075, .014, 5, 10, 2.4), '#3b2a26', { p: [q * .035, .055, .28], r: [Math.PI / 2, 0, q > 0 ? -1.2 : 2.0] }); } }
    else if (m.k === 'ma') { s.ball(.035, .035, .14, 0, .12, -.08, c, { r: [-.2, 0, 0] }); s.cyl(.018, .024, .16, 0, .19, .07, c, { r: [.4, 0, 0] }); s.ball(.045, .03, .03, 0, .28, .11, c); for (const q of [-1, 1]) { s.ball(.017, .02, .017, q * .04, .29, .12, '#dff09a', { shade: 0 }); s.cyl(.01, .012, .12, q * .05, .2, .15, c, { r: [1.1, 0, 0] }); s.cyl(.008, .012, .11, q * .05, .2, .19, shade(c, .8), { r: [-.4, 0, 0] }); for (const z of [0, -.12]) s.cyl(.006, .008, .16, q * .07, .06, z, shade(c, .85), { r: [0, 0, q * .7] }); } }
    else if (m.k === 'cr') { s.ball(.05, .05, .14, 0, .08, 0, c); s.ball(.045, .045, .045, 0, .095, .14, c); for (const q of [-1, 1]) { s.ball(.013, .015, .013, q * .035, .11, .165, '#22202a', { shade: 0 }); s.cyl(.01, .02, .17, q * .075, .1, -.06, shade(c, .82), { r: [-.7, 0, q * .15] }); s.cyl(.007, .01, .16, q * .085, .08, -.16, shade(c, .82), { r: [.6, 0, q * .15] }); s.cyl(.003, .004, .16, q * .03, .17, .22, '#4a3b38', { r: [.9, 0, -q * .3] }); s.cyl(.006, .008, .09, q * .06, .035, .06, shade(c, .8), { r: [0, 0, q * .6] }); } }
    else if (m.k === 'ci') { s.ball(.06, .055, .13, 0, .06, 0, c); s.ball(.07, .045, .04, 0, .065, .12, shade(c, .8)); for (const q of [-1, 1]) { s.ball(.018, .018, .018, q * .06, .075, .14, '#d8604a', { shade: 0 }); s.ball(.045, .01, .19, q * .06, .1, -.09, '#d5e6df', { shade: 0, r: [0, -q * .18, q * .3] }); } }
    return s.geo();
  },
  fruit(id) { const s = new Shape(), f = ITEM[id]; if (id === 'yezi') { s.ball(.15, .15, .15, 0, .15, 0, f.c); for (const q of [-1, 0, 1]) s.ball(.016, .016, .01, q * .03, .19 + (q ? 0 : .04), .143, '#3a241a', { shade: 0 }); } else if (id === 'mangguo') { s.ball(.12, .16, .11, 0, .15, 0, f.c, { r: [0, 0, .3] }); s.ball(.07, .1, .06, -.03, .2, .055, '#ff8a3d', { r: [0, 0, .3] }); } else if (id === 'taozi') { s.ball(.15, .145, .14, 0, .14, 0, f.c); s.ball(.1, .1, .05, .03, .14, .1, '#ff7f92'); } else s.ball(.145, .13, .145, 0, .13, 0, f.c); if (id !== 'yezi') { s.cyl(.009, .012, .06, 0, .3, 0, '#6b4a32'); s.ball(.06, .012, .032, .055, .315, 0, '#63b84c', { r: [0, 0, .3] }); } return s.geo(); },
  mat(id) {
    const s = new Shape();
    if (id === 'zhi') { s.cyl(.03, .042, .6, 0, .05, 0, '#a37550', { r: [0, .3, 1.5] }); s.cyl(.02, .026, .24, .12, .13, .03, '#a37550', { r: [0, 0, -.7] }); s.ball(.07, .018, .04, .23, .23, .03, '#7cc65a', { r: [0, 0, .5] }); }
    else if (id === 'mu') { for (const [x, y] of [[-.13, .1], [.13, .1], [0, .3]]) { s.cyl(.11, .11, .5, x, y, 0, '#b07b4f', { r: [Math.PI / 2, 0, 0], seg: 12 }); s.cyl(.09, .09, .505, x, y, 0, '#ecc794', { r: [Math.PI / 2, 0, 0], seg: 12, shade: 0 }); } }
    else if (id === 'shi') { s.add(rockGeo(3), '#a5adb5', { s: [.24, .2, .22], p: [0, .15, 0] }); }
    else if (id === 'tu') { s.ball(.2, .13, .18, 0, .12, 0, '#c9815c'); s.ball(.12, .09, .11, .05, .24, .02, '#d28f69'); }
    else if (id === 'tie') { s.add(rockGeo(5), '#5f6d7d', { s: [.22, .2, .2], p: [0, .15, 0] }); for (const [x, y, z] of [[.1, .22, .12], [-.1, .16, .15], [.02, .32, .05]]) s.ball(.045, .045, .045, x, y, z, '#d9e6ee', { seg: 5, ring: 4 }); }
    else if (id === 'jin') { s.add(rockGeo(7), '#ffc933', { s: [.22, .17, .2], p: [0, .14, 0] }); }
    else if (id === 'cao') for (let i = 0; i < 7; i++) s.add(new THREE.ConeGeometry(.045, .42, 4), i % 2 ? '#6fb551' : '#84c962', { p: [(i - 3) * .045, .2, (i % 3 - 1) * .05], r: [0, i, -(i - 3) * .13] });
    return s.geo();
  },
  shell(id) {
    const s = new Shape(); if (id === 'haixing') { for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4; s.ball(.17, .045, .07, Math.sin(a) * .14, .04, Math.cos(a) * .14, '#ff8a5c', { r: [0, a - Math.PI / 2, 0] }); s.ball(.02, .02, .02, Math.sin(a) * .15, .085, Math.cos(a) * .15, '#ffd2a8', { shade: 0 }); } s.ball(.09, .06, .09, 0, .045, 0, '#ff8a5c'); }
    else if (id === 'baoluo') { s.ball(.2, .12, .13, 0, .1, 0, '#d9a066'); for (let i = 0; i < 9; i++)s.ball(.028, .02, .028, (hash2(i, 5) - .5) * .28, .19 - Math.abs(i - 4) * .004, (hash2(i, 9) - .5) * .13, '#7d4a2c', { shade: 0 }); }
    else if (id === 'yeguang') { for (let i = 0; i < 9; i++) { const t = i / 8, a = t * 9; s.ball(.15 * (1 - t * .8), .12 * (1 - t * .75), .15 * (1 - t * .8), Math.cos(a) * .09 * (1 - t), .1 + t * .24, Math.sin(a) * .09 * (1 - t), i % 2 ? '#79c7b8' : '#b9a7e0'); } }
    else { const c = id === 'yinghuabei' ? ['#ffb3c4', '#ffd5dd'] : ['#cbb79a', '#efe3cc']; for (let i = 0; i < 7; i++) { const a = (i - 3) * .3; s.ball(.16, .035, .045, Math.sin(a) * .11, .06, -Math.cos(a) * .11 + .06, i % 2 ? c[0] : c[1], { r: [.25, Math.PI / 2 - a, 0] }); } s.ball(.05, .035, .035, 0, .05, .09, c[0]); } return s.geo();
  },
  fossil(id) {
    const s = new Shape(), c = '#c7a981', d = '#8e7052'; if (id === 'hupo') { s.ball(.2, .24, .13, 0, .24, 0, '#ffab2e'); s.ball(.05, .03, .02, 0, .25, .125, '#5a3412', { shade: 0 }); s.ball(.03, .03, .02, .05, .27, .12, '#5a3412', { shade: 0 }); } else if (id === 'konglongdan') { s.ball(.2, .27, .2, 0, .27, 0, '#e5dcc0'); for (let i = 0; i < 12; i++) { const y = .1 + hash2(i, 3) * .33, r = .2 * Math.sqrt(1 - ((y - .27) / .27) ** 2), a = i * 2.4; s.ball(.03, .035, .03, Math.cos(a) * r, y, Math.sin(a) * r, '#9ab08a', { shade: .05 }); } } else {
      s.box(.56, .12, .46, 0, .06, 0, c); s.box(.5, .06, .4, 0, .14, 0, shade(c, 1.08));
      if (id === 'sanye') { s.ball(.12, .05, .17, 0, .17, 0, d); for (let i = 0; i < 6; i++)s.box(.2 - Math.abs(i - 2) * .015, .03, .022, 0, .21, -.1 + i * .045, shade(d, .8)); s.ball(.11, .05, .06, 0, .18, .15, d); }
      else if (id === 'juhe') for (let i = 0; i < 16; i++) { const t = i / 15, a = t * 11; s.ball(.05 - t * .032, .04, .05 - t * .032, Math.cos(a) * .15 * (1 - t), .18, Math.sin(a) * .15 * (1 - t), i % 2 ? d : shade(d, .85)); }
      else if (id === 'jiaoyin') { s.ball(.08, .015, .09, 0, .172, .07, d, { shade: 0 }); for (const q of [-1, 0, 1]) s.ball(.032, .015, .09, q * .085, .172, -.08 + Math.abs(q) * .03, d, { r: [0, -q * .45, 0], shade: 0 }); }
      else { s.add(new THREE.ConeGeometry(.085, .4, 10), '#efe4cb', { p: [0, .32, 0], r: [.12, 0, .2] }); s.cyl(.09, .1, .1, .035, .17, 0, d); }
    } return s.geo();
  },
  flowerStem(k) { const s = new Shape(); for (const [x, z, h] of k === 'rose' ? [[0, 0, .3], [.13, .08, .22], [-.12, .06, .24]] : [[0, 0, .36], [.14, .1, .27], [-.13, .06, .3]]) { s.cyl(.012, .016, h, x, h / 2, z, '#4f9d47'); s.ball(.11, .012, .035, x + .06, .08, z, '#66b956', { r: [0, .5, .6] }); s.ball(.11, .012, .035, x - .06, .08, z + .02, '#5cad4f', { r: [0, -.5, -.6] }); } return s.geo(); },
  flowerHead(k) {
    const s = new Shape(), W = '#ffffff'; for (const [x, z, h, r] of k === 'rose' ? [[0, 0, .33, 1], [.13, .08, .25, .85], [-.12, .06, .27, .8]] : [[0, 0, .38, 1], [.14, .1, .29, .85], [-.13, .06, .32, .8]]) {
      if (k === 'tulip') { for (let i = 0; i < 5; i++) { const a = i * 1.257; s.ball(.045 * r, .085 * r, .03 * r, x + Math.sin(a) * .04 * r, h + .04, z + Math.cos(a) * .04 * r, W, { r: [Math.cos(a) * .15, a, -Math.sin(a) * .15], shade: .2 }); } }
      else if (k === 'cosmos') { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; s.ball(.055 * r, .012, .032 * r, x + Math.sin(a) * .075 * r, h + .02, z + Math.cos(a) * .075 * r, W, { r: [0, a - Math.PI / 2, .2], shade: .1 }); } }
      else if (k === 'rose') { s.ball(.06 * r, .055 * r, .06 * r, x, h + .02, z, W, { shade: .3 }); for (let i = 0; i < 6; i++) { const a = i * 1.05; s.ball(.045 * r, .045 * r, .02 * r, x + Math.sin(a) * .055 * r, h + .01, z + Math.cos(a) * .055 * r, W, { r: [-.3 * Math.cos(a), a, .3 * Math.sin(a)], shade: .3 }); } }
      else { for (let i = 0; i < 6; i++) { const a = i * 1.047; s.ball(.075 * r, .014, .026 * r, x + Math.sin(a) * .07 * r, h + .045, z + Math.cos(a) * .07 * r, W, { r: [0, a - Math.PI / 2, .65], shade: .15 }); } }
    } return s.geo();
  },
  flowerEye(k) { const s = new Shape(); for (const [x, z, h, r] of k === 'rose' ? [[0, 0, .33, 1]] : [[0, 0, .38, 1], [.14, .1, .29, .85], [-.13, .06, .32, .8]]) if (k === 'cosmos' || k === 'lily') s.ball(.026 * r, .022 * r, .026 * r, x, h + .035 + (k === 'lily' ? .02 : 0), z, '#ffc933', { seg: 8, ring: 6 }); return s.pos.length ? s.geo() : null; },
  flowerIcon(k, c) { const s = new Shape(); s.add(GEO.flowerStem(k), null); const g = GEO.flowerHead(k).clone(), C = g.attributes.color, q = lin(FCOL[c][1]); for (let i = 0; i < C.count; i++)C.setXYZ(i, C.getX(i) * q[0], C.getY(i) * q[1], C.getZ(i) * q[2]); s.add(g, null); const e = GEO.flowerEye(k); if (e) s.add(e, null); return s.geo(); },
  seed(k, c) { const s = new Shape(); s.box(.36, .46, .07, 0, .23, 0, '#f3e6c4'); s.box(.36, .1, .075, 0, .42, 0, FCOL[c][1]); s.add(GEO.flowerIcon(k, c), null, { p: [0, .03, .06], s: [.8, .8, .3] }); return s.geo(); },
  sap(k) { const s = new Shape(); s.cyl(.17, .12, .2, 0, .1, 0, '#c9774f'); s.cyl(.155, .155, .02, 0, .2, 0, '#6d4a35', { shade: 0 }); s.cyl(.016, .02, .2, 0, .3, 0, '#8a5f40'); if (k === 'pine') s.add(new THREE.ConeGeometry(.15, .32, 9), '#3f8f5a', { p: [0, .5, 0] }); else { s.ball(.12, .11, .12, 0, .46, 0, '#6cbf56'); s.ball(.08, .08, .08, .08, .38, .04, '#7fd067'); if (k === 'fruit') s.ball(.04, .04, .04, .05, .47, .1, '#ff9d2e'); } return s.geo(); },
  special(k) {
    const s = new Shape();
    if (k === '@gold') { s.add(new THREE.ConeGeometry(.55, .75, 4), '#ffcf3d', { p: [0, .47, 0], r: [0, Math.PI / 4, 0], shade: .35 }); s.box(.9, .1, .9, 0, .05, 0, '#e0a91f'); }
    else if (k === '@xmas') { s.prop('pineM', .24); for (let i = 0; i < 20; i++) { const t = i / 19, a = i * 2.4, r = .42 * (1 - t) + .05; s.ball(.04, .04, .04, Math.cos(a) * r, .35 + t * .95, Math.sin(a) * r, ['#ff5a4f', '#ffd23f', '#6fc3ff', '#ffffff'][i % 4], { shade: .05, seg: 8, ring: 6 }); } s.add(new THREE.OctahedronGeometry(.1), '#ffe05a', { p: [0, 1.5, 0], shade: 0 }); s.box(.22, .18, .22, .34, .09, .3, '#e8505a'); s.box(.05, .19, .23, .34, .09, .3, '#fff3c4'); s.box(.18, .14, .18, -.3, .07, .34, '#4b9fd8'); s.box(.05, .15, .19, -.3, .07, .34, '#fff3c4'); }
    else if (k === '@snowman') { s.ball(.32, .29, .32, 0, .27, 0, '#ffffff', { shade: .1 }); s.ball(.23, .22, .23, 0, .68, 0, '#ffffff', { shade: .1 }); for (const q of [-1, 1]) { s.ball(.025, .032, .02, q * .08, .73, .205, '#2b2230', { shade: 0 }); s.cyl(.014, .02, .34, q * .38, .42, 0, '#8a5f40', { r: [0, 0, -q * 1.0] }); } s.add(new THREE.ConeGeometry(.03, .16, 8), '#ff8a3d', { p: [0, .67, .28], r: [Math.PI / 2, 0, 0] }); s.tor(.19, .05, 0, .5, 0, '#e8505a', { r: [Math.PI / 2, 0, 0] }); s.box(.09, .2, .04, .1, .4, .26, '#e8505a', { r: [-.15, 0, .1] }); s.cyl(.16, .16, .04, 0, .87, 0, '#3f7f8f'); s.cyl(.11, .12, .16, 0, .95, 0, '#3f7f8f'); }
    else if (k === '@chime') { s.cyl(.03, .04, 1.3, -.3, .65, 0, '#a37550'); s.cyl(.022, .025, .55, -.05, 1.27, 0, '#a37550', { r: [0, 0, 1.57] }); s.tor(.12, .014, .12, 1.12, 0, '#a37550', { r: [Math.PI / 2, 0, 0] }); s.cyl(.004, .004, .15, .12, 1.2, 0, '#ffffff'); for (let i = 0; i < 6; i++) { const a = i * 1.047, x = .12 + Math.cos(a) * .12, z = Math.sin(a) * .12, h = .2 + (i % 3) * .1; s.cyl(.004, .004, h, x, 1.12 - h / 2, z, '#ffffff', { shade: 0 }); s.ball(.045, .045, .02, x, 1.1 - h, z, ['#ffb3c4', '#d9a066', '#fff3df'][i % 3]); s.ball(.03, .03, .016, x, 1.18 - h, z, ['#79c7b8', '#ffd5dd', '#efd3a6'][i % 3]); } }
    else if (k === '@wreath') { s.cyl(.035, .04, 1.25, -.42, .62, 0, '#fff7ea'); s.cyl(.035, .04, 1.25, .42, .62, 0, '#fff7ea'); s.tor(.42, .035, 0, 1.24, 0, '#fff7ea', { arc: Math.PI }); for (let i = 0; i < 22; i++) { const a = i / 21 * Math.PI; s.ball(.085, .07, .07, Math.cos(a) * .42, 1.24 + Math.sin(a) * .42, 0, i % 2 ? '#6cbf56' : '#7fd067'); if (i % 2) s.ball(.05, .05, .05, Math.cos(a) * .42, 1.24 + Math.sin(a) * .42, .07, ['#ff9ac0', '#ffffff', '#ffd23f', '#ef6d6d'][i % 4], { shade: .1 }); } }
    else if (k === '@tank') { s.box(.72, .3, .5, 0, .15, 0, '#a37550'); s.box(.66, .36, .44, 0, .5, 0, '#a9def0', { shade: .06 }); s.box(.67, .06, .45, 0, .35, 0, '#f0d9a0'); for (const y of [.31, .69]) s.box(.72, .03, .5, 0, y, 0, '#3f5b66'); s.add(GEO.fish(FISH[8].m), null, { p: [.1, .52, .235], s: [.3, .3, .1] }); s.add(GEO.fish(FISH[13].m), null, { p: [-.17, .45, .235], s: [.22, .22, .1], r: [0, Math.PI, 0] }); for (const x of [-.26, .24]) s.ball(.02, .09, .012, x, .46, .225, '#4fae62'); }
    return s.geo();
  },
  furn(id) { const f = ITEM[id]; if (geoCache[id]) return geoCache[id]; const g = f.m[0] === '@' ? GEO.special(f.m) : propGeo(f.m, f.s); if (f.o.fire) { const s = new Shape(); s.add(g, null); for (let i = 0; i < 4; i++)s.cyl(.05, .05, .55, 0, .14, 0, '#8a5f40', { r: [1.2, i * .8, 0] }); s.add(new THREE.ConeGeometry(.17, .5, 7), '#ff7a2e', { p: [0, .4, 0], shade: 0 }); s.add(new THREE.ConeGeometry(.1, .34, 7), '#ffd84d', { p: [.03, .36, .07], shade: 0 }); return geoCache[id] = s.geo(); } return geoCache[id] = g; },
  item(id) { const i = ITEM[id]; switch (i.cat) { case 'fish': return GEO.fish(i.m); case 'bug': return GEO.bug(i.m); case 'fossil': return GEO.fossil(id); case 'shell': return GEO.shell(id); case 'mat': return ['zhi', 'mu', 'shi', 'tu', 'tie', 'jin', 'cao'].includes(id) ? GEO.mat(id) : GEO.extra(id); case 'fruit': return GEO.fruit(id); case 'flower': return GEO.flowerIcon(i.k, i.c); case 'seed': return GEO.seed(i.k, i.c); case 'sap': return GEO.sap(i.k); case 'furn': return GEO.furn(id); default: return GEO.extra(id); } },
};
function rockGeo(seed, d = 1) { const g = new THREE.IcosahedronGeometry(1, d), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = .84 + .3 * vnoise(x * 1.7 + seed * 9 + 20, y * 1.7 + z * 1.3 + 20); P.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; }
const icon = id => { const i = ITEM[id]; return Icons.of(id, () => GEO.item(id), i.cat === 'fish' ? .25 : i.cat === 'seed' ? .2 : i.cat === 'furn' && i.o.flat ? .5 : .6, i.cat === 'fish' ? .15 : i.cat === 'bug' ? .95 : i.cat === 'flower' || i.cat === 'seed' ? .25 : i.cat === 'shell' ? .9 : i.o && i.o.flat ? .9 : .45); };

// 圖示標籤：已經拍好就直接用，沒有就排隊
const ic = id => { if (Icons.cache[id]) return `src="${Icons.cache[id]}"`; if (!Icons.q.has(id)) Icons.q.set(id, () => icon(id)); return `src="${Icons.BLANK}" data-ic="${id}"`; };
