/* ============================================================
   My Wealth · parser.js — Excel 解析 + 自动分类引擎
   导出: CATEGORY_RULES, CAT_COLORS, classify(), parseExcel()
   ============================================================ */

// ----- 分类规则 -----
export const CATEGORY_RULES = [
  { name: '🏠 房租',  keys: ['房东','租金','房租','租房'] },
  { name: '🍚 餐饮',  keys: ['膳食中心','面庄','烧烤','夜市','餐馆','外卖','火锅','麻辣烫','烤鱼','麻辣','小吃','饭店','餐厅','食堂','螺蛳粉','米线','奶茶','茶','咖啡','麦当劳','肯德基','汉堡','鸡排','炸鸡','披萨','蛋糕','面包','猪脚饭','猪脚','手撕鸭','手撕鸡','干锅','卤菜','卤肉','冒菜','蛋包饭','铁板烧','石锅','炒饭','盖浇','鸡公煲','炸串','水饺','冰粉','凉皮','凉面','抄手','锅盔','煎饼','豆花','酸辣粉','麻辣拌','麻辣香锅','烧腊','肠粉','汤粉','蒸饺','小笼包','生煎','牛肉面','拉面','刀削面','螺蛳','酸菜鱼','黄焖鸡'] },
  { name: '🚗 交通',  keys: ['滴滴','轨道交通','通卡','公交','地铁','打车','出行','火车','高铁','机票','航空','加油站','停车','高速'] },
  { name: '🛒 购物',  keys: ['拼多多','淘宝','京东','超市','百货','便利店','商场','唯品会','闲鱼','天猫','苏宁','shop','宜家','名创优品','屈臣氏'] },
  { name: '🎮 娱乐',  keys: ['电竞','密室','台球','网费','网吧','KTV','影院','电影','剧本杀','棋牌','按摩','足浴','洗浴','酒吧','livehouse','演出','景点','门票','旅游','酒店','民宿'] },
  { name: '📱 数字服务', keys: ['百度网盘','电信','移动','联通','话费','会员','充值','腾讯','爱奇艺','优酷','B站','bilibili','网易云','QQ音乐','苹果','Apple','游戏','王者','原神','steam','Steam','天宸'] },
  { name: '🏫 学习',  keys: ['欧几里得考研','哈尔滨工程','大学缴费','图书','教材','文具','打印店','考研辅导','考试报名','培训费','课程费'] },
  { name: '❤️ 公益',  keys: ['分分捐','捐款','公益','慈善'] },
  { name: '💊 医疗',  keys: ['医院','药房','药店','诊所','体检','挂号'] },
];

// ----- 分类颜色映射 -----
export const CAT_COLORS = {
  '🏠 房租': '#ff3b30', '🍚 餐饮': '#ff9500', '🚗 交通': '#007aff',
  '🛒 购物': '#af52de', '🎮 娱乐': '#34c759', '📱 数字服务': '#ff2d55',
  '🏫 学习': '#5856d6', '❤️ 公益': '#ff3b30', '💊 医疗': '#ff6b35',
  '📦 其他': '#8e8e93', '💰 转账/红包': '#ff9500',
  '📥 收入': '#34c759', '↩️ 退款': '#34c759',
};

// ----- 自动分类 -----
export function classify(counterparty, product, ty, ie, amount) {
  if (ie === '收入') return '📥 收入';
  if (amount > 0 && (ty.includes('退款') || counterparty.includes('退款'))) return '↩️ 退款';
  const text = (counterparty + product + ty).toLowerCase();
  for (const rule of CATEGORY_RULES) {
    for (const key of rule.keys) {
      if (text.includes(key.toLowerCase())) return rule.name;
    }
  }
  if (ty === '转账' || ty === '微信红包' || ty === '微信红包（单发）') return '💰 转账/红包';
  if (ty === '扫二维码付款') return '📦 其他';
  return '📦 其他';
}

// ----- Excel 日期序列号转换 -----
function excelSerialToDate(serial) {
  const base = new Date(1899, 11, 30);
  return new Date(base.getTime() + serial * 86400000);
}

// ----- 金额格式化 -----
export function fmtMoney(v) {
  v = Math.abs(v);
  return v >= 10000 ? (v / 10000).toFixed(2) + '万' : v.toFixed(2);
}

// ----- 解析 Excel 为记录数组 -----
export function parseExcel(buffer) {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const raw = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  // 定位表头
  let headerIdx = -1;
  for (let i = 0; i < raw.length; i++) {
    const row = raw[i];
    if (row && row[0] === '交易时间' && row[1] === '交易类型') { headerIdx = i; break; }
  }
  if (headerIdx === -1) throw new Error('未找到账单表头，请确认是微信支付账单流水文件');

  // 逐行解析
  const results = [];
  for (let i = headerIdx + 1; i < raw.length; i++) {
    const r = raw[i];
    if (!r || !r[0]) continue;
    if (typeof r[0] === 'string' && (r[0].includes('---') || r[0].includes('共') || r[0].includes('收入：'))) continue;

    // 时间转换
    let timeStr = '';
    const t = r[0];
    if (typeof t === 'number' && t > 40000) {
      timeStr = excelSerialToDate(t).toISOString().replace('T', ' ').substring(0, 19);
    } else if (typeof t === 'string') {
      timeStr = t.trim();
    }
    if (!timeStr) continue;

    // 金额解析
    const amount = parseFloat(String(r[5]).replace(/[^0-9.\-]/g, ''));
    if (isNaN(amount)) continue;

    const counterparty = String(r[2] || '').trim();
    const product = String(r[3] || '').trim();
    const ty = String(r[1] || '').trim();
    const ie = String(r[4] || '').trim();

    results.push({
      time: timeStr,
      date: timeStr.substring(0, 10),
      month: timeStr.substring(0, 7),
      type: ty,
      counterparty,
      product,
      ie: ie,
      amount,
      method: String(r[6] || '').trim(),
      category: classify(counterparty, product, ty, ie, amount),
    });
  }
  return results;
}
