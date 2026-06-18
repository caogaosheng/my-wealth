/* ============================================================
   My Wealth · parser.js — Excel 解析 + CSV 解析 + 自动分类引擎
   导出: CATEGORY_RULES, CAT_COLORS, classify(), parseExcel(), parseAlipayCSV()
   ============================================================ */

// ----- 支付宝交易分类 → 内部分类映射 -----
const ALIPAY_CAT_MAP = {
  '餐饮美食': '🍚 餐饮',
  '交通出行': '🚗 交通',
  '日用百货': '🛒 购物',
  '文化休闲': '🎮 娱乐',
  '商业服务': '📱 数字服务',
  '家居家装': '🛒 购物',
  '服饰美容': '🛒 购物',
  '数码家电': '📱 数字服务',
  '医疗教育': { edu: '🏫 学习', med: '💊 医疗' },
  '通讯物流': '📱 数字服务',
  '转账红包': '💰 转账/红包',
};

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
  // 关键词匹配优先（收入/支出/退款都走）
  const text = (counterparty + product + ty).toLowerCase();
  for (const rule of CATEGORY_RULES) {
    for (const key of rule.keys) {
      if (text.includes(key.toLowerCase())) return rule.name;
    }
  }
  // 退款没匹配到关键词 → 兜底退款分类
  if (amount > 0 && (ty.includes('退款') || counterparty.includes('退款'))) return '↩️ 退款';
  // 收入没匹配到 → 兜底
  if (ie === '收入') return '📥 收入';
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
      source: 'wechat',
    });
  }
  return results;
}

// ----- CSV 行解析（处理引号内逗号） -----
function parseCSVLine(line) {
  const result = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') { quoted = !quoted; }
    else if (ch === ',' && !quoted) { result.push(cur.trim()); cur = ''; }
    else { cur += ch; }
  }
  result.push(cur.trim());
  return result;
}

// ----- 支付宝分类映射 -----
function alipayClassify(aliCat, counterparty, product, ie, amount) {
  if (ie === '退款' || aliCat === '退款') return '↩️ 退款';

  if (aliCat && aliCat !== '其他') {
    const mapped = ALIPAY_CAT_MAP[aliCat];
    if (mapped) {
      if (typeof mapped === 'object') {
        const text = (counterparty + product).toLowerCase();
        if (text.includes('药') || text.includes('医') || text.includes('体检') || text.includes('挂号')) {
          return mapped.med;
        }
        return mapped.edu;
      }
      return mapped;
    }
  }

  // 兜底（收入也走关键词匹配，匹配不到才返回 '📥 收入'）
  return classify(counterparty, product, aliCat || '', ie, amount);
}

// ----- 解析支付宝 CSV -----
export function parseAlipayCSV(text) {
  // 去除可能的 BOM 头
  if (text.charCodeAt(0) === 0xFEFF || text.charCodeAt(0) === 0xFFFE) { text = text.slice(1); }
  // 去除零宽字符
  text = text.replace(/^[\u200B-\u200F\uFEFF]+/, '');

  const lines = text.split(/\r?\n/);

  // 定位表头行 — 用 includes 比 startsWith 更稳健（兼容不同编码/空白）
  let headerIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.includes('交易时间') && line.includes('交易分类') && line.includes('收/支')) {
      headerIdx = i;
      break;
    }
  }
  if (headerIdx === -1) {
    // 调试：打印前 5 行帮助定位
    const preview = lines.slice(0, 5).map((l, i) => `[${i}] "${l.substring(0, 60)}"`).join('\n');
    throw new Error('未找到支付宝账单表头，请确认是支付宝交易明细文件\n前5行预览：\n' + preview);
  }

  const header = parseCSVLine(lines[headerIdx]);
  // header: 交易时间,交易分类,交易对方,对方账号,商品说明,收/支,金额,收/付款方式,交易状态,交易订单号,商家订单号,备注
  const idx = {
    time: header.indexOf('交易时间'),
    cat: header.indexOf('交易分类'),
    counterparty: header.indexOf('交易对方'),
    product: header.indexOf('商品说明'),
    ie: header.indexOf('收/支'),
    amount: header.indexOf('金额'),
    method: header.indexOf('收/付款方式'),
  };

  const results = [];
  for (let i = headerIdx + 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith('---') || line.startsWith('------------------------')) continue;

    const cols = parseCSVLine(line);
    if (cols.length < 7) continue;

    const timeStr = cols[idx.time] || '';
    const aliCat = cols[idx.cat] || '';
    const counterparty = cols[idx.counterparty] || '';
    const product = cols[idx.product] || '';
    const ie = cols[idx.ie] || '';
    const amountStr = cols[idx.amount] || '';
    const method = cols[idx.method] || '';

    if (!timeStr) continue;

    const amount = parseFloat(amountStr);
    if (isNaN(amount)) continue;

    // 跳过"不计收支"（内部转账/提现/余额宝等）
    if (ie === '不计收支') continue;

    results.push({
      time: timeStr,
      date: timeStr.substring(0, 10),
      month: timeStr.substring(0, 7),
      type: aliCat,
      counterparty,
      product,
      ie: ie,
      amount,
      method,
      category: alipayClassify(aliCat, counterparty, product, ie, amount),
      source: 'alipay',
    });
  }
  return results;
}
