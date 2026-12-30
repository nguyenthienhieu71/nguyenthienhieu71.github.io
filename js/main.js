import { createSpace } from './space.js';
import { multiverse } from './multiverse.js';
import { esi, web, atlas, techs } from './demos.js';
import { gate } from './gates.js';
import { life, axis } from './life.js';
import { split, flock } from './tide.js';
import { createDrift } from './drift.js';
import { puppet, POSES } from './puppet.js';
import { createMusic } from './music.js';
import { createLast } from './last.js';
import { createDie } from './dice.js';
import { SLIT } from './quanta.js';
import { inscribe, charm, cut, OVAL } from './reveal.js';
import { createFate, FACES } from './fate.js';
import EN from './en.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const mix = (a, b, k) => a + (b - a) * k;
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private window */ } },
};
const still = () => root.classList.contains('still');

/* ---------- words: Vietnamese lives in the page, English in en.js ---------- */
const VI = {
  'drift.earth': 'Trái Đất', 'drift.all': 'Vũ trụ', 'drift.y': '{y} năm {d} ngày', 'drift.d': '{d} ngày {h} giờ', 'drift.p': '10{n} giây', 'drift.s': '{n} giây', 'drift.days': '{n} ngày', 'drift.years': '{n} năm', 'drift.my': '{n} triệu năm', 'drift.gy': '{n} tỷ năm',
  'time.h': '{h} giờ', 'time.hm': '{h} giờ {m} phút', 'time.dh': '{d} ngày {h} giờ',
  'esi.x': '{x} lần Trái Đất',
  'atlas.say': '{n}: một năm dài {d} ngày Trái Đất, cách Mặt Trời {a} AU.', 'atlas.sayY': '{n}: một năm dài {y} năm Trái Đất, cách Mặt Trời {a} AU.',
  'planet.0': 'Sao Thủy', 'planet.1': 'Sao Kim', 'planet.2': 'Trái Đất', 'planet.3': 'Sao Hỏa', 'planet.4': 'Sao Mộc', 'planet.5': 'Sao Thổ', 'planet.6': 'Sao Thiên Vương', 'planet.7': 'Sao Hải Vương',
  'tech.used': '{t} có mặt trong {list}.', 'tech.exo': 'Khám phá ngoại hành tinh',
  'hey.0': 'Alo, Trái Đất nghe rõ không?', 'hey.1': 'Ai cắt dây của mình thế?', 'hey.2': 'Chỗ này hút thật sự.', 'hey.3': 'Đừng chạm vào mình nhé.', 'hey.4': 'Mình ổn. Chắc vậy.', 'hey.5': 'Tối nay chắc về muộn.',
  'grow.say': 'Từ lúc bạn dừng ở đây, một thiên hà cách 100 triệu năm ánh sáng đã lùi xa thêm {n} km.',
  'dice.t3': 'Có thứ gì đó trong xúc xắc vừa nứt.', 'dice.t4': 'Vết nứt đang lan ra. Bạn thật sự không muốn nhìn vào trong à?', 'dice.t5': 'Ánh sáng đang lọt ra ngoài. Gieo thêm lần nữa là vỡ.', 'dice.t6': 'Nó không chịu nổi nữa rồi.', 'dice.broken': 'Vỡ rồi. Không còn mặt nào để đọc, chỉ còn thứ ở bên trong. Rơi vào đi.', 'dice.mend': 'Ghép xúc xắc lại',
  'f7.n': "Người gieo",
  'f7.a.h': "Xúc xắc vỡ, và thứ bên trong tràn ra.", 'f7.a.p': "Trong đó có cả một thiên hà. Bạn đã gieo nó sáu lần mà chưa lần nào nhìn vào.",
  'f7.b.h': "Đó không phải viên duy nhất.", 'f7.b.p': "Viên nào ở đây cũng mang một thiên hà của riêng mình. Không viên nào biết mình đang bị gieo.",
  'f7.c.h': "Có người đang gieo chúng.", 'f7.c.p': "Người ấy làm bằng sao, và lớn đến mức một hố đen chỉ vừa làm vầng sáng sau đầu. Bạn thấy bộ đồ đó quen không?",
  'f7.d.h': "Nhìn vào kính mũ đi.", 'f7.d.p': "Trong đó có một phi hành gia tí hon đang rơi, ngay bên chân trời sự kiện.",
  'f7.e.h': "Vậy ra người gieo là bạn.", 'f7.e.p': "Người gieo nằm trong viên xúc xắc, viên xúc xắc nằm trong tay người gieo. Đi ra ngoài mãi, bạn lại về đúng chỗ này.",
  'f7.f.h': "Bạn vừa rơi qua chân trời sự kiện.", 'f7.f.p': "Bạn không thấy có gì khác lạ. Nhưng với người đứng ngoài, hình ảnh của bạn chậm dần, đỏ dần, rồi mờ hẳn ngay tại đó.",
  'f7.g.h': "Từ đây, điểm kì dị là tương lai.", 'f7.g.p': "Nó không còn là một nơi để tránh, mà là một thời khắc sắp tới. Đầu ngón tay rơi nhanh hơn vai, nên bạn bị kéo thành sợi.",
  'f7.h.h': "Không gian mất nhịp.", 'f7.h.p': "Theo Belinski, Khalatnikov và Lifshitz, càng gần điểm kì dị, không gian càng bị kéo dài rồi ép lại theo những hướng thay đổi hỗn loạn.",
  'f7.i.h': "Mọi lúc của bạn, cùng một lúc.", 'f7.i.p': "Phương trình của Einstein dừng lại ở đây. Từ chỗ này trở đi không ai biết có gì, nên mình đành tưởng tượng.",
  'reveal.done': 'Đã chép', 'reveal.copy': 'Chép email',
  'dice.wait': 'Khi nó còn trên không, cả sáu mặt đều đúng.', 'dice.got': 'Ra mặt {n}: {name}. Rơi vào trong để xem chuyện gì xảy ra.', 'dice.force': 'Bắt nó ra mặt {n}: {name}',
  'f1.n': "Con quỷ của Laplace",
  'f1.a.h': "Có một con quỷ biết hết mọi thứ.", 'f1.a.p': "Năm 1814, Laplace hình dung một trí tuệ biết vị trí và chuyển động của từng hạt trong vũ trụ. Với nó, không có gì là bất ngờ.",
  'f1.b.h': "Nó biết bạn sắp rê chuột tới đâu.", 'f1.b.p': "Đám chỉ vàng này chỉ tuân theo ba phương trình, không chút may rủi. Vậy mà lệch một phần triệu lúc đầu là tương lai rẽ sang hướng khác.",
  'f1.c.h': "Rồi nó nhắm mắt.", 'f1.c.p': "Cơ học lượng tử không cho ai biết chính xác cả vị trí lẫn vận tốc cùng lúc. Con quỷ mất đúng thứ nó cần.",
  'f2.n': "Các chiều không gian cao hơn",
  'f2.a.h': "Điểm, đường, mặt, khối. Rồi thêm một bước.", 'f2.a.p': "Kéo một khối lập phương theo hướng thứ tư, bạn được một tesseract. Thứ bạn đang thấy chỉ là cái bóng của nó.",
  'f2.b.h': "Đây là bên trong chiều thứ tư.", 'f2.b.p': "Bốn hướng, hướng nào cũng vuông góc với ba hướng còn lại. Rê chuột để xoay cả mạng lưới.",
  'f2.c.h': "Sáu chiều nữa có thể đang cuộn trong từng điểm.", 'f2.c.p': "Đây là lát cắt của một đa tạp Calabi–Yau, hình dạng mà lý thuyết dây cần đến. Chưa ai quan sát được những chiều này.",
  'f3.n': "Đa vũ trụ",
  'f3.a.h': "Mỗi lần gieo, thế giới rẽ nhánh.", 'f3.a.p': "Theo cách hiểu của Hugh Everett, xúc xắc ra đủ cả sáu mặt. Bạn chỉ đang ở nhánh thấy mặt 3.",
  'f3.b.h': "Ở đâu đó có một Hiếu khác.", 'f3.b.p': "Rồng, bạch tuộc, giấy gấp, cả một chòm sao. Mỗi bong bóng có luật vật lý riêng, và trong đó cũng có người đang rơi. Trỏ hoặc chạm vào để làm quen.",
  'f3.c.h': "Nhiều đến mức đếm không xuể.", 'f3.c.p': "Lý thuyết dây gợi ý khoảng 10⁵⁰⁰ kiểu vũ trụ khác nhau. Bạn sắp rơi trở lại đúng một cái.",
  'f4.n': "Khu rừng đen",
  'f4.a.h': "Vũ trụ là một khu rừng đen.", 'f4.a.p': "Trong tiểu thuyết của Lưu Từ Hân, mỗi nền văn minh là một thợ săn bước đi thật khẽ. Rê chuột để soi đèn. Có thứ đang nhìn lại bạn.",
  'f4.b.h': "Đừng lên tiếng.", 'f4.b.p': "Ai để lộ vị trí sẽ bị xóa sổ trước. Bấm vào khoảng trống để gửi đi một tín hiệu, nếu bạn dám.",
  'f4.c.h': "Rồi không gian mất đi một chiều.", 'f4.c.p': "Đòn đánh cuối cùng ép mọi thứ xuống mặt phẳng, thành một bức tranh không có bề dày.",
  'f5.n': "Sự sống gốc silic",
  'f5.a.h': "Nếu sự sống không chọn carbon thì sao?", 'f5.a.p': "Silic nằm ngay dưới carbon trong bảng tuần hoàn và cũng nối được bốn liên kết. Đây là cách các nguyên tử của nó đứng cạnh nhau.",
  'f5.b.h': "Một sinh vật nghĩ bằng ánh sáng.", 'f5.b.p': "Nó lớn lên như thạch anh, và một ý nghĩ có thể kéo dài cả thế kỷ. Đây là tưởng tượng: chưa ai tìm thấy sinh vật nào như vậy.",
  'f5.c.h': "Hoặc chính chúng ta đang nuôi nó.", 'f5.c.p': "Thành phố này là một con chip. Chiếc máy bạn đang dùng để đọc dòng này cũng làm từ silic.",
  'f6.n': "Phân rã chân không",
  'f6.a.h': "Có thể vũ trụ đang nằm nhầm đáy.", 'f6.a.p': "Nếu chân không của chúng ta chỉ là một thung lũng tạm, một cú nhảy lượng tử có thể đưa nó xuống đáy thật. Không có lần gieo nào lớn hơn thế.",
  'f6.b.h': "Sẽ không ai kịp nhìn thấy nó.", 'f6.b.p': "Bong bóng chân không mới nở ra gần bằng tốc độ ánh sáng. Tin báo và tận thế tới cùng một lúc.",
  'f6.c.h': "Bên trong, vật lý đã khác.", 'f6.c.p': "Hằng số khác, lực khác, có thể chẳng còn nguyên tử nào. Rồi tất cả co lại về một điểm.",
  'mv.fall': 'Hiếu, vũ trụ này', 'mv.fallText': 'Ơ, về nhà rồi. Mà vẫn đang rơi.',
  'mv.cat': 'Hiếu, vũ trụ loài mèo', 'mv.catText': 'Hộp nào cũng chui vào. Hố đen cũng là một cái hộp.',
  'mv.bones': 'Hiếu, vũ trụ cũ kỹ', 'mv.bonesText': 'Chờ build xong từ thời Big Bang trước.',
  'mv.diver': 'Hiếu, vũ trụ dưới biển', 'mv.diverText': 'Hai vạn dặm dưới chân trời sự kiện.',
  'mv.robot': 'Hiếu, vũ trụ máy móc', 'mv.robotText': 'Lỗi 0x71: không tìm thấy mặt đất.',
  'mv.dragon': "Hiếu, vũ trụ con Rồng", 'mv.dragonText': "Con Rồng cháu Tiên, theo nghĩa đen.",
  'mv.octo': "Hiếu, vũ trụ tám tay", 'mv.octoText': "Tám tay, vẫn không kịp nắm lấy cái gì.",
  'mv.paper': "Hiếu, vũ trụ giấy", 'mv.paperText': "Không gian cong à? Ở đây chỉ gấp thôi.",
  'mv.pixel': "Hiếu, vũ trụ 8-bit", 'mv.pixelText': "Hết mạng rồi. Bỏ thêm xu để rơi tiếp.",
  'mv.anti': "Hiếu, vũ trụ phản vật chất", 'mv.antiText': "Đừng bắt tay mình. Thật đấy.",
  'mv.maple': "Hiếu, vũ trụ cây cối", 'mv.mapleText': "Rơi chậm lắm. Mình có cả mùa thu.",
  'mv.stars': "Hiếu, vũ trụ chòm sao", 'mv.starsText': "Bạn đang nhìn mình của nhiều năm trước.",
  'mv.hyper': "Hiếu, vũ trụ bốn chiều", 'mv.hyperText': "Mình vừa xoay nửa vòng qua chiều thứ tư. Tay phải thành tay trái rồi.",
  'mv.free': "Hiếu, vũ trụ thức tỉnh", 'mv.freeText': "Hít một hơi chân không. Mình đâu có rơi, mình đang bay.",
  'mv.all': 'Hội đồng Hiếu đã đủ người', 'mv.allText': 'Mười bốn vũ trụ, một hố đen, và chỉ một người biết bay.',
};
$$('[data-t]').forEach((e) => { VI[e.dataset.t] = e.textContent; });
$$('[data-ta]').forEach((e) => { VI[e.dataset.ta] = e.getAttribute('aria-label'); });
let words = VI;
const t = (k, v = {}) => (words[k] ?? VI[k] ?? k).replace(/\{(\w+)\}/g, (_, n) => v[n]);
const num = (v, d = 0) => v.toLocaleString(root.lang === 'en' ? 'en-US' : 'vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });

/* ---------- measures ---------- */
const hero = $('.hero'), fall = $('#fall'), work = $('#work'), stack = $('#stack'), bang = $('#bang'), merge = $('#merge'), diceAt = $('#dice'), fateAt = $('#fate');
let vw = 1, vh = 1, at = {};
function measure() {
  vw = root.clientWidth; vh = innerHeight;
  const top = (e) => Math.round(e.getBoundingClientRect().top + scrollY);
  at = { fall: top(fall), work: top(work), stack: top(stack), merge: top(merge), dice: top(diceAt), fate: top(fateAt), bang: top(bang), end: Math.max(1, root.scrollHeight - vh) };
  space?.resize(vw, vh, devicePixelRatio || 1);
  if (vw !== living.w || vh !== living.h) { living.w = vw; living.h = vh; living.resize(vw, vh, devicePixelRatio || 1); }
  dirty = true;
}

/* ---------- space ---------- */
let dirty = true, clock = 8, gulpAt = -9;
const space = createSpace($('#space'));
if (!space) root.classList.add('flat');
const ptr = { x: 0, y: 0, tx: 0, ty: 0, mass: 0, want: 0 };
const wave = { x: 0, y: 0, at: -99 };
const units = (x, y) => { const m = Math.min(vw, vh); return [(x - vw / 2) / m, (vh / 2 - y) / m]; };
const ripple = (x, y) => { [wave.x, wave.y] = units(x, y); wave.at = clock; };
const small = () => vw < 900;
// each thing swallowed makes the disk flare a little
const living = life($('#life'), { swallowed: () => { if (clock - gulpAt > 2.4) { gulpAt = clock; gulpSize = .38; } } });
let gulpSize = 1, nextWave = 6;

// the hole's place on screen, which the astronaut needs as much as the shader does
function holeAt(p) {
  const k = smooth((p - .25) * 1.5);
  return small() ? { c: [mix(.12, 0, k), mix(.52, .1, k)], zoom: .82 } : { c: [mix(Math.min(.56, vw / vh * .27), .3, k), mix(.04, 0, k)], zoom: 1 };
}
const holeP = () => clamp(scrollY / Math.max(1, at.work - vh));
function holePx() {
  const { c } = holeAt(holeP()), m = Math.min(vw, vh);
  return { x: vw / 2 + c[0] * m, y: vh / 2 - c[1] * m };
}

const lerp2 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
const starC = () => (small() ? { c: [.1, .5], zoom: .8 } : { c: [Math.min(.5, vw / vh * .24), .02], zoom: 1 });
const px = ({ c, zoom }) => { const m = Math.min(vw, vh); return { x: vw / 2 + c[0] * m, y: vh / 2 - c[1] * m, zoom }; };
// the ending pauses at one moment, just after the blast, while the first light and the web have their turn
const HOLD = .25, SPAN = 2580, OWN = 680, MEET = 700, TELL = 800, SEAL = .87 * MEET, PAUSE = SPAN - OWN;
const endP = (y) => clamp((y - at.bang + vh * .05) / Math.max(1, at.end - at.bang - vh * .1)) * SPAN;
const bangP = (y) => { const u = endP(y), h = HOLD * OWN; return u < h ? u / OWN : u < h + PAUSE ? HOLD : (u - PAUSE) / OWN; };
// first whoever is there, then the light
// (it waits, with the die in its hand, while what was in the die is shown)
const metP = (y) => endP(y) - HOLD * OWN, tellP = (y) => clamp((metP(y) - SEAL) / TELL);
const godP = (y) => { const u = metP(y); return clamp((u < SEAL ? u : Math.max(SEAL, u - TELL)) / MEET); }, eraP = (y) => clamp((metP(y) - MEET - TELL) / (PAUSE - MEET - TELL));
// the blast is in the middle of everything; once it is only a galaxy, it moves aside for the words
function bangC(b) {
  const rest = small() ? { c: [0, .24], zoom: .8 } : { c: [-Math.min(.5, vw / vh * .24), .04], zoom: 1 }, k = smooth((b - .73) / .14);
  return { c: lerp2([0, 0], rest.c, k), zoom: mix(small() ? .85 : 1, rest.zoom, k) };
}
// where the far mouth of the wormhole drifts to: the same sum the shader does
const throat = (p) => [.10 * Math.sin(p * 9 + clock * .11) + ptr.x * vw / 2 / Math.min(vw, vh) * .05, .10 * Math.cos(p * 7 + clock * .09) + ptr.y * vh / 2 / Math.min(vw, vh) * .05];

/* One unbroken shot: the wormhole opens inside the dark of the hole, the neutron star is first seen
   through its far end, and the star shrinks to the point that everything comes out of. */
// the second star: how close, how fast, and what is left
let orbit = 0;
function pairAt(y) {
  const run = Math.max(1, at.dice - vh - at.merge), come = clamp((y - at.merge + vh * .9) / (vh * .9)), tau = clamp((y - at.merge) / (run * .78)), after = clamp((y - at.merge - run * .78) / (run * .22 + vh * .3));
  const near = Math.pow(1 - tau, .36), sep = mix(2.4, .66, 1 - (1 - come) ** 2) * near, on = smooth(come * 1.25);
  // closer means faster, by Kepler; held to a pace that is kind to the eyes
  return { come, tau, after, sep, on, pace: Math.min(7.5, 1.05 * Math.pow(Math.max(1 - tau, .001), -.375)) * (tau < 1 ? 1 : 0), h: tau < 1 ? on * .034 * Math.min(1, .17 / (sep + .08)) : 0 };
}
/* The die. Four scenes on one stretch of scroll: every throw at once, an electron, two slits, and a throw of your own. */
const die = createDie();
// it holds together until there is something to show for it
// but it does not hold for ever: a slow machine or a slow line must not keep it in one piece
die.may = () => { const s = (performance.now() - tossed) / 1000; return !space || (space.has(14) && (space.has(15) || s > 3)) || s > 7; };
const diceP = (y) => clamp((y - at.dice + vh * .22) / Math.max(1, at.fate - at.dice - vh * .02));
const fateP = (y) => clamp((y - at.fate + vh * .20) / Math.max(1, at.bang - at.fate)), fate = createFate($('#life'));
const IN = .585;
function fateShot(f, a, L, S) {
  const n = die.n || 1, k = smooth(f / .09) * (1 - smooth((f - .86) / .08)), rest = small() ? { c: [0, .17], zoom: n > 4 ? .8 : .62 } : { c: [Math.min(.22, vw / vh * .10), .03], zoom: 1 };
  const c = lerp2([0, 0], rest.c, k), zoom = mix(1, rest.zoom, k), st = fate.state(n, f, clock);
  if (n < 7) { L.push({ i: 5 + n, p: f, a, c, zoom, ...st }); S.cast = { n, p: f, c, zoom, ...st }; }
  else {
    // the long one: outward through five scenes, and then in, through the middle of the last of them
    const p = Math.min(.92, f / IN * .92), u = clamp((f - IN) / (1 - IN)), open = clamp(u / .07), later = span(p, .395, .435);
    if (open < 1) { if (later < 1) L.push({ i: 15, p, a, c, zoom, ...st }); if (later > 0) L.push({ i: 12, p, a: a * later, c, zoom, ...st }); }
    if (u > 0) L.push({ i: 16, p: u, a, c, zoom: mix(zoom, 1, .5), iris: open < 1 ? [...c, .01 + 2.6 * open ** 2.2] : [0, 0, 9], ...st });
    S.cast = u > .04 ? { n: 8, p: u, c, zoom: mix(zoom, 1, .5), ...st } : { n, p, c, zoom, ...st }; S.pov = u;
  }
  S.focus = c; S.fate = { n, f, c, zoom };
}
let peek = 0;
const span = (v, a, b) => smooth((v - a) / (b - a));
function diceC(d) { const dive = clamp((d - .9) / .1), rest = small() ? { c: [0, .2], zoom: .62 } : { c: [Math.min(.46, vw / vh * .22), 0], zoom: 1 }; return { c: lerp2(rest.c, [0, 0], smooth(dive * 1.4)), zoom: mix(rest.zoom, 1, smooth(dive * 1.4)), dive }; }
function dieShot(d, a, L, S) {
  const { c, zoom, dive } = diceC(d), table = span(d, .755, .79), back = span(d, .69, .77);
  const cube = 1 - span(d, .235, .33) * (1 - back), orbital = clamp((d - .31) / .16) * 2, slits = span(d, .475, .53) * (1 - span(d, .685, .74)), n = clamp((d - .515) / .14) ** 2.4;
  const v = { ...die.view(dive, table), act: [span(d, 0, .05) * (1 - span(d, .235, .285)) + span(d, .745, .785), span(d, .02, .08) * (1 - span(d, .22, .28)) + (die.thrown() ? 0 : span(d, .73, .765) * .7), table, slits], hit: [die.hitAge, die.hitPow, dive], peek, crack: d > .74 ? die.crack() : [0, -1] };
  const cr = v.crack;
  L.push({ i: cr[1] >= 0 && (!space || space.has(14)) ? 14 : cr[0] > 0 && space?.has(13) ? 13 : 5, p: d, a: a * (1 - span(d, .985, 1)), c, zoom, die: v });
  S.quanta = { c, zoom, die: v, q: [cube, orbital, slits, n], show: a * span(d, .225, .275) * (1 - span(d, .755, .80)) };
  S.focus = c; S.dice = { c, zoom };
}
const inkAt = [-.05, .95, .315];
let inkFor = '', holds = { l: [-.5, -.1], r: [.5, -.1], s: .42, a: .3 }, metAt = -99, met = false;
// both hands: brought in from the sides, held out, then put together
function handsAt(w, g) {
  const { l, r, s, a } = holds, rise = 1 - span(w, .07, .27), k = span(w, .62, .79) ** 1.7, blast = w <= .8 ? 0 : clamp((w - .8) / .2) * .6 + .4 * span(g, .87, .985), h = gifts.level(), sway = still() ? 0 : Math.sin(clock * .5) * .012;
  const go = (p, d) => lerp2([p[0] + d * rise * 1.9 * Math.cos(a), p[1] - rise * 1.9 * Math.sin(a) + sway * d], [d * s * .125, small() ? -.26 : -.37], k);
  if (blast > 0 !== met) { met = blast > 0; metAt = met && w < .97 ? clock : -99; }
  return { at: [...go(l, -1), ...go(r, 1)], hov: [h[0] * (1 - k), h[1] * (1 - k), still() ? 99 : clock - metAt, s], pose: [mix(a, 1.5708, k), mix(-.16, 1.5708, k), k, blast] };
}
const e0 = eraP;
function shot(y) {
  const L = [], w0 = at.work - vh, s0 = at.stack - vh * .95, b0 = at.dice - vh * .6, b1 = at.bang - vh * .22;
  const kW = clamp((y - w0 + vh * .25) / (vh * .95)), kS = clamp((y - s0) / vh), kC = clamp((y - b0) / (vh * .5)), aD = smooth((y - b0 - vh * .38) / (vh * .14)), aF = smooth((y - at.fate + vh * .22) / (vh * .14)), aB = smooth((y - b1) / (vh * .14));
  const S = { L, focus: [0, 0], warp: 0, tint: 1, b: bangP(y), star: null, bang: null, in: [0, 0, 0, 0] };
  if (kW < 1) { const h = holeAt(holeP()); if (holeP() < 1) L.push({ i: 0, p: holeP(), a: 1, ...h }); S.focus = lerp2(h.c, [0, 0], kW); S.tint = kW; }
  const wp = clamp((y - w0) / (s0 - w0)), z = small() ? .8 : 1;
  if (kW > 0 && kS < 1) {
    const mouth = mix(.035, .085, wp ** 3) * 22 ** kS, c = throat(wp);
    L.push({ i: 1, p: wp, a: 1, c: [0, 0], zoom: z, mouth, iris: kW < 1 ? [...lerp2(holeAt(holeP()).c, [0, 0], smooth(kW * 1.6)), .01 + 2 * kW ** 2.1] : [0, 0, 9] });
    if (kW >= 1) S.focus = c;
    if (kS > 0) S.gate = { c, r: mouth * z };
  }
  if (kS > 0 && aD < 1) {
    const f = starC(), k = kS ** 1.6, from = S.gate ? S.gate.c : f.c, c = lerp2(lerp2(from, f.c, smooth(kS)), [0, 0], smooth(kC));
    const pr = S.pair = pairAt(y);
    if (pr.on > 0) { const q = lerp2(c, [0, small() ? .12 : .06], smooth(pr.come) * (1 - smooth(kC))); c[0] = q[0]; c[1] = q[1]; }
    S.star = { c, zoom: f.zoom * mix(.07, 1, k) * Math.max(.012, (1 - kC) ** 2.2) };
    L.push({ i: 2, p: clamp((y - s0) / (b0 - s0)), a: 1, ...S.star, pair: [pr.on, pr.sep, orbit, pr.after], iris: S.gate ? [...S.gate.c, S.gate.r] : [0, 0, 9] });
    S.focus = c;
  }
  S.d = diceP(y);
  if (aD > 0 && aF < 1) dieShot(S.d, aD, L, S);
  if (aF > 0 && aB < 1) fateShot(fateP(y), aF, L, S);
  if (aB > 0) {
    const b = S.b, word = smooth((b - .5) / .1) * (1 - smooth((b - .74) / .1));
    S.bang = bangC(b);
    const u = godP(y), meet = u >= 1 ? 1 - smooth(e0(y) / .1) : smooth(u / .055), e = S.e = eraP(y), first = smooth(e / .1) * (1 - smooth((e - .5) / .2)), under = e < .1 ? (meet >= 1 ? 0 : u >= 1 ? 1 - smooth(e / .1) : 1) : e < 1 ? 0 : smooth((b - HOLD) / .2);
    if (under > 0) L.push({ i: 3, p: b < .3 ? b / .3 * .5 : .5 + clamp((b - .3) / .25) * .5, a: aB * under * (1 - word * .62), ...S.bang });
    if (meet > 0 && u > 0 && e < .1) {
      const g = S.god = { u, a: meet, c: [0, small() ? .10 : .05], zoom: small() ? .62 : 1 };
      const w = tellP(y), hands = handsAt(w, u), both = { c: g.c, zoom: g.zoom, fx: [w, ...inkAt], hands };
      if (hands.pose[3] < .8) L.push({ i: 17, p: u, a: aB * meet, ...both });
      if (w > .06) L.push({ i: 18, p: u, a: aB * meet, ...both });
      if (u < 1) S.cast = { n: 9, p: u, ...both };
      S.tell = w;
    }
    if (first > 0) L.push({ i: 4, p: e, a: first, ...S.bang });
    S.focus = S.bang.c; S.tint = 0;
    if (S.god && S.god.a >= 1) { S.focus = S.god.c; } else S.sparks = { b, e: Math.max(e, S.god && u < 1 ? .1 * S.god.a : 0), ...S.bang };
  }
  const bell = (c, w) => Math.exp(-(((y - c) / w) ** 2));
  S.warp = bell(w0 + vh * .28, vh * .3) * .9 + bell(s0 + vh * .55, vh * .27) * .7 + bell(b0 + vh * .36, vh * .16) * .6 + (S.pov ? .55 * smooth(S.pov / .03) * (1 - smooth((S.pov - .05) / .08)) + .22 * smooth((S.pov - .3) / .3) : 0);
  S.in = [1 - kW, clamp(kW * 1.5 - .5) * (1 - kS), clamp(kS * 2 - 1) * (1 - kC), aB];
  return S;
}

/* ---------- the page's own response to where you are ---------- */
const spans = $$('h1>span'), astro = $('#astro'), drift = createDrift($('#drift'), { t: (k, v) => t(k, v), num: (v, d) => num(v, d) });
const floats = $$('[data-depth]');
const mine = $('#mine'), yours = $('#yours'), dil = $('#dil'), rs = $('#rs');
let dilText = '', hand = 0, pose = { x: 0, y: 0, size: 1, turn: 0 };

function dilate(p) {
  const r = 1 + 16 * Math.pow(1 - clamp(p), 3.2) + .00018;
  return { r, k: 1 / Math.sqrt(1 - 1 / r) };                    // a clock held still at r, seen from far away
}
function showClock(y, dt) {
  const p = clamp((y - at.fall) / Math.max(1, at.work - vh - at.fall) / .7), { r, k } = dilate(p);
  const mins = Math.round(k * 60), h = Math.floor(mins / 60);
  const text = h >= 24 ? t('time.dh', { d: Math.floor(h / 24), h: h % 24 }) : mins % 60 ? t('time.hm', { h, m: String(mins % 60).padStart(2, '0') }) : t('time.h', { h });
  if (text !== dilText) { dilText = text; dil.textContent = text; rs.textContent = num(r, r < 1.1 ? 4 : 1); }
  if (!still()) {
    hand += dt * 22;
    mine.setAttribute('transform', `rotate(${(hand % 360).toFixed(1)} 50 50)`);
    // past a few turns a second a hand is only a blur, so stop where the eye does
    yoursAt += dt * 22 * Math.min(k, 26);
    yours.setAttribute('transform', `rotate(${(yoursAt % 360).toFixed(1)} 50 50)`);
  }
}
let yoursAt = 0;

function placeAstro(y) {
  const box = astroW, k = clamp((y - vh * .1) / (vh * 1.3)), go = k * k, h = holePx();
  const m = Math.min(vw, vh), bob = still() ? 0 : Math.sin(clock * .8) * 14 + Math.sin(clock * 1.9) * 4, sway = still() ? 0 : Math.sin(clock * .53) * .13 + Math.sin(clock * 1.27) * .04;
  // now and then the tide gives him a tug
  const beat = still() ? 0 : Math.pow(Math.max(0, Math.sin(clock * .72)), 24);
  const sx = small() ? vw * .74 : h.x - m * .36, sy = small() ? vh * .40 : vh * .69;
  const swirl = go * 2.4, dx = sx - h.x, dy = sy - h.y;
  const x = h.x + (dx * Math.cos(swirl) - dy * Math.sin(swirl)) * (1 - go) + (ptr.x * 14 + beat * 26) * (1 - go);
  const yy = h.y + (dx * Math.sin(swirl) + dy * Math.cos(swirl)) * (1 - go) + (bob - beat * 14) * (1 - go) - ptr.y * 10 * (1 - go);
  const s = Math.max(0, 1 - go * 1.02), turn = swirl * 1.5 + sway;
  const lie = Math.atan2(h.y - yy, h.x - x), long = 1 + beat * .12 + Math.sin(Math.min(1, k * 1.05) * Math.PI) ** 2 * 1.1;
  pose = { x, y: yy, size: box * s, turn };
  astro.style.transform = `translate3d(${(x - box / 2).toFixed(1)}px,${(yy - box / 2).toFixed(1)}px,0) rotate(${lie.toFixed(3)}rad) scale(${(s * long).toFixed(3)},${(s / Math.sqrt(long)).toFixed(3)}) rotate(${(turn - lie).toFixed(3)}rad)`;
  if (s > .03) dolls.fall?.draw(clock, { col: [1, .5, .2], side: [.25, .4, .75], dir: [h.x - x, h.y - yy], pow: .8 + .25 * Math.sin(clock * 2.3) * Math.sin(clock * 1.1) + flare() * 2.2 }, 1 + beat * .8 + go * 1.6);
  mutterAt(x, yy, box, s);
  astro.style.visibility = s < .03 ? 'hidden' : '';
}

// he keeps trying the radio
const mutter = $('#mutter');
let line = -1, nextLine = 4;
function mutterAt(x, y, box, s) {
  if (still() || s < .8 || astro.style.opacity === '0' || root.classList.contains('loading') || $('#radio').classList.contains('on')) { mutter.classList.remove('on'); return; }
  if (clock - 8 > nextLine) {
    if (mutter.classList.toggle('on')) { line = (line + 1) % 6; mutter.textContent = t(`hey.${line}`); nextLine = clock - 8 + 4.2; } else nextLine = clock - 8 + 3.4;
  }
  mutter.style.transform = `translate3d(${(x + box * (small() ? -.55 : .1)).toFixed(0)}px,${(y - box * .62).toFixed(0)}px,0)`;
}

let widths = '';
function stretchName(y) {
  if (y > vh * .5) return;
  // the letters feel the tide too: wider as the fall begins, and toward the pointer
  const pull = clamp(y / vh);
  const w = spans.map((_, i) => Math.round(clamp(96 + pull * 54 + (still() ? 0 : Math.sin(clock * .9 - i * 1.1) * 9) + (still() ? 0 : Math.max(0, ptr.x) * 16 * (1 - Math.abs(ptr.y * 1.4 + (i - 1) * .7))), 60, 150)));
  if (String(w) === widths) return;
  widths = String(w);
  spans.forEach((s, i) => s.style.setProperty('--w', `${w[i]}%`));
}

// touch the page only when something is different
const shade = $('.shade'), seenStyle = new Map();
function put(style, key, v) {
  let m = seenStyle.get(style);
  if (!m) seenStyle.set(style, m = {});
  if (m[key] === v) return;
  m[key] = v;
  if (key[0] === '-') style.setProperty(key, v); else style[key] = v;
}
// the light you search with; it wanders by itself until you take it
const torchAt = (m) => lerp2([Math.sin(clock * .37) * vw / m * .34, Math.sin(clock * .53) * vh / m * .26], [ptr.x * vw / 2 / m, ptr.y * vh / 2 / m], ptr.mass);
function page(y, dt) {
  placeAstro(y);
  stretchName(y);
  if (y > at.fall - vh && y < at.work) showClock(y, dt);
  gather(y);
  // a veil while there is a lot to read, lifted where there is a lot to see
  const reading = smooth((y - at.work + vh * .1) / (vh * .7)) * (1 - smooth((y - at.stack + vh * 1.1) / (vh * .5)));
  put(shade.style, 'opacity', (reading * .34).toFixed(3));
  if (y > at.fate - vh && y < at.bang + vh) {
    const f = fateP(y); tell();
    TALES.forEach(([el], i) => { const [a, z] = (die.n === 7 ? LONG_TALE : TALE)[i] || [2, 3], k = span(f, a, a + .03) * (1 - span(f, z - .03, z)); put(el.style, 'opacity', k.toFixed(3)); put(el.style, 'visibility', k > .02 ? 'visible' : 'hidden'); });
  }
  if (y > at.dice - vh && y < at.fate + vh) {
    const d = diceP(y);
    ACTS.forEach(([el, a, z]) => { const k = span(d, a, a + .025) * (1 - span(d, z - .025, z)); put(el.style, 'opacity', k.toFixed(3)); put(el.style, 'visibility', k > .02 ? 'visible' : 'hidden'); });
    rolling(d > .035 && d < .24);
  }
  if (y > at.merge - vh && y < at.dice) {
    const q = pairAt(y), h = still() ? 0 : q.h * Math.cos(2 * orbit);
    put(mergePin.style, 'transform', h ? `scale(${(1 + h * 1.5).toFixed(4)},${(1 - h * 1.5).toFixed(4)})` : '');
    put(chirp.style, 'clipPath', `inset(-20% ${(100 - (q.tau * .9 + q.after * .1) * 100).toFixed(1)}% -20% 0)`);
  }
  if (y > at.bang - vh) {
    const e = eraP(y), show = (el, a, z) => { const k = smooth((e - a) / .06) * (1 - smooth((e - z) / .05)); put(el.style, 'opacity', k.toFixed(3)); put(el.style, 'visibility', k > .02 ? 'visible' : 'hidden'); };
    show(era1, .14, .42); const g = godP(y), w = tellP(y), open = w > .06; write(g); palms.style.setProperty('--said', (span(w, .24, .33) * (1 - span(w, .62, .66))).toFixed(3)); gifts.step(dt); { const c = span(w, .655, .70) * (1 - span(w, .79, .81)); put(clap.style, 'opacity', c.toFixed(3)); put(clap.style, 'visibility', c > .02 ? 'visible' : 'hidden'); } { const k = span(w, .04, .12) * (1 - span(w, .63, .715)); put(reveal.style, 'opacity', k.toFixed(3)); put(reveal.style, 'visibility', k > .02 ? 'visible' : 'hidden'); }
    const nd = open ? 4 : mix(3 + 9 * clamp((g - .03) / .57), 3, smooth((g - .68) / .11)), nt = `N = ${Math.round(nd)}`; if (dimsAt.textContent !== nt) dimsAt.textContent = nt; put(dimsAt.style, 'opacity', (span(g, .05, .08) * (1 - span(w, .78, .80))).toFixed(3)); GOD.forEach((el, i) => { const [a, z] = [[.07, .30], [.38, .62], [.745, .83]][i], k = span(g, a, a + .035) * (1 - span(g, z, z + .035)); put(el.style, 'opacity', k.toFixed(3)); put(el.style, 'visibility', k > .02 ? 'visible' : 'hidden'); }); show(era2, .62, .95);
    const b = bangP(y), d = smooth((b - .85) / .06);
    bang.style.setProperty('--hush', (smooth((b - .008) / .02) * (1 - smooth((b - .088) / .01))).toFixed(3));
    bang.style.setProperty('--dawn', d.toFixed(3));
    bang.style.setProperty('--dawnv', d > .02 ? 'visible' : 'hidden');
    if (!still()) { bang.style.setProperty('--wy', `${(Math.sin(clock * .7) * 16).toFixed(1)}px`); bang.style.setProperty('--wr', `${(Math.sin(clock * .41) * 5).toFixed(2)}deg`); }
    bang.style.setProperty('--ws', (2.1 - 1.1 * smooth((b - .84) / .13)).toFixed(3));
  }
  for (const f of floats) {
    if (!f.near) continue;
    if (f.doll === undefined) f.doll = puppet(f.el, POSES[f.brace ? 'brace' : 'dive']);
    const mid = f.home - y - vh / 2;
    let sway = still() ? 0 : Math.sin(clock * .6 + f.seed) * 20, side = still() ? 0 : Math.cos(clock * .43 + f.seed) * 16, roll = still() ? 0 : f.junk ? clock * (f.seed % 2 > 1 ? 9 : -7) : Math.sin(clock * .5 + f.seed) * 6;
    if (f.brace && !still()) {
      // the beam goes by, and he feels it
      const a = axis(clock), hit = Math.pow(Math.abs(a.x) / Math.hypot(a.x, a.y), 5);
      side -= hit * 34 + Math.sin(clock * 47) * hit * 4; roll -= hit * 9;
    }
    let size = 1, fx = 0, fy = 0;
    if (!still() && f.doll) {
      // he comes past your shoulder and goes on ahead, into the light
      const top = f.home - y, inn = 1 - clamp((vh * 1.25 - top) / (vh * .7)), away = f.brace ? 0 : clamp((vh * .30 - top) / (vh * .5)), e = inn * inn, o = away * away;
      if (f.brace) { size = 1 - e * .9; fx = (vw / 2 - f.homeX) * e; fy = (vh / 2 - top) * e; roll += e * 160; }
      else { size = (1 + e * 1.8) * (1 - o * .93); fx = (vw / 2 - f.homeX) * o + e * vw * .2; fy = (vh / 2 - top) * o; roll += o * 90; }
      const a = axis(clock), hit = Math.pow(Math.abs(a.x) / Math.hypot(a.x, a.y), 5);
      if (f.brace) f.doll.draw(clock, { col: [.55, .8, 1], side: [.12, .12, .3], dir: [1, -.15], pow: .65 + hit * 2.4 }, .7 + hit * 1.5);
      else f.doll.draw(clock, { col: [.4, .85, 1], side: [.6, .35, 1], dir: [Math.cos(clock * 1.3), Math.sin(clock * 1.3)], pow: 1.1 + .4 * Math.sin(clock * 3.1) }, 1);
    } else if (f.doll) f.doll.draw(clock, { col: [.5, .8, 1], side: [.3, .2, .5], dir: [1, -.2], pow: .8 }, .5);
    f.el.style.transform = `translate3d(${(side + fx).toFixed(1)}px,${((still() ? 0 : mid * f.depth + sway) + fy).toFixed(1)}px,0) scale(${size.toFixed(3)}) rotate(${(still() ? f.lean : f.lean + mid * f.spin + roll).toFixed(2)}deg)`;
  }
  // which leg of the journey
  const legs = [0, at.work - vh * .5, at.stack - vh * .5, at.dice - vh * .3, at.bang, at.end];
  let leg = 0;
  while (leg < 4 && y >= legs[leg + 1]) leg++;
  const name = ['hole', 'worm', 'star', 'dice', 'bang'][leg]; if (document.body.dataset.c !== name) document.body.dataset.c = name;
}
floats.forEach((el, i) => { floats[i] = { el, depth: +el.dataset.depth, spin: +(el.dataset.spin || .012), lean: +(el.dataset.lean || 0), seed: i * 1.9, junk: el.classList.contains('junk'), brace: el.classList.contains('brace'), home: 0, homeX: 0, near: false, doll: null }; });
const nearby = new IntersectionObserver((es) => es.forEach((e) => { const f = floats.find((v) => v.el === e.target); f.near = e.isIntersecting; dirty = true; }), { rootMargin: '60% 0px' });
floats.forEach((f) => nearby.observe(f.el));
const ACTS = [[$('#act1'), .03, .245], [$('#act2'), .29, .475], [$('#act3'), .515, .70], [$('#act4'), .75, .925]], got = $('#got'), again = $('#again');
// the letters of the question are thrown too
let rolled = false;
function rolling(v) {
  if (v === rolled) return;
  rolled = v;
  $$('#h-dice .l').forEach((l, i) => { l.style.setProperty('--d', `${(i * 28 + Math.random() * 160).toFixed(0)}ms`); l.style.setProperty('--r', `${(Math.random() < .5 ? -1 : 1) * (2 + Math.floor(Math.random() * 3)) * 360}deg`); });
  $('#act1').classList.toggle('rolling', v);
}
// where the words are, nobody should be standing
const taleAt = (x, y) => { const [el] = TALES[1], b = el.getBoundingClientRect(); return el.style.visibility !== 'hidden' && x > b.left - 20 && x < b.right + 20 && y > b.top - 10; };
const TALES = $$('.tale').map((el) => [el]), TALE = [[.05, .335], [.38, .645], [.69, .93]], LONG_TALE = [[.032, .130], [.149, .251], [.286, .385], [.423, .499], [.521, .582], [.612, .680], [.697, .758], [.780, .838], [.862, .910]];
let told = '';
function tell() {
  const n = die.n || 1, key = n + root.lang; if (key === told) return; told = key;
  TALES.slice(0, n === 7 ? 9 : 3).forEach(([el], i) => { el.children[0].textContent = t(`f${n}.${'abcdefghi'[i]}.h`); el.children[1].textContent = t(`f${n}.${'abcdefghi'[i]}.p`); });
}
const faces = $('#faces'), PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
FACES.forEach((n) => {
  const b = Object.assign(document.createElement('button'), { type: 'button', innerHTML: `<svg viewBox="0 0 30 30" aria-hidden="true">${PIPS[n].map((i) => `<circle cx="${7 + i % 3 * 8}" cy="${7 + Math.floor(i / 3) * 8}" r="2.6"/>`).join('')}</svg>` });
  b.onclick = () => toss(n);
  faces.append(b);
});
function nameFaces() { [...faces.children].forEach((b, i) => { b.setAttribute('aria-label', t('dice.force', { n: i + 1, name: t(`f${i + 1}.n`) })); b.title = t(`f${i + 1}.n`); }); }
let tossed = 0, sworn = false;
// it can be thrown again before it has landed. It does not like that.
function toss(face) {
  if (performance.now() - tossed < 140) return;
  tossed = performance.now(); dirty = true;
  if (die.broken) { if (face) return; die.mend(); die.throw(still()); } else die.toss(still(), face);
  fate.ready(die.n);
  if (die.toll > 0 && !sworn && space) {               // only those who go looking for it pay for it
    sworn = true;
    const img = new Image(); img.src = 'img/astro-wonder.webp';
    img.decode().then(() => space.sit(img), () => { sworn = false; });
    // what is needed first goes first; the rest can be got ready while it is falling apart
    let todo = [14, 15], more = [13, 12, 16];
    const look = () => { todo = todo.filter((i) => !space.warm(i)); if (!todo.length) { todo = more; more = []; } if (todo.length) setTimeout(look, 60); };
    look();
  }
}
let gotWas = '', whole = true;
function say() {
  if (whole === die.broken) { whole = !die.broken; fateAt.classList.toggle('grand', die.broken); measure(); gotWas = ''; }
  const s = die.broken ? t('dice.broken') : die.toll > 2 ? t(`dice.t${die.toll}`) : die.done ? t('dice.got', { n: die.n, name: t(`f${die.n}.n`) }) : t('dice.wait'), key = s + die.done + die.n;
  if (key === gotWas) return;
  gotWas = key; if (got.textContent !== s) got.textContent = s;
  again.textContent = t(die.broken ? 'dice.mend' : 'dice.again');
  [...faces.children].forEach((b, i) => { b.disabled = die.broken; b.setAttribute('aria-pressed', String(die.done && die.n === i + 1)); });
  tell();
}
again.onclick = () => toss();
const reveal = $('#reveal'), said = $$('#reveal .gift'), copy = $('#copy'), palms = $('#palms'), clap = $('#clap');
const gifts = charm(said, { still, wake: () => { dirty = true; } });
// the letters are cut once, shortly before they are needed, and again if the page changes shape
function write(g) {
  const key = `${vw}x${vh}${root.lang}`;
  if (g < .5 || g >= 1 || key === inkFor || !space || document.fonts?.status === 'loading') return;
  inkFor = key;
  // the palms are placed first, then the words are laid in them, then the links are laid over the words
  const m = Math.min(vw, vh), half = vw / 2 / m, few = small(), s = few ? .56 : Math.min(.62, half / 1.90), a = few ? .10 : .26, x = few ? half - .42 * s : 1.34 * s * Math.cos(a) + .03;
  holds = { s, a, l: [-x, few ? (.5 - .465) * vh / m : -.10], r: [x, few ? (.5 - .775) * vh / m : -.10] };
  said.forEach((e, i) => {
    const [px_, py] = i ? holds.r : holds.l, b = e.parentNode.style, sg = i ? -1 : 1, off = OVAL.x * s;
    b.left = `${(vw / 2 + (px_ + sg * off * Math.cos(a)) * m).toFixed(1)}px`; b.top = `${(vh / 2 - (py + off * Math.sin(a)) * m).toFixed(1)}px`; b.width = `${(OVAL.a * 2 * s * m).toFixed(1)}px`; b.height = `${(OVAL.b * 2 * s * m).toFixed(1)}px`; b.setProperty('--a', `${(-sg * a).toFixed(3)}rad`);
  });
  const r = inscribe(said.map(cut), getComputedStyle(said[0]).fontFamily); if (r) { r.hold = holds; space.ink(r); }
}
copy.onclick = () => navigator.clipboard?.writeText(said[0].textContent.trim()).then(() => { copy.textContent = t('reveal.done'); setTimeout(() => { copy.textContent = t('reveal.copy'); }, 1800); }, () => {});
const GOD = $$('.god'), dimsAt = $('#dims'), mergePin = $('.merge .pin'), chirp = $('#chirp'), era1 = $('#era1'), era2 = $('#era2'), grow = $('#grow');
{ // what a detector on the ground would draw
  let d = '';
  for (let i = 0; i <= 1400; i++) { const x = i / 1400, u = x / .9, left = Math.max(1 - u, .0012), a = u < 1 ? 9 * Math.pow(left, -.25) : 50 * Math.exp(-(u - 1) * 62), ph = u < 1 ? -150 * Math.pow(left, .625) : (u - 1) * 900; d += `${i ? 'L' : 'M'}${(x * 600).toFixed(1)} ${(60 - Math.min(a, 52) * Math.cos(ph)).toFixed(1)}`; }
  chirp.setAttribute('d', d);
}
let astroW = 1;
function homes() {
  astroW = astro.offsetWidth;
  floats.forEach((f) => { f.el.style.transform = 'none'; const b = f.el.getBoundingClientRect(); f.home = b.top + scrollY + b.height / 2; f.homeX = b.left + b.width / 2; });
  Object.values(flocks).forEach((g) => g.measure());
  [hWork, hMid, hStack].forEach((e) => tops.set(e, topOf(e)));
  cards.forEach((c) => { c.top = topOf(c.el); c.h = c.el.offsetHeight; });
  dirty = true;
}

/* ---------- he moves ---------- */
// each one is set up only as you get near it
const dolls = { fall: puppet(astro, POSES.fall) };
floats.forEach((f) => { if (!f.junk) f.doll = undefined; });
const flare = () => { const a = clock - gulpAt; return a < 3 ? gulpSize * Math.min(1, a * 8) * Math.exp(-a * 2.2) : 0; };

/* ---------- words fall, and arrive ---------- */
const letters = (sel) => $$('.l', $(sel)), wordsIn = (sel) => $$(sel).flatMap((e) => $$('.w', e));
const inHero = $('.hero .wrap'), inFall = $('.fall .pin'), inBang = $('.bang .pin');
const flocks = {
  hero: flock(() => [...spans.flatMap((s) => $$('.l', s)), ...wordsIn('.lede'), ...$$('.hero .btn')], { root: () => inHero, idle: 13 }),
  fall: flock(() => [...letters('#h-fall'), ...wordsIn('.fall-copy>p'), ...$$('.clocks>*')], { root: () => inFall, idle: 2.5 }),
  work: flock(() => letters('#h-work'), { root: () => null, red: false, swirl: 2.2 }),
  mid: flock(() => letters('.mid'), { root: () => null, red: false, swirl: 2.2 }),
  stack: flock(() => letters('#h-stack'), { root: () => null, red: false, swirl: 1.2 }),
  hush: flock(() => letters('.hush'), { root: () => inBang, swirl: 3 }),
  dawn: flock(() => [...letters('#h-bang'), ...wordsIn('.dawn>div>p[data-t]'), ...$$('.dawn .btn')], { root: () => inBang, swirl: .9, spread: .7 }),
};
const SPLIT = [['#h-fall', 1], ['.fall-copy>p', 0], ['.lede', 0], ['#h-work', 1], ['.mid', 1], ['#h-dice', 1], ['#h-stack', 1], ['.hush', 1], ['#h-bang', 1], ['.dawn>div>p[data-t]', 0]];
const cards = [...$$('.feat,.gates>article'), $('.trio')].map((el) => ({ el, late: el.matches('.gates>article') ? ([...el.parentNode.children].indexOf(el) - 1) % 3 : 0, top: 0, h: 0, was: '' }));
function gather(y) {
  const calm = still(), h = holePx(), mid = [vw / 2, vh / 2];
  if (y < at.fall) flocks.hero.set(calm ? 0 : clamp((y - vh * .05) / (vh * 1.15)), h.x, h.y, 0, 0, clock, calm);
  if (y > at.fall - vh && y < at.work) {
    const fp = clamp((y - at.fall) / (at.work - vh - at.fall)), k = calm ? 0 : Math.max(1 - clamp((y - at.fall + vh * .75) / (vh * .7)), clamp((fp - .70) / .24));
    flocks.fall.set(k, h.x, h.y, 0, Math.max(0, at.fall - y) - Math.max(0, y - at.work + vh), clock, calm);
    put(fall.style, '--veil', (1 - clamp(k * 1.4)).toFixed(3));
  }
  const S = now3;
  // arriving out of the tunnel, letter by letter, as their line comes up the screen
  const come = (g, e, p) => { const top = tops.get(e) - y; if (top > -vh * .6 && top < vh * 1.3) g.set(calm ? 0 : Math.max(1 - clamp((vh * 1.02 - top) / (vh * .5)), clamp((-top + vh * .10) / (vh * .3)) * .9), p[0], p[1], 0, -y, clock, calm); };
  come(flocks.work, hWork, mid); come(flocks.mid, hMid, mid);
  const sc = S?.star ? px(S.star) : { x: mid[0], y: mid[1] };
  come(flocks.stack, hStack, [sc.x, sc.y]);
  if (y > at.bang - vh) {
    if (dolls.wonder === undefined) dolls.wonder = puppet($('.wonder'), POSES.wonder);
    const b = bangP(y), c = px(bangC(b));
    flocks.hush.set(calm ? 0 : clamp((b - .045) / .05), c.x, c.y, 0, 0, clock, calm);
    flocks.dawn.set(calm ? 0 : 1 - clamp((b - .855) / .115), c.x, c.y, 0, 0, clock, calm);
    if (b > .8) dolls.wonder?.draw(clock, { col: [1, .62, .34], side: [.35, .25, .7], dir: [-.4 + Math.sin(clock * .5) * .5, -.7], pow: 1 + .35 * Math.sin(clock * 1.4) }, calm ? .5 : 1);
  }
  for (const c of cards) {
    const top = c.top - y, bottom = top + c.h;
    if (top > vh * 1.6 || bottom < -vh * .8) continue;
    // up out of the throat, flat while you read, then past you
    const e = calm ? 0 : 1 - smooth((vh * (1.05 - (small() ? 0 : c.late * .07)) - top) / (vh * .55)), x = calm ? 0 : clamp((vh * .34 - bottom) / (vh * .40));
    const css = e < .002 && x < .002 ? '' : `perspective(1300px) translate3d(0,${(e * (vh * .5 - top) * .5).toFixed(1)}px,0) rotateX(${(e * 46 - x * 34).toFixed(2)}deg) rotateZ(${(e * -5).toFixed(2)}deg) scale(${(1 - e * .72 + x * .3).toFixed(3)})`;
    if (css !== c.was) { c.was = css; c.el.style.transform = css; c.el.style.opacity = css ? clamp((1 - e * 1.05) * (1 - x * 1.1)).toFixed(3) : ''; }
  }
}
let now3 = null;
const hWork = $('#h-work'), hMid = $('.mid'), hStack = $('#h-stack'), tops = new Map();
const topOf = (e) => { let y = 0; while (e) { y += e.offsetTop; e = e.offsetParent; } return y; };

/* ---------- one clock for everything ---------- */
const last_ = createLast({ box: $('#last'), still, allowed: () => !root.classList.contains('loading') });
let since = 0, nextCount = 0, easy = 0, falls = 0, rush = 0, last = 0, lastY = -1, slow = 0, frames = 0, asleep = false;
function tick(now) {
  if (document.hidden) { asleep = true; return; }
  requestAnimationFrame(tick);
  const gap = now - last, dt = clamp(gap / 1000, 0, .05), y = clamp(glideStep(now), 0, at.end + 200);
  last = now;
  const quiet = still() && !dirty && y === lastY;
  if (quiet) return;
  if (!still()) clock += dt;
  const k = 1 - Math.exp(-dt * 5);
  ptr.x += (ptr.tx - ptr.x) * k; ptr.y += (ptr.ty - ptr.y) * k; ptr.mass += (ptr.want - ptr.mass) * k;
  // everything can end, if it is left alone for long enough
  const gone = last_.tick(dt);
  music.hold(gone >= 1);
  if (gone >= 1) { lastY = y; return; }
  { // the die keeps its own time, and falls when you get there
    const d = diceP(y);
    if (d > 0 && d < 1) {
      if (d > .785 && !die.thrown()) { die.throw(still()); fate.ready(die.n); } else if (d < .74 && die.thrown()) die.reset();
      if (die.step(still() ? 0 : dt * (1 + 9 * diceC(d).dive), clock)) { const s = px(diceC(d)); if (die.hitPow > .3) ripple(s.x, s.y); }
      const m = Math.min(vw, vh), q = diceC(d), sx = (ptr.x * vw / 2 / m - q.c[0]) / q.zoom, sy = (ptr.y * vh / 2 / m - q.c[1]) / q.zoom;
      peek += ((ptr.want && d > .5 && d < .72 && Math.abs(sx) < .24 && Math.abs(sy - SLIT.top) < .12 ? 1 : 0) - peek) * (1 - Math.exp(-dt * 6));
      if (diceC(d).dive > .6) die.peeked();
      say();
    } else if (d >= 1 && !die.thrown()) { die.throw(true); fate.ready(die.n); die.step(0, clock); }
  }
  const since_ = clock - metAt, jolt = since_ < 3 ? Math.exp(-since_ * 2.6) * Math.sin(since_ * 41) : 0;
  const shake = still() ? 0 : jolt || die.hitPow * Math.exp(-die.hitAge * 7) * Math.sin(die.hitAge * 46);
  now3 = shot(y);
  if (now3.pair && !still()) orbit += dt * now3.pair.pace;
  // stand still at the end and space goes on growing without you
  const settled = !still() && now3.b > .96;
  since = settled && Math.abs(y - lastY) < 1 ? since + dt : since * Math.exp(-dt * 4);
  if (!settled && since < .01) since = 0;
  put(grow.style, 'opacity', smooth((since - 2.5) / 1.5).toFixed(2));
  if (since > 2 && clock > nextCount) { nextCount = clock + .1; grow.textContent = t('grow.say', { n: num(Math.round(since * 21.47) * 100) }); }
  page(y, dt);
  const S = now3;
  drift.draw(Math.min(gap, 1000) / 1000, clock, { hole: holeP(), worm: S.in[1], star: S.in[2] * (S.in[3] ? 0 : 1), dice: S.dice && !die.done, inside: S.pov || 0, god: S.in[3], tell: tellP(y), meet: godP(y), era: eraP(y), bang: S.b, strain: S.pair && !still() ? S.pair.h * Math.cos(2 * orbit) : 0, calm: still() });
  if (!still()) {
    // space rings by itself every so often
    if (clock > nextWave) { nextWave = clock + 7 + Math.random() * 5; const c = document.body.dataset.c; const s = c === 'hole' ? holePx() : c === 'star' && S.star ? px(S.star) : c === 'bang' && S.bang ? px(S.bang) : { x: vw * Math.random(), y: vh * Math.random() }; ripple(s.x, s.y); }
    const hp = holeP();
    rush += (Math.min(1.2, Math.abs(y - lastY) / Math.max(dt, .008) / 2600) - rush) * k;
    living.draw(dt, clock, {
      hole: S.in[0] * (1 - smooth((hp - .35) / .3)), worm: S.in[1], star: S.in[2] * (1 - (S.pair?.on || 0)), bang: S.in[3] * smooth((S.b - .84) / .1), rush,
      holeAt: holePx(), reach: 17 / mix(17, 1.7, Math.pow(hp, .88)) * holeAt(hp).zoom, starAt: px(S.star || starC()), bangAt: px(bangC(S.b)),
    });
  } else living.clear();
  if (S.god && S.god.u < .8) { const u = S.god.u, m = Math.min(vw, vh), q = px(S.god), k = smooth((u - .06) / .34); fate.pilgrim(q.x + m * mix(.20, .02, k) * q.zoom, q.y + m * mix(.30, .13, k), m * mix(.13, .022, k), S.god.a * smooth((u - .04) / .05) * (1 - smooth((u - .34) / .08)), clock); }
  if (S.fate) { const q = px(S.fate); fate.draw(S.fate.n, S.fate.f, clock, { x: q.x, y: q.y, m: Math.min(vw, vh) * q.zoom, ptr: ptr.want ? [(ptr.tx + 1) / 2 * vw, (1 - ptr.ty) / 2 * vh] : null, calm: still(), name: (id) => [t(`mv.${id}`), t(`mv.${id}Text`)], shy: taleAt }); }
  if (space) {
    const m = Math.min(vw, vh);
    space.draw(S.L, {
      age: 1 - Math.exp(-since / 18), torch: torchAt(m), seed: die.seed, quanta: S.quanta, cast: S.cast,
      gw: S.dice || jolt ? [shake * .035, Math.abs(shake) * .035] : S.pair && !still() ? [S.pair.h * Math.cos(2 * orbit), S.pair.h] : [0, 0],
      sparks: S.sparks, focus: S.focus, warp: still() ? 0 : S.warp, tint: S.tint, vel: still() ? 0 : rush,
      t: clock, m: [ptr.x * vw / 2 / m, ptr.y * vh / 2 / m], mass: still() ? 0 : ptr.mass,
      wave: [wave.x, wave.y, still() ? 99 : clock - wave.at], gulp: still() ? 0 : flare(),
    });
    // learn whether this machine keeps up; the first second is only loading
    if (++frames > 60 && gap < 200) { const lag = space.lag(); const kq = 1 - Math.exp(-gap / 750); slow += ((gap > 24 || lag > 60 ? 1 : 0) - slow) * kq; if (slow > .5) { slow = 0; frames = 0; easy = 0; if (space.ease()) falls++; }
      // steady for a good while: try the sharper picture again, but do not keep trying in vain
      if (!space.full() && falls < 4) { easy = gap < 18 && lag < 30 ? easy + gap : Math.max(0, easy - 400); if (easy > 8000) { easy = 0; frames = 0; space.sharpen(); } } }
    dirty = !space.ready() && !space.failed();
  } else dirty = false;
  // quieter near the horizon, silent for the moment before everything
  music.level(Math.min(1 - gone, 1 - .55 * (S.in[0] > .5 ? holeP() ** 2 : 0), S.bang && S.b < .1 ? 1 - smooth(S.in[3]) : 1, S.pov ? 1 - smooth((S.pov - .9) / .08) : 1, S.tell ? 1 - .9 * span(S.tell, .66, .79) * (1 - span(S.tell, .80, .83)) : 1));
  lastY = y;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && asleep) { asleep = false; last = performance.now(); requestAnimationFrame(tick); } });

