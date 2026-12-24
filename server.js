const express=require("express"),http=require("http"),{WebSocketServer}=require("ws"),os=require("os"),path=require("path");
const app=express(),server=http.createServer(app),wss=new WebSocketServer({server});
app.use(express.json({limit:"100kb"}));app.use(express.static(path.join(__dirname,"public")));
const rooms=new Map();
const bank=[
{type:"normal",q:"Która planeta jest największa w Układzie Słonecznym?",a:["Mars","Jowisz","Wenus","Merkury"],c:1,f:"Jowisz jest największą planetą Układu Słonecznego."},
{type:"normal",q:"Ile boków ma sześciokąt?",a:["5","6","7","8"],c:1,f:"Sześciokąt ma sześć boków."},
{type:"normal",q:"Który instrument ma klawisze, struny i młoteczki?",a:["Gitara","Flet","Fortepian","Trąbka"],c:2,f:"W fortepianie młoteczki uderzają w struny."},
{type:"normal",q:"W jakim sporcie wykonuje się rzut rożny?",a:["Tenis","Piłka nożna","Siatkówka","Koszykówka"],c:1,f:"Rzut rożny wykonuje się w piłce nożnej."},
{type:"normal",q:"Który ocean jest największy?",a:["Atlantycki","Indyjski","Spokojny","Arktyczny"],c:2,f:"Ocean Spokojny jest największym oceanem na Ziemi."},
{type:"normal",q:"Jak nazywa się grecki bóg kowalstwa?",a:["Hermes","Ares","Hefajstos","Apollo"],c:2,f:"Hefajstos był greckim bogiem ognia i kowalstwa."},
{type:"normal",q:"Który ssak potrafi aktywnie latać?",a:["Pingwin","Nietoperz","Struś","Koala"],c:1,f:"Nietoperze są jedynymi ssakami zdolnymi do aktywnego lotu."},
{type:"normal",q:"Ile minut trwa standardowa połowa meczu piłki nożnej?",a:["30","40","45","50"],c:2,f:"Standardowa połowa trwa 45 minut, bez doliczonego czasu."},
{type:"normal",q:"Z jakiego kraju pochodzi sushi?",a:["Chiny","Japonia","Tajlandia","Korea"],c:1,f:"Sushi wywodzi się z Japonii."},
{type:"normal",q:"Jaki gaz rośliny pobierają podczas fotosyntezy?",a:["Tlen","Azot","Dwutlenek węgla","Hel"],c:2,f:"Rośliny pobierają dwutlenek węgla podczas fotosyntezy."},
{type:"fun",q:"Co najczęściej mówi osoba, która zgubiła pilot?",a:["Mam go w ręce","Kto widział pilot?","Włącz światło","Zadzwoń po taksówkę"],c:1,f:"Klasyka domowych poszukiwań: „Kto widział pilot?”"},
{type:"fun",q:"Które zwierzę byłoby najgorszym sekretarzem?",a:["Sowa","Papuga","Żółw","Mrówka"],c:1,f:"Papuga może powtarzać wszystko, co usłyszy!"},
{type:"music",q:"Który instrument zwykle ma sześć strun?",a:["Gitara","Obój","Wiolonczela","Tuba"],c:0,f:"Typowa gitara ma sześć strun."},
{type:"music",q:"Ile klawiszy ma standardowy fortepian?",a:["66","76","88","96"],c:2,f:"Standardowy fortepian ma 88 klawiszy."},
{type:"music",q:"Który z tych gatunków muzycznych narodził się wśród społeczności afroamerykańskich w USA?",a:["Reggae","Jazz","Flamenco","Polka"],c:1,f:"Jazz rozwinął się w społecznościach afroamerykańskich w USA."},
{type:"music",q:"Jak nazywa się osoba prowadząca orkiestrę?",a:["Solista","Dyrygent","Librecista","Realizator"],c:1,f:"Orkiestrą kieruje dyrygent."},
{type:"image",q:"Które z tych zwierząt jest znane z czarno-białych pasów?",a:["Zebra","Żyrafa","Tygrys","Pantera"],c:0,f:"Zebra ma charakterystyczne czarno-białe pasy.",img:"zebra"},
{type:"image",q:"Który owoc ma zwykle koronę z zielonych liści?",a:["Jabłko","Ananas","Gruszka","Śliwka"],c:1,f:"Ananas ma charakterystyczną koronę liści.",img:"pineapple"},
{type:"image",q:"Który obiekt można zobaczyć nocą na niebie i ma kratery?",a:["Tęcza","Księżyc","Chmura","Kometa"],c:1,f:"Na powierzchni Księżyca znajdują się liczne kratery.",img:"moon"}
];
function code(){let x;do{x=String(Math.floor(100000+Math.random()*900000))}while(rooms.has(x));return x}
const send=(w,d)=>w?.readyState===1&&w.send(JSON.stringify(d));
function state(r){return {code:r.code,phase:r.phase,players:[...r.players.values()].map(p=>({id:p.id,name:p.name,score:p.score,answered:r.answers.has(p.id)})),question:r.phase==="question"||r.phase==="result"?{number:r.index+1,total:r.deck.length,q:r.deck[r.index].q,a:r.deck[r.index].a,type:r.deck[r.index].type,img:r.deck[r.index].img,endsAt:r.endsAt}:null,result:r.phase==="result"?{correct:r.deck[r.index].c,fact:r.deck[r.index].f,counts:r.counts}:null,leaderboard:[...r.players.values()].sort((a,b)=>b.score-a.score).map(p=>({name:p.name,score:p.score}))}}
function broadcast(r){let s=state(r);for(let w of r.clients)send(w,{type:"state",state:s})}
function finish(r){if(r.phase!=="question")return;r.phase="result";r.counts=[0,0,0,0];for(let a of r.answers.values())r.counts[a]++;for(let [id,a] of r.answers){let p=r.players.get(id);if(p&&a===r.deck[r.index].c)p.score+=100}broadcast(r)}
function startQ(r){if(r.index>=r.deck.length){r.phase="finished";broadcast(r);return}r.phase="question";r.answers.clear();r.endsAt=Date.now()+25000;broadcast(r);clearTimeout(r.timer);r.timer=setTimeout(()=>finish(r),25000)}
wss.on("connection",w=>{
w.on("message",raw=>{let m;try{m=JSON.parse(raw)}catch{return}
if(m.type==="create"){let c=code(),r={code:c,phase:"lobby",players:new Map(),clients:new Set([w]),answers:new Map(),index:0,deck:[],counts:[0,0,0,0]};rooms.set(c,r);w.room=c;w.role="tv";send(w,{type:"created",code:c});broadcast(r);return}
let r=rooms.get(String(m.code||""));if(!r){send(w,{type:"error",message:"Nie znaleziono pokoju. Sprawdź kod."});return}w.room=r.code;r.clients.add(w);
if(m.type==="join"){if(r.phase!=="lobby"){send(w,{type:"error",message:"Gra już trwa. Utwórz nowy pokój."});return}if(r.players.size>=20){send(w,{type:"error",message:"Pokój jest pełny (20 osób)."});return}let id=Math.random().toString(36).slice(2,10),name=String(m.name||"Gracz").trim().slice(0,18)||"Gracz";r.players.set(id,{id,name,score:0});w.playerId=id;w.role="player";send(w,{type:"joined",id,name});broadcast(r);return}
if(m.type==="start"&&w.role==="tv"){if(!r.players.size){send(w,{type:"error",message:"Najpierw dołącz telefonem."});return}let custom=Array.isArray(m.custom)?m.custom.filter(q=>q&&q.q&&Array.isArray(q.a)&&q.a.length===4&&Number.isInteger(q.c)&&q.c>=0&&q.c<4).slice(0,20):[];let types=Array.isArray(m.types)?m.types:["normal","fun","music","image"];let pool=bank.filter(q=>types.includes(q.type));r.deck=[...custom.map(q=>({...q,type:"custom"})),...pool.sort(()=>Math.random()-.5)].slice(0,10);if(!r.deck.length)r.deck=bank.slice(0,10);r.deck.sort(()=>Math.random()-.5);r.index=0;for(let p of r.players.values())p.score=0;startQ(r);return}
if(m.type==="answer"&&w.role==="player"&&w.playerId){if(r.phase!=="question"||r.answers.has(w.playerId))return;let c=Number(m.choice);if(c>=0&&c<4){r.answers.set(w.playerId,c);broadcast(r);if(r.answers.size===r.players.size){clearTimeout(r.timer);finish(r)}}return}
if(m.type==="next"&&w.role==="tv"&&r.phase==="result"){r.index++;startQ(r);return}
if(m.type==="restart"&&w.role==="tv"){r.phase="lobby";r.answers.clear();r.deck=[];for(let p of r.players.values())p.score=0;broadcast(r)}
});
w.on("close",()=>{let r=rooms.get(w.room);if(!r)return;r.clients.delete(w);if(w.playerId){r.players.delete(w.playerId);r.answers.delete(w.playerId);broadcast(r)}});
});
const port=process.env.PORT||3000;server.listen(port,"0.0.0.0",()=>{console.log(`Quiz Party działa: http://localhost:${port}`);for(let list of Object.values(os.networkInterfaces()))for(let n of list||[])if(n.family==="IPv4"&&!n.internal)console.log(`Telefon w Wi-Fi: http://${n.address}:${port}/?player=1`)});
