/* 卦象数据：源自 yijing-divination skill 的 references/hexagrams.md 与 scripts/divination.py，
   卦序、卦名、卦辞要义以通行本《周易》为准；由脚本生成，请勿手改。 */
window.YJ_DATA = {
  "trigrams": {
    "1": {
      "number": 1,
      "name": "乾",
      "symbol": "☰",
      "nature": "天",
      "bits": [
        1,
        1,
        1
      ],
      "attr": "刚健",
      "element": "金",
      "direction": "西北",
      "person": "父"
    },
    "2": {
      "number": 2,
      "name": "兑",
      "symbol": "☱",
      "nature": "泽",
      "bits": [
        1,
        1,
        0
      ],
      "attr": "悦",
      "element": "金",
      "direction": "西",
      "person": "少女"
    },
    "3": {
      "number": 3,
      "name": "离",
      "symbol": "☲",
      "nature": "火",
      "bits": [
        1,
        0,
        1
      ],
      "attr": "丽",
      "element": "火",
      "direction": "南",
      "person": "中女"
    },
    "4": {
      "number": 4,
      "name": "震",
      "symbol": "☳",
      "nature": "雷",
      "bits": [
        1,
        0,
        0
      ],
      "attr": "动",
      "element": "木",
      "direction": "东",
      "person": "长男"
    },
    "5": {
      "number": 5,
      "name": "巽",
      "symbol": "☴",
      "nature": "风",
      "bits": [
        0,
        1,
        1
      ],
      "attr": "入",
      "element": "木",
      "direction": "东南",
      "person": "长女"
    },
    "6": {
      "number": 6,
      "name": "坎",
      "symbol": "☵",
      "nature": "水",
      "bits": [
        0,
        1,
        0
      ],
      "attr": "险",
      "element": "水",
      "direction": "北",
      "person": "中男"
    },
    "7": {
      "number": 7,
      "name": "艮",
      "symbol": "☶",
      "nature": "山",
      "bits": [
        0,
        0,
        1
      ],
      "attr": "止",
      "element": "土",
      "direction": "东北",
      "person": "少男"
    },
    "8": {
      "number": 8,
      "name": "坤",
      "symbol": "☷",
      "nature": "地",
      "bits": [
        0,
        0,
        0
      ],
      "attr": "柔顺",
      "element": "土",
      "direction": "西南",
      "person": "母"
    }
  },
  "hexagramMap": {
    "1,1": 1,
    "8,8": 2,
    "6,4": 3,
    "7,6": 4,
    "6,1": 5,
    "1,6": 6,
    "8,6": 7,
    "6,8": 8,
    "5,1": 9,
    "1,2": 10,
    "8,1": 11,
    "1,8": 12,
    "1,3": 13,
    "3,1": 14,
    "8,7": 15,
    "4,8": 16,
    "2,4": 17,
    "7,5": 18,
    "8,2": 19,
    "5,8": 20,
    "3,4": 21,
    "7,3": 22,
    "7,8": 23,
    "8,4": 24,
    "1,4": 25,
    "7,1": 26,
    "7,4": 27,
    "2,5": 28,
    "6,6": 29,
    "3,3": 30,
    "2,7": 31,
    "4,5": 32,
    "1,7": 33,
    "4,1": 34,
    "3,8": 35,
    "8,3": 36,
    "5,3": 37,
    "3,2": 38,
    "6,7": 39,
    "4,6": 40,
    "7,2": 41,
    "5,4": 42,
    "2,1": 43,
    "1,5": 44,
    "2,8": 45,
    "8,5": 46,
    "2,6": 47,
    "6,5": 48,
    "2,3": 49,
    "3,5": 50,
    "4,4": 51,
    "7,7": 52,
    "5,7": 53,
    "4,2": 54,
    "4,3": 55,
    "3,7": 56,
    "5,5": 57,
    "2,2": 58,
    "5,6": 59,
    "6,2": 60,
    "5,2": 61,
    "4,7": 62,
    "6,3": 63,
    "3,6": 64
  },
  "hexagrams": {
    "1": {
      "number": 1,
      "name": "乾为天",
      "upper": 1,
      "lower": 1,
      "guaci": "元亨利贞",
      "meaning": "刚健创始，自强不息",
      "tendency": "大吉",
      "chapter": "上经"
    },
    "2": {
      "number": 2,
      "name": "坤为地",
      "upper": 8,
      "lower": 8,
      "guaci": "元亨，利牝马之贞",
      "meaning": "柔顺承载，厚德载物",
      "tendency": "吉",
      "chapter": "上经"
    },
    "3": {
      "number": 3,
      "name": "水雷屯",
      "upper": 6,
      "lower": 4,
      "guaci": "元亨利贞，勿用有攸往",
      "meaning": "初生艰难，积蓄待时",
      "tendency": "先难后成",
      "chapter": "上经"
    },
    "4": {
      "number": 4,
      "name": "山水蒙",
      "upper": 7,
      "lower": 6,
      "guaci": "亨，匪我求童蒙",
      "meaning": "启蒙求学，果行育德",
      "tendency": "中平，宜学",
      "chapter": "上经"
    },
    "5": {
      "number": 5,
      "name": "水天需",
      "upper": 6,
      "lower": 1,
      "guaci": "有孚，光亨贞吉",
      "meaning": "等待时机，需要耐心",
      "tendency": "吉，宜守候",
      "chapter": "上经"
    },
    "6": {
      "number": 6,
      "name": "天水讼",
      "upper": 1,
      "lower": 6,
      "guaci": "有孚窒惕，中吉",
      "meaning": "争讼纠纷，宜和解",
      "tendency": "不顺，宜和",
      "chapter": "上经"
    },
    "7": {
      "number": 7,
      "name": "地水师",
      "upper": 8,
      "lower": 6,
      "guaci": "贞，丈人吉",
      "meaning": "统众以正，纪律严明",
      "tendency": "中吉",
      "chapter": "上经"
    },
    "8": {
      "number": 8,
      "name": "水地比",
      "upper": 6,
      "lower": 8,
      "guaci": "吉，原筮元永贞",
      "meaning": "亲近团结，择善而从",
      "tendency": "吉",
      "chapter": "上经"
    },
    "9": {
      "number": 9,
      "name": "风天小畜",
      "upper": 5,
      "lower": 1,
      "guaci": "亨，密云不雨",
      "meaning": "小有蓄积，渐进发展",
      "tendency": "小吉",
      "chapter": "上经"
    },
    "10": {
      "number": 10,
      "name": "天泽履",
      "upper": 1,
      "lower": 2,
      "guaci": "履虎尾，不咥人",
      "meaning": "谨慎履行，以礼待人",
      "tendency": "有惊无险",
      "chapter": "上经"
    },
    "11": {
      "number": 11,
      "name": "地天泰",
      "upper": 8,
      "lower": 1,
      "guaci": "小往大来，吉亨",
      "meaning": "天地交泰，通达和谐",
      "tendency": "大吉",
      "chapter": "上经"
    },
    "12": {
      "number": 12,
      "name": "天地否",
      "upper": 1,
      "lower": 8,
      "guaci": "否之匪人",
      "meaning": "闭塞不通，否极泰来",
      "tendency": "不顺，待转机",
      "chapter": "上经"
    },
    "13": {
      "number": 13,
      "name": "天火同人",
      "upper": 1,
      "lower": 3,
      "guaci": "同人于野，亨",
      "meaning": "志同道合，和而不同",
      "tendency": "吉",
      "chapter": "上经"
    },
    "14": {
      "number": 14,
      "name": "火天大有",
      "upper": 3,
      "lower": 1,
      "guaci": "元亨",
      "meaning": "大有收获，丰盛光明",
      "tendency": "大吉",
      "chapter": "上经"
    },
    "15": {
      "number": 15,
      "name": "地山谦",
      "upper": 8,
      "lower": 7,
      "guaci": "亨，君子有终",
      "meaning": "谦虚受益，满招损",
      "tendency": "吉",
      "chapter": "上经"
    },
    "16": {
      "number": 16,
      "name": "雷地豫",
      "upper": 4,
      "lower": 8,
      "guaci": "利建侯行师",
      "meaning": "愉悦安乐，顺时而动",
      "tendency": "吉",
      "chapter": "上经"
    },
    "17": {
      "number": 17,
      "name": "泽雷随",
      "upper": 2,
      "lower": 4,
      "guaci": "元亨利贞",
      "meaning": "随从顺应，择善而随",
      "tendency": "吉",
      "chapter": "上经"
    },
    "18": {
      "number": 18,
      "name": "山风蛊",
      "upper": 7,
      "lower": 5,
      "guaci": "元亨，利涉大川",
      "meaning": "革新整治，振弊起衰",
      "tendency": "先乱后治",
      "chapter": "上经"
    },
    "19": {
      "number": 19,
      "name": "地泽临",
      "upper": 8,
      "lower": 2,
      "guaci": "元亨利贞",
      "meaning": "临近督导，居安思危",
      "tendency": "吉",
      "chapter": "上经"
    },
    "20": {
      "number": 20,
      "name": "风地观",
      "upper": 5,
      "lower": 8,
      "guaci": "盥而不荐，有孚颙若",
      "meaning": "观察审视，以德化人",
      "tendency": "中平，宜察",
      "chapter": "上经"
    },
    "21": {
      "number": 21,
      "name": "火雷噬嗑",
      "upper": 3,
      "lower": 4,
      "guaci": "亨，利用狱",
      "meaning": "咬合决断，去除障碍",
      "tendency": "中吉，宜决断",
      "chapter": "上经"
    },
    "22": {
      "number": 22,
      "name": "山火贲",
      "upper": 7,
      "lower": 3,
      "guaci": "亨，小利有攸往",
      "meaning": "文饰修养，质胜于文",
      "tendency": "小吉",
      "chapter": "上经"
    },
    "23": {
      "number": 23,
      "name": "山地剥",
      "upper": 7,
      "lower": 8,
      "guaci": "不利有攸往",
      "meaning": "剥落衰退，顺时保守",
      "tendency": "不顺，宜守",
      "chapter": "上经"
    },
    "24": {
      "number": 24,
      "name": "地雷复",
      "upper": 8,
      "lower": 4,
      "guaci": "亨，出入无疾",
      "meaning": "一阳来复，转机初现",
      "tendency": "转机，渐吉",
      "chapter": "上经"
    },
    "25": {
      "number": 25,
      "name": "天雷无妄",
      "upper": 1,
      "lower": 4,
      "guaci": "元亨利贞",
      "meaning": "真实无妄，顺天而行",
      "tendency": "吉，守正",
      "chapter": "上经"
    },
    "26": {
      "number": 26,
      "name": "山天大畜",
      "upper": 7,
      "lower": 1,
      "guaci": "利贞，不家食吉",
      "meaning": "大蓄积德，厚积薄发",
      "tendency": "吉",
      "chapter": "上经"
    },
    "27": {
      "number": 27,
      "name": "山雷颐",
      "upper": 7,
      "lower": 4,
      "guaci": "贞吉，观颐自求口实",
      "meaning": "颐养身心，慎言节食",
      "tendency": "中吉，宜养",
      "chapter": "上经"
    },
    "28": {
      "number": 28,
      "name": "泽风大过",
      "upper": 2,
      "lower": 5,
      "guaci": "栋桡，利有攸往",
      "meaning": "负重非常，宜果断行动",
      "tendency": "压力大，宜决",
      "chapter": "上经"
    },
    "29": {
      "number": 29,
      "name": "坎为水",
      "upper": 6,
      "lower": 6,
      "guaci": "习坎，有孚维心亨",
      "meaning": "重险在前，以诚渡险",
      "tendency": "险阻，以诚可渡",
      "chapter": "上经"
    },
    "30": {
      "number": 30,
      "name": "离为火",
      "upper": 3,
      "lower": 3,
      "guaci": "利贞亨，畜牝牛吉",
      "meaning": "光明依附，柔丽中正",
      "tendency": "中吉",
      "chapter": "上经"
    },
    "31": {
      "number": 31,
      "name": "泽山咸",
      "upper": 2,
      "lower": 7,
      "guaci": "亨利贞，取女吉",
      "meaning": "两情感应，虚心以受",
      "tendency": "吉，利姻缘",
      "chapter": "下经"
    },
    "32": {
      "number": 32,
      "name": "雷风恒",
      "upper": 4,
      "lower": 5,
      "guaci": "亨无咎利贞",
      "meaning": "恒久持守，不易其方",
      "tendency": "吉，宜恒",
      "chapter": "下经"
    },
    "33": {
      "number": 33,
      "name": "天山遁",
      "upper": 1,
      "lower": 7,
      "guaci": "亨，小利贞",
      "meaning": "退避隐遁，知进知退",
      "tendency": "宜退守",
      "chapter": "下经"
    },
    "34": {
      "number": 34,
      "name": "雷天大壮",
      "upper": 4,
      "lower": 1,
      "guaci": "利贞",
      "meaning": "壮盛强大，非礼弗履",
      "tendency": "吉，勿妄动",
      "chapter": "下经"
    },
    "35": {
      "number": 35,
      "name": "火地晋",
      "upper": 3,
      "lower": 8,
      "guaci": "康侯用锡马蕃庶",
      "meaning": "晋升进步，光明磊落",
      "tendency": "吉，宜进",
      "chapter": "下经"
    },
    "36": {
      "number": 36,
      "name": "地火明夷",
      "upper": 8,
      "lower": 3,
      "guaci": "利艰贞",
      "meaning": "光明受损，韬光养晦",
      "tendency": "不顺，宜藏",
      "chapter": "下经"
    },
    "37": {
      "number": 37,
      "name": "风火家人",
      "upper": 5,
      "lower": 3,
      "guaci": "利女贞",
      "meaning": "家庭和睦，各正其位",
      "tendency": "吉",
      "chapter": "下经"
    },
    "38": {
      "number": 38,
      "name": "火泽睽",
      "upper": 3,
      "lower": 2,
      "guaci": "小事吉",
      "meaning": "乖离矛盾，异中求同",
      "tendency": "小事吉",
      "chapter": "下经"
    },
    "39": {
      "number": 39,
      "name": "水山蹇",
      "upper": 6,
      "lower": 7,
      "guaci": "利西南不利东北",
      "meaning": "蹇难困阻，反身修德",
      "tendency": "险阻，宜修德",
      "chapter": "下经"
    },
    "40": {
      "number": 40,
      "name": "雷水解",
      "upper": 4,
      "lower": 6,
      "guaci": "利西南",
      "meaning": "困境解除，雨过天晴",
      "tendency": "转机，吉",
      "chapter": "下经"
    },
    "41": {
      "number": 41,
      "name": "山泽损",
      "upper": 7,
      "lower": 2,
      "guaci": "有孚元吉",
      "meaning": "减损节制，先损后益",
      "tendency": "先损后益",
      "chapter": "下经"
    },
    "42": {
      "number": 42,
      "name": "风雷益",
      "upper": 5,
      "lower": 4,
      "guaci": "利有攸往，利涉大川",
      "meaning": "增益施惠，乘势而进",
      "tendency": "大吉",
      "chapter": "下经"
    },
    "43": {
      "number": 43,
      "name": "泽天夬",
      "upper": 2,
      "lower": 1,
      "guaci": "扬于王庭",
      "meaning": "决断果敢，刚决柔",
      "tendency": "中吉，宜果决",
      "chapter": "下经"
    },
    "44": {
      "number": 44,
      "name": "天风姤",
      "upper": 1,
      "lower": 5,
      "guaci": "女壮，勿用取女",
      "meaning": "不期而遇，防微杜渐",
      "tendency": "宜谨慎",
      "chapter": "下经"
    },
    "45": {
      "number": 45,
      "name": "泽地萃",
      "upper": 2,
      "lower": 8,
      "guaci": "亨，王假有庙",
      "meaning": "聚集荟萃，人心归聚",
      "tendency": "吉",
      "chapter": "下经"
    },
    "46": {
      "number": 46,
      "name": "地风升",
      "upper": 8,
      "lower": 5,
      "guaci": "元亨，用见大人",
      "meaning": "上升发展，积小成大",
      "tendency": "吉，宜进",
      "chapter": "下经"
    },
    "47": {
      "number": 47,
      "name": "泽水困",
      "upper": 2,
      "lower": 6,
      "guaci": "亨贞大人吉",
      "meaning": "困顿之时，守正待时",
      "tendency": "困顿，守正待时",
      "chapter": "下经"
    },
    "48": {
      "number": 48,
      "name": "水风井",
      "upper": 6,
      "lower": 5,
      "guaci": "改邑不改井",
      "meaning": "井养不穷，修德不已",
      "tendency": "中吉",
      "chapter": "下经"
    },
    "49": {
      "number": 49,
      "name": "泽火革",
      "upper": 2,
      "lower": 3,
      "guaci": "己日乃孚",
      "meaning": "变革更新，顺天应人",
      "tendency": "吉，宜革新",
      "chapter": "下经"
    },
    "50": {
      "number": 50,
      "name": "火风鼎",
      "upper": 3,
      "lower": 5,
      "guaci": "元吉亨",
      "meaning": "鼎新革故，稳中求成",
      "tendency": "大吉",
      "chapter": "下经"
    },
    "51": {
      "number": 51,
      "name": "震为雷",
      "upper": 4,
      "lower": 4,
      "guaci": "亨，震来虩虩",
      "meaning": "震动警醒，恐惧致福",
      "tendency": "有惊无险",
      "chapter": "下经"
    },
    "52": {
      "number": 52,
      "name": "艮为山",
      "upper": 7,
      "lower": 7,
      "guaci": "艮其背不获其身",
      "meaning": "适时而止，动静不失",
      "tendency": "宜止守",
      "chapter": "下经"
    },
    "53": {
      "number": 53,
      "name": "风山渐",
      "upper": 5,
      "lower": 7,
      "guaci": "女归吉利贞",
      "meaning": "渐进有序，循序渐进",
      "tendency": "吉，宜渐进",
      "chapter": "下经"
    },
    "54": {
      "number": 54,
      "name": "雷泽归妹",
      "upper": 4,
      "lower": 2,
      "guaci": "征凶无攸利",
      "meaning": "急于求成则不利",
      "tendency": "不顺，宜守",
      "chapter": "下经"
    },
    "55": {
      "number": 55,
      "name": "雷火丰",
      "upper": 4,
      "lower": 3,
      "guaci": "亨，王假之",
      "meaning": "丰盛盛大，日中则昃",
      "tendency": "吉，盛极思变",
      "chapter": "下经"
    },
    "56": {
      "number": 56,
      "name": "火山旅",
      "upper": 3,
      "lower": 7,
      "guaci": "小亨，旅贞吉",
      "meaning": "旅途在外，柔顺谨慎",
      "tendency": "小吉，宜谨慎",
      "chapter": "下经"
    },
    "57": {
      "number": 57,
      "name": "巽为风",
      "upper": 5,
      "lower": 5,
      "guaci": "小亨利有攸往",
      "meaning": "顺从谦逊，随风而入",
      "tendency": "小吉",
      "chapter": "下经"
    },
    "58": {
      "number": 58,
      "name": "兑为泽",
      "upper": 2,
      "lower": 2,
      "guaci": "亨利贞",
      "meaning": "喜悦和乐，以诚交友",
      "tendency": "吉",
      "chapter": "下经"
    },
    "59": {
      "number": 59,
      "name": "风水涣",
      "upper": 5,
      "lower": 6,
      "guaci": "亨，王假有庙",
      "meaning": "涣散重聚，聚合人心",
      "tendency": "中吉",
      "chapter": "下经"
    },
    "60": {
      "number": 60,
      "name": "水泽节",
      "upper": 6,
      "lower": 2,
      "guaci": "亨，苦节不可贞",
      "meaning": "节制适度，过犹不及",
      "tendency": "中吉，宜节制",
      "chapter": "下经"
    },
    "61": {
      "number": 61,
      "name": "风泽中孚",
      "upper": 5,
      "lower": 2,
      "guaci": "豚鱼吉，利涉大川",
      "meaning": "诚信中实，信及万物",
      "tendency": "吉",
      "chapter": "下经"
    },
    "62": {
      "number": 62,
      "name": "雷山小过",
      "upper": 4,
      "lower": 7,
      "guaci": "亨利贞",
      "meaning": "小有过越，宜下不宜上",
      "tendency": "小吉，宜低调",
      "chapter": "下经"
    },
    "63": {
      "number": 63,
      "name": "水火既济",
      "upper": 6,
      "lower": 3,
      "guaci": "亨小利贞",
      "meaning": "大功已成，慎防终乱",
      "tendency": "吉，防终乱",
      "chapter": "下经"
    },
    "64": {
      "number": 64,
      "name": "火水未济",
      "upper": 3,
      "lower": 6,
      "guaci": "亨，小狐汔济",
      "meaning": "事未竟成，慎终如始",
      "tendency": "将成，宜慎终",
      "chapter": "下经"
    }
  },
  "trigramsByBits": {
    "1,1,1": 1,
    "1,1,0": 2,
    "1,0,1": 3,
    "1,0,0": 4,
    "0,1,1": 5,
    "0,1,0": 6,
    "0,0,1": 7,
    "0,0,0": 8
  }
};