/* ---------- a mouse wheel moves in notches; falling does not ----------
   The page chases where the wheel has asked it to be, closing a fixed share of the gap each moment. */
let goal = null, mineY = 0;
function glideStep(now) {
  if (goal === null) return scrollY;
  if (Math.abs(scrollY - Math.round(mineY)) > 3) { goal = null; return scrollY; }     // a key, a link or the scrollbar took over
  const dt = Math.min(.05, (now - last) / 1000);
  mineY += (goal - mineY) * (1 - Math.exp(-dt * 8.5));
  if (Math.abs(goal - mineY) < .5) { mineY = goal; goal = null; }
  scrollTo({ top: mineY, behavior: 'instant' });
  return mineY;
}
addEventListener('wheel', (e) => {
  const notch = Math.abs(e.wheelDeltaY || 0);
  if (still() || e.ctrlKey || e.shiftKey || e.deltaX || notch < 120 || notch % 120) { goal = null; return; }
  e.preventDefault();
  if (goal === null) { mineY = scrollY; goal = scrollY; }
  goal = clamp(goal + (e.deltaMode === 1 ? e.deltaY * 34 : e.deltaY), 0, root.scrollHeight - innerHeight);
}, { passive: false });
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const to = $(a.getAttribute('href'));
  if (!to) return;
  e.preventDefault();
  goal = null;
  // the big bang is a place in time: land where there is something to read
  const top = to === bang ? root.scrollHeight : to === work ? $('.lead h2').getBoundingClientRect().top + scrollY - vh * .28 : to === stack ? $('.stack-copy').getBoundingClientRect().top + scrollY - vh * .22 : to.id === 'top' ? 0 : to.getBoundingClientRect().top + scrollY;
  const far = Math.abs(top - scrollY) > vh * 5;
  scrollTo({ top, behavior: still() || far ? 'instant' : 'smooth' });
  history.replaceState(null, '', to.id === 'top' ? location.pathname : `#${to.id}`);
  const h = to.id === 'top' ? $('.mark') : $('h2', to) || to;
  if (h !== $('.mark')) h.tabIndex = -1;
  h.focus({ preventScroll: true });
}));

