const $=id=>document.getElementById(id);
const show=(id,visible)=>$(id).classList.toggle('hidden',!visible);
const round=$('round'); for(let i=1;i<=10;i++)round.add(new Option(i+'회',i));
let data=null, pending=null, config=null;
function validUrl(raw){try{const u=new URL(raw);return u.protocol==='https:'&&u.hostname==='script.google.com'&&/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(u.pathname)&&!u.search&&!u.hash?u.href:null}catch{return null}}
function rateCell(rate, type){
 const cell=document.createElement('td');cell.className='rate-cell '+type;
 if(rate===null){cell.textContent='—';return cell}
 const track=document.createElement('div');track.className='rate-track';track.setAttribute('aria-hidden','true');
 const bar=document.createElement('i');bar.style.width=rate+'%';track.append(bar);
 const label=document.createElement('span');label.className='rate-value';label.textContent=Number(rate.toFixed(1))+'%';cell.append(label,track);return cell;
}
function renderComparison(r){
 const rates=benchmark[Number(round.value)-1];const hardCount=rates.filter(([avg])=>avg<50).length;
 $('hardCount').textContent='고난도 문제 '+hardCount+' / 30문항';
 const rows=rates.flatMap(([avg,top],i)=>{
  const hard=avg<50;if($('hardOnly').checked&&!hard)return [];
  const tr=document.createElement('tr');if(hard)tr.className='hard-row';
  const no=document.createElement('th');no.scope='row';no.textContent=(i+1)+'번';
  const wrong=r.wrongCounts?.[i];const team=r.count>=3&&Number.isFinite(wrong)?Math.max(0,Math.min(100,(r.count-wrong)/r.count*100)):null;
  const difficulty=document.createElement('td');if(hard){const badge=document.createElement('span');badge.className='hard-badge';badge.textContent='고난도 문제';difficulty.append(badge)}else difficulty.textContent='—';
  tr.append(no,rateCell(team,'team-rate'),rateCell(avg,'avg-rate'),rateCell(top,'top-rate'),difficulty);return [tr];
 });
 $('rateRows').replaceChildren(...rows);
 $('rateNote').textContent=r.count>=3&&r.wrongCounts?'팀 응답 '+r.count+'명 기준':'팀 정답률은 연결 후 3명 이상 제출하면 표시합니다. 기준 정답률은 언제든 확인할 수 있습니다.';
}
function render(){
 const r=data?.rounds.find(r=>r.round===Number(round.value))||{count:null,averageScore:null,averageCorrect:null,wrongCounts:null};
 $('count').textContent=r.count===null?'—':r.count+'명';$('score').textContent=r.averageScore===null?'—':r.averageScore.toFixed(1);$('correct').textContent=r.averageCorrect===null?'—':r.averageCorrect.toFixed(2);
 $('heatmap').replaceChildren(...(r.wrongCounts||Array(30).fill(null)).map((n,i)=>{const el=document.createElement('div');el.className='cell';const pct=n!==null&&r.count?Math.round(n/r.count*100):null;const b=document.createElement('b');b.textContent=String(i+1).padStart(2,'0');const s=document.createElement('span');s.textContent=pct===null?'—':pct+'%';el.append(b,s);if(pct!==null){el.style.backgroundColor='hsl('+Math.round(145-pct*1.38)+' 46% '+(96-pct*.49)+'%)';if(pct>75)el.style.color='#fff';el.title=n+' / '+r.count+'명 오답'}return el}));
 show('formLink',false);
 try{const u=new URL(r.formUrl||data?.formUrl);if(u.protocol==='https:'&&['docs.google.com','forms.gle'].includes(u.hostname)){$('formLink').href=u.href;show('formLink',true)}}catch{}
 renderComparison(r);
 $('updated').textContent=data?'마지막 확인: '+new Date(data.updatedAt).toLocaleString('ko-KR'):'연결 전 · 실제 응답 수집 데이터를 기다리는 중입니다.';
}
function finish(message){if(!pending)return;clearTimeout(pending.timer);pending.script.remove();pending=null;$('status').textContent=message;}
window.studyReceive=result=>{if(!pending)return;if(result.error){finish(result.error);show('connect',true);data=null;render();return}if(!Array.isArray(result.rounds)||result.rounds.length!==10){finish('응답 형식이 올바르지 않습니다.');return}data=result;finish('연결됨 · 최신 응답을 불러왔습니다.');show('connect',false);show('dashboard',true);$('refresh').disabled=false;try{const url=new URL(result.formUrl);if(url.protocol==='https:'&&['docs.google.com','forms.gle'].includes(url.hostname)){$('formLink').href=url.href;show('formLink',true)}}catch{}render();};
function load(){if(pending||!config)return;$('status').textContent='응답을 불러오는 중…';const script=document.createElement('script');const u=new URL(config.endpoint);u.searchParams.set('token',config.token);u.searchParams.set('_',Date.now());script.src=u.href;script.referrerPolicy='no-referrer';pending={script,timer:setTimeout(()=>{finish('연결 시간이 초과되었습니다. 웹 앱 배포 및 접근 권한을 확인하세요.');show('connect',true)},45000)};script.onerror=()=>{finish('연결에 실패했습니다. 웹 앱 주소와 공개 설정을 확인하세요.');show('connect',true)};document.head.append(script);}
$('setup').addEventListener('submit',e=>{e.preventDefault();const endpoint=validUrl($('endpoint').value.trim()),token=$('token').value.trim();if(!endpoint||!token){$('status').textContent='올바른 실행 주소(/exec)와 접근 코드를 입력하세요.';return}data=null;show('formLink',false);$('refresh').disabled=true;render();config={endpoint,token};sessionStorage.setItem('studyConfig',JSON.stringify(config));load()});
$('settings').onclick=()=>show('connect',$('connect').classList.contains('hidden'));$('refresh').onclick=load;round.onchange=render;$('hardOnly').onchange=render;render();
try{const params=new URLSearchParams(location.hash.slice(1));if(params.has('url')&&params.has('token')){const endpoint=validUrl(params.get('url'));if(endpoint)config={endpoint,token:params.get('token')};history.replaceState(null,'',location.pathname+location.search)}else config=JSON.parse(sessionStorage.getItem('studyConfig'));if(config&&validUrl(config.endpoint)&&config.token){$('endpoint').value=config.endpoint;$('token').value=config.token;sessionStorage.setItem('studyConfig',JSON.stringify(config));load()}}catch{}
