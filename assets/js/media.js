/* =============================================================================
   MEDIA LIBRARY
   Authentic photographs sourced from the official ktramarao.com WordPress
   media library (wp-json/wp/v2/media). No stock, no illustration, no synthesis.
   In production these would be self-hosted and served as responsive AVIF/WebP.
   ========================================================================== */
(function (root, factory) {
  'use strict';
  var api = factory();
  /* Dual-mode: the browser uses it for the lightbox and captions; build.js
     requires it so real src/alt land in the HTML at build time. One source. */
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.KTR_MEDIA = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  var B = 'https://www.ktramarao.com/wp-content/uploads/';

  /* key: [url, caption, place, year, tags] */
  var M = {
    davos:     [B+'2022/05/KTR-Davos.jpg',            'At the World Economic Forum',            'Davos, Switzerland', 2022, ['global','industry']],
    banner1:   [B+'2020/06/KTR-_banner_1.png',        'Addressing a public gathering',          'Telangana',          2020, ['public','speech']],
    banner2:   [B+'2017/08/KTR_banner_2.png',         'On the ground in Telangana',             'Telangana',          2017, ['public','constituency']],
    banner3:   [B+'2017/06/KTR_banner_3.png',         'Official engagement',                    'Hyderabad',          2017, ['official']],
    banner4:   [B+'2016/12/KTR_banner_4.png',         'Public meeting',                         'Telangana',          2016, ['public']],
    portrait:  [B+'2020/06/KTR1.jpg',                 'Portrait',                               'Hyderabad',          2020, ['portrait']],
    portrait2: [B+'2017/06/KTR4.jpg',                 'Portrait, Hyderabad',                    'Hyderabad',          2017, ['portrait']],
    portrait3: [B+'2017/05/KTR4.jpg',                 'Portrait',                               'Hyderabad',          2017, ['portrait']],
    bio:       [B+'2016/11/sec_2_img_1.png',          'Early years in public life',             'Telangana',          2016, ['portrait','story']],
    floor:     [B+'2023/06/DSC_2128.jpg',             'Telangana Formation Day address',        'Hyderabad',          2023, ['speech','official']],
    floor2:    [B+'2023/06/DSC_2117.jpg',             'Telangana Formation Day',                'Hyderabad',          2023, ['speech','official']],
    crowd:     [B+'2023/10/WhatsApp-Image-2023-10-27-at-2.00.33-PM.jpeg',   'Yuva Atmeeya Sammelanam', 'Sircilla', 2023, ['public','constituency','rally']],
    crowd2:    [B+'2023/10/WhatsApp-Image-2023-10-27-at-2.00.33-PM-1.jpeg', 'Meeting constituents',    'Sircilla', 2023, ['public','constituency']],
    field:     [B+'2023/10/WhatsApp-Image-2023-10-28-at-11.34.16-AM.jpeg',  'Constituency visit',      'Sircilla', 2023, ['constituency','development']],
    bpass:     [B+'2021/01/125470392_1575609682647086_8785224250443630209_n.jpg', 'Launch of TS-bPASS', 'Hyderabad', 2020, ['policy','official','development']],
    ev1:       [B+'2023/03/332503979_870853897480326_2569014189153608304_n.jpg',   'BioAsia 2023',                'Hyderabad', 2023, ['industry','event']],
    ev2:       [B+'2023/03/333033841_577330734321356_1266856401008718630_n.jpg',   'BioAsia CEO Conclave',        'Hyderabad', 2023, ['industry','event']],
    ev3:       [B+'2023/03/332980450_6224516560920955_5373183751870507796_n.jpg',  'Industry roundtable',         'Hyderabad', 2023, ['industry']],
    ev4:       [B+'2023/03/333151841_5851630594950421_4176743827250020695_n.jpg',  'Life sciences engagement',    'Hyderabad', 2023, ['industry','development']],
    ev5:       [B+'2023/03/333303833_529858855942198_6190357618395250236_n.jpg',   'T-Works inauguration',        'Hyderabad', 2023, ['development','industry']],
    ev6:       [B+'2023/03/334294881_1189918054965135_6827699616227695045_n.jpg',  'R&D facility opening',        'Hyderabad', 2023, ['industry','development']],
    ev7:       [B+'2023/03/333122836_1326294247917912_67937589876310468_n.jpg',    'CPR training programme',      'Medchal',   2023, ['public','development']],
    ev8:       [B+'2023/03/333604443_743228363907820_6026758060219033681_n.jpg',   'Medical Devices Park',        'Hyderabad', 2023, ['development','industry']],
    ev9:       [B+'2023/03/334135848_557523083022090_1374197389982278555_n.jpg',   'Public engagement',           'Telangana', 2023, ['public']],
    ev10:      [B+'2023/03/334430498_1225311828380746_938564903042064652_n.jpg',   'Official event',              'Hyderabad', 2023, ['official']],
    ev11:      [B+'2022/12/318216450_701701514647040_8263412731136851924_n.jpg',   'Public programme',            'Telangana', 2022, ['public','event']]
  };

  var KEYS = Object.keys(M);

  return {
    base: B,
    map: M,
    keys: KEYS,
    /* url(key) -> string */
    url:  function (k) { return (M[k] || M.portrait)[0]; },
    cap:  function (k) { return (M[k] || M.portrait)[1]; },
    place:function (k) { return (M[k] || M.portrait)[2]; },
    year: function (k) { return (M[k] || M.portrait)[3]; },
    tags: function (k) { return (M[k] || M.portrait)[4]; },
    /* every key carrying a tag */
    by:   function (tag) { return KEYS.filter(function (k) { return M[k][4].indexOf(tag) > -1; }); },
    /* full descriptive alt text, used at build time and as a runtime fallback */
    alt:  function (k) {
      var r = M[k]; if (!r) return '';
      return r[1] + ' — ' + r[2] + ', ' + r[3];
    }
  };
});