/* ---------- pointer: a small mass of your own ---------- */
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch' && !now3?.e && !now3?.dice && !now3?.fate && !now3?.god) return;
  ptr.tx = e.clientX / vw * 2 - 1; ptr.ty = 1 - e.clientY / vh * 2; ptr.want = 1;
}, { passive: true });
root.addEventListener('pointerleave', () => { ptr.want = 0; });
const letGo = (e) => { if (e.pointerType === 'touch') ptr.want = 0; };
addEventListener('pointerup', letGo, { passive: true }); addEventListener('pointercancel', letGo, { passive: true });
addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && (now3?.e || now3?.dice || now3?.fate || now3?.god)) { ptr.tx = e.clientX / vw * 2 - 1; ptr.ty = 1 - e.clientY / vh * 2; ptr.want = 1; } if (!e.target.closest('a,button,input,.stage')) { ripple(e.clientX, e.clientY); if (now3?.fate?.n === 4) fate.signal(clock); } }, { passive: true });

/* ---------- header ---------- */
const bar = $('.bar');
let mark = 0, moved = 0;
addEventListener('scroll', () => {
  moved = performance.now();
  const y = scrollY;
  bar.style.setProperty('--dark', clamp(y / 200).toFixed(2));
  if (Math.abs(y - mark) > 14) { bar.classList.toggle('away', y > mark && y > vh * .6); mark = y; }
}, { passive: true });

