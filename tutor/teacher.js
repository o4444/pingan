/* 安安老師圖片：檔案在 tutor/img/（f＝女老師、m＝男老師、o＝職安乙級的老師），全系列共用、只下載一次 */
const IMGSET=(p,k)=>Object.fromEntries(k.split(' ').map(x=>[x,'../tutor/img/'+p+'-'+x+'.webp']));
const IMG_F=IMGSET('f','present wave think pointup desk tablet thumb clap face stand cross'), IMG_M=IMGSET('m','present clap tablet pointup desk think stand face cross wave thumb');
