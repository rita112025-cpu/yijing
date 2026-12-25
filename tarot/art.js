/* 牌面圖案：全部為本站自繪的 SVG 線條，不使用外部圖片 */
var TarotArt = (function () {
  'use strict';
  function c(x, y, r, a) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" ' + (a || '') + '/>'; }
  function p(d, a) { return '<path d="' + d + '" ' + (a || '') + '/>'; }
  var F = 'fill="currentColor" stroke="none"', LOOP = 'M30 14C24 5 13 7 13 14S24 23 30 14 47 7 47 14 36 23 30 14Z';
  function rays(x, y, r1, r2, n) {
    var d = '';
    for (var i = 0; i < n; i++) { var t = i * 2 * Math.PI / n; d += 'M' + (x + r1 * Math.sin(t)).toFixed(1) + ' ' + (y - r1 * Math.cos(t)).toFixed(1) + 'L' + (x + r2 * Math.sin(t)).toFixed(1) + ' ' + (y - r2 * Math.cos(t)).toFixed(1); }
    return p(d);
  }
  var MAJOR = [
    p('M4 46H32L38 56M14 44L36 20') + c(39, 17, 5, F) + c(50, 10, 4),
    p(LOOP) + p('M30 28V54M23 54H37M25 33L30 27L35 33'),
    p('M11 10V52M49 10V52M6 10H16M6 52H16M44 10H54M44 52H54') + p('M35 19A12 12 0 1 0 35 43A14 14 0 0 1 35 19Z', F),
    c(30, 21, 13) + p('M30 34V56M20 45H40') + c(30, 21, 4, F),
    p('M16 54V18H44V54M16 38H44M10 54H50M18 18L16 8L24 13L30 5L36 13L44 8L42 18'),
    p('M30 5V55M23 15H37M19 25H41M15 35H45'),
    c(22, 36, 13) + c(38, 36, 13) + p('M30 16C26 10 22 11 22 7C22 3 28 3 30 7C32 3 38 3 38 7C38 11 34 10 30 16Z', F),
    p('M13 24H47V42H13ZM8 24L30 8L52 24M30 24V42') + c(20, 49, 6) + c(40, 49, 6),
    p(LOOP) + c(30, 40, 8) + rays(30, 40, 11, 16, 14),
    p('M21 22H39L43 50H17ZM24 22C24 10 36 10 36 22M30 12V5') + p('M30 27L32 34L39 36L32 38L30 45L28 38L21 36L28 34Z', F),
    c(30, 30, 24) + c(30, 30, 16) + c(30, 30, 4, F) + rays(30, 30, 5, 24, 8),
    p('M30 6V53M20 53H40M11 16H49M11 16L4 34H18ZM49 16L42 34H56Z') + c(30, 9, 3, F),
    p('M8 7H52M30 7V36M30 24L41 31L30 36M30 36L22 42M30 36L38 42') + c(30, 47, 5, F),
    p('M20 56L38 7M16 36L30 40') + p('M38 7C24 4 11 12 6 25C16 16 27 14 36 15Z', F),
    p('M6 10H24L21 25H9ZM36 35H54L51 50H39ZM12 25V30M9 30H15M45 50V55M40 55H50M22 21C34 21 32 30 42 35'),
    p('M30 54L44 10L7 37H53L16 10Z') + c(30, 31, 24),
    p('M19 55V22H41V55M14 55H46M16 22H44M19 22L30 11L41 22M27 34H33V41H27Z') + p('M51 3L40 15H46L38 25L52 13H46Z', F),
    p('M30 5L34 26L55 30L34 34L30 55L26 34L5 30L26 26Z') + c(47, 12, 2, F) + c(13, 12, 2, F) + c(47, 48, 2, F) + c(13, 48, 2, F),
    p('M37 6A16 16 0 1 0 37 38A19 19 0 0 1 37 6Z', F) + p('M5 50Q12 44 19 50T33 50T47 50T56 50M44 20V25M50 28V33M42 36V40'),
    c(30, 30, 11) + rays(30, 30, 15, 25, 12),
    p('M6 27L38 27L52 17V43L38 33L6 33ZM22 33V54H36V33M29 37V51M24 44H34'),
    '<ellipse cx="30" cy="30" rx="16" ry="23"/><ellipse cx="30" cy="30" rx="12" ry="19" stroke-dasharray="3 3"/>' + c(6, 7, 3, F) + c(54, 7, 3, F) + c(6, 53, 3, F) + c(54, 53, 3, F) + p('M30 20L38 38H22Z')
  ];
  var SUIT = {
    wands: p('M10 1V19M10 7L15 3M10 12L5 8'),
    cups: p('M3 3H17C17 10 14 12 10 12S3 10 3 3ZM10 12V18M5 18H15'),
    swords: p('M10 1L12 4V13H8V4ZM4 13H16M10 13V19'),
    pentacles: c(10, 10, 8.5) + p('M10 3.5L13.8 15.3L3.8 8H16.2L6.2 15.3Z')
  };
  /* 1–10 的圖案位置，座標系 60×80 */
  var L = 15, M = 30, R = 45;
  var PIPS = [[[M,40]], [[M,18],[M,62]], [[M,14],[M,40],[M,66]], [[L,18],[R,18],[L,62],[R,62]], [[L,16],[R,16],[M,40],[L,64],[R,64]],
    [[L,14],[R,14],[L,40],[R,40],[L,66],[R,66]], [[L,14],[R,14],[M,27],[L,40],[R,40],[L,66],[R,66]],
    [[L,14],[R,14],[M,27],[L,40],[R,40],[M,53],[L,66],[R,66]], [[L,11],[R,11],[L,30],[R,30],[M,40],[L,50],[R,50],[L,69],[R,69]],
    [[L,11],[R,11],[M,20],[L,30],[R,30],[L,50],[R,50],[M,60],[L,69],[R,69]]];
  var ROMAN = ['0','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX','XXI'];
  function suitAt(s, x, y, size) { return '<g transform="translate(' + (x - size / 2) + ' ' + (y - size / 2) + ') scale(' + size / 20 + ')">' + SUIT[s] + '</g>'; }
  function face(card) {
    var g;
    if (card.major) g = '<text x="30" y="10" class="num">' + ROMAN[card.num] + '</text><g transform="translate(3 17) scale(.9)">' + MAJOR[card.num] + '</g>';
    else if (card.rank <= 10) g = PIPS[card.rank - 1].map(function (q) { return suitAt(card.suit, q[0], q[1], card.rank === 1 ? 38 : 16); }).join('');
    else g = '<text x="30" y="27" class="court">' + ['侍', '騎', '后', '王'][card.rank - 11] + '</text>' + suitAt(card.suit, 30, 55, 34) +
      (card.rank > 12 ? '<path d="M20 7L18 1L25 4L30 0L35 4L42 1L40 7Z" fill="currentColor" stroke="none"/>' : '');
    return '<svg viewBox="0 0 60 80" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">' + g + '</svg>';
  }
  return { face: face, MAJOR: MAJOR, PIPS: PIPS };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = TarotArt;