const motion = $('#motion');
function setStill(on, save) {
  root.classList.toggle('still', on);
  motion.setAttribute('aria-pressed', String(on));
  if (save) store.set('still', on ? '1' : '0');
  goal = null; dirty = true;
  measure(); homes();
  Object.values(demos).forEach((d) => d.wake?.());
}
motion.onclick = () => setStill(!still(), true);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => setStill(e.matches));

/* ---------- music ---------- */
const music = createMusic({ button: $('#sound'), store });
document.addEventListener('visibilitychange', () => music.hold(document.hidden));

/* ---------- demos ---------- */
const kit = { t, num, still };
const demos = { esi: esi($('#esi'), kit), web: web($('#web'), kit), atlas: atlas($('#atlas'), kit), techs: techs($('#techs'), $('#used'), kit) };
$$('.gate').forEach((e) => { demos[e.id] = gate(e, kit); });
// they read the same choice of language, so whoever steps through keeps theirs
$$('.gate,.enter').forEach((e) => e.addEventListener('click', () => store.set('lang', root.lang)));
const live = new IntersectionObserver((es) => es.forEach((e) => demos[e.target.id].live(e.isIntersecting)), { threshold: .05 });
$$('.stage').forEach((e) => live.observe(e));

const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
$$('.lead p,.stack-copy>p,#techs').forEach((e) => { e.classList.add('in-wait'); seen.observe(e); });

