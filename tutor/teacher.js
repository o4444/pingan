/* 安安老師圖片：檔案在 tutor/img/（f＝女老師、m＝男老師、o＝職安乙級的老師），全系列共用、只下載一次 */
const IMGSET=(p,k)=>Object.fromEntries(k.split(' ').map(x=>x.split(':')).map(x=>[x[0],'../tutor/img/'+p+'-'+(x[1]||x[0])+'.webp'])); // 「姿勢:共用哪張圖」
const IMG_F=IMGSET('f','present wave:present think pointup desk tablet thumb:clap clap face:cross stand:cross cross'), IMG_M=IMGSET('m','present:clap clap tablet pointup desk think stand face:cross cross wave:thumb thumb');
