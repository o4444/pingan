global.window={};require('/home/claude/pingan/' + (process.argv[2] || 'wem') + '/stories.js');const o=[];
for(const x of window.SL_STORIES){const sub=x.sub.replace(/(\d{4})\s*(年代)?/g,(m,y,g)=>y.split('').map(d=>'零一二三四五六七八九'[d]).join('')+(g?'年代':'年，')).replace(/→/g,'改成');
const segs=[`今晚的故事，${x.t}。${sub}。`,...x.body,`最後，輕鬆回想一題。${x.q}`,'__wait',`答案是：${x.a}`,'今天的故事就到這裡。晚安。'];
segs.forEach((t,k)=>{if(t!=='__wait')o.push({id:x.id,k,t})})}
require('fs').writeFileSync('/home/claude/tts/segs.json',JSON.stringify(o));console.log(o.length,o.reduce((a,x)=>a+x.t.length,0),o.filter(x=>x.k==0).map(x=>x.t).join('\n'));