multiverse({
  button: astro, canvas: $('#tide'), radio: $('#radio'), t, store, still,
  hole: holePx, place: () => pose, wave: ripple, gulp: () => { gulpAt = clock; gulpSize = 1; },
});

/* ---------- language ---------- */
function setLang(lang) {
  words = lang === 'en' ? EN : VI;
  root.lang = lang;
  $$('[data-t]').forEach((e) => { e.textContent = t(e.dataset.t); });
  $$('[data-ta]').forEach((e) => e.setAttribute('aria-label', t(e.dataset.ta)));
  $('#lang').setAttribute('aria-label', lang === 'en' ? 'Chuyển sang tiếng Việt' : 'Switch to English');
  dilText = ''; gotWas = ''; nameFaces(); tell(); say(); rolled = null;
  showClock(scrollY, 0);
  Object.values(demos).forEach((d) => d.words());
  SPLIT.forEach(([sel, l]) => $$(sel).forEach((e) => split(e, l)));
  Object.values(flocks).forEach((g) => g.find());
  measure(); homes();
}
$('#lang').onclick = () => { const l = root.lang === 'en' ? 'vi' : 'en'; store.set('lang', l); setLang(l); };

/* ---------- nothing is shown before it is really here ---------- */
$$('.ph').forEach((box) => {
  const img = $('img', box);
  const show = () => img.decode().catch(() => {}).then(() => { if (img.naturalWidth) box.classList.add('here'); setTimeout(() => { dirty = true; }, 120); });
  if (img.complete && img.naturalWidth) show(); else img.addEventListener('load', show, { once: true });
});
async function arrive() {
  const load = $('.load'), began = performance.now();
  const shaders = new Promise((done) => { const look = () => (!space || space.ready() || space.failed() ? done() : setTimeout(look, 40)); look(); });
  const jobs = [document.fonts?.ready, document.fonts?.load('900 80px Anybody', 'Nguyễn'), $('#astro img').decode().catch(() => {}), shaders];
  let got = 0;
  const step = () => { const n = Math.round(++got / jobs.length * 100); load.style.setProperty('--n', n); load.setAttribute('aria-valuenow', n); };
  // a slow line may keep a picture waiting, but never the reader
  await Promise.race([Promise.all(jobs.map((j) => Promise.resolve(j).then(step, step))), new Promise((r) => setTimeout(r, 7000))]);
  await new Promise((r) => setTimeout(r, Math.max(0, 500 - (performance.now() - began))));
  const h = holePx();
  load.style.setProperty('--hx', `${h.x}px`); load.style.setProperty('--hy', `${h.y}px`);
  root.classList.replace('loading', 'opening');
  setTimeout(() => { root.classList.remove('opening'); prepare(); music.start(); }, 1150);
}
// everything further down is made ready in quiet moments, one thing at a time, never in the middle of a scroll
function prepare() {
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 60));
  const jobs = [1, 2, 3, 4, 5, 19, 20, 21, 6, 7, 8, 9, 10, 11, 17, 18].map((i) => () => !space || space.warm(i));
  jobs.push(() => !space || space.deal());
  $$('.ph img').forEach((i) => jobs.push(() => { i.loading = 'eager'; return true; }));
  floats.forEach((f) => { if (!f.junk) jobs.push(() => { f.doll ??= f.doll === undefined ? puppet(f.el, POSES[f.brace ? 'brace' : 'dive']) : null; return true; }); });
  jobs.push(() => { if (dolls.wonder === undefined) dolls.wonder = puppet($('.wonder'), POSES.wonder); return true; });
  const next = () => {
    if (!jobs.length) return;
    if (performance.now() - moved < 250) { setTimeout(() => idle(next), 200); return; }
    if (jobs[0]()) jobs.shift();
    setTimeout(() => idle(next), 40);
  };
  idle(next);
}

/* ---------- start ---------- */
motion.setAttribute('aria-pressed', String(still()));
spans.forEach((e) => split(e, true));
measure();
setLang(store.get('lang') === 'en' ? 'en' : 'vi');
new ResizeObserver(() => { measure(); }).observe(document.body);
addEventListener('resize', () => { measure(); homes(); });
Promise.all([document.fonts?.load('900 300px Anybody', 'Hiếu'), document.fonts?.ready]).then(() => { measure(); homes(); space?.spell('Hiếu'); }, () => space?.spell('Hiếu'));
requestAnimationFrame((n) => { last = n; tick(n); });
window.__up = true;
arrive();
