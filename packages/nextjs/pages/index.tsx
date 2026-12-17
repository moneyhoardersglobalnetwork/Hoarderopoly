import { useMemo, useState } from "react";
import type { CSSProperties } from "react";
import type { NextPage } from "next";
import { MetaHeader } from "~~/components/MetaHeader";

type Tile = { name: string; kind: "start" | "property" | "event" | "vault" | "tax" | "rest"; price?: number; rent?: number; color: string; icon: string; note: string };
type Player = { id: number; name: string; avatar: string; color: string; cash: number; position: number; properties: number[]; active: boolean };
type State = { players: Player[]; owned: Record<number, { owner: number; level: number }>; turn: number; round: number; phase: "roll" | "buy" | "manage" | "finished"; dice: [number, number]; message: string; feed: string[]; winner: number | null };
const BOP = "0xC556Cf22AB6d65D7f0Be0355e80A54Ef9E23F7Bb";
const CHARACTERS = [
  { name: "Mr. Money Hoarder", avatar: "💰", color: "#f6bd4b", line: "The original hoarder" },
  { name: "Crypto Queen", avatar: "👑", color: "#c084fc", line: "Plays the long game" },
  { name: "Vault Boss", avatar: "🕶️", color: "#60a5fa", line: "Never misses a deal" },
  { name: "Block Baron", avatar: "🧊", color: "#34d399", line: "Builds the future" },
  { name: "Deal Maker", avatar: "🤝", color: "#fb923c", line: "Always negotiating" },
  { name: "Wildcard", avatar: "🎲", color: "#f472b6", line: "Expect the unexpected" },
];
const TILES: Tile[] = [
  { name: "Hoarder HQ", kind: "start", color: "#e8b84c", icon: "🏦", note: "Collect 200 credits when you pass." },
  { name: "Coin Creek", kind: "property", price: 100, rent: 14, color: "#71c9b0", icon: "🌊", note: "A quiet place to start stacking." },
  { name: "Community Drop", kind: "event", color: "#60a5fa", icon: "🎁", note: "A surprise from the network." },
  { name: "Pixel Plaza", kind: "property", price: 120, rent: 18, color: "#71c9b0", icon: "🕹️", note: "The neighborhood's digital hub." },
  { name: "Network Fee", kind: "tax", color: "#fb7185", icon: "⚡", note: "Pay 75 credits to keep the network running." },
  { name: "Mint Street", kind: "property", price: 140, rent: 20, color: "#71c9b0", icon: "🪙", note: "Freshly minted opportunity." },
  { name: "The Hoard Vault", kind: "vault", color: "#f6bd4b", icon: "💎", note: "Claim a vault bonus." },
  { name: "Block Boulevard", kind: "property", price: 160, rent: 24, color: "#69a9e8", icon: "🧱", note: "Prime blockchain real estate." },
  { name: "Creator Corner", kind: "property", price: 175, rent: 26, color: "#69a9e8", icon: "🎨", note: "Where the next big thing starts." },
  { name: "Community Drop", kind: "event", color: "#60a5fa", icon: "🎁", note: "A surprise from the network." },
  { name: "Gas Galleria", kind: "property", price: 195, rent: 30, color: "#69a9e8", icon: "⛽", note: "A busy stop on the chain." },
  { name: "Rest Stop", kind: "rest", color: "#94a3b8", icon: "☕", note: "Take a breather. No charge." },
  { name: "Token Terrace", kind: "property", price: 220, rent: 34, color: "#b49ae8", icon: "🪙", note: "A premium place to hold." },
  { name: "Hoarder Heights", kind: "property", price: 245, rent: 38, color: "#b49ae8", icon: "🏙️", note: "Views worth stacking for." },
  { name: "Community Drop", kind: "event", color: "#60a5fa", icon: "🎁", note: "A surprise from the network." },
  { name: "Diamond District", kind: "property", price: 275, rent: 44, color: "#b49ae8", icon: "💠", note: "Luxury on every block." },
  { name: "Whale Way", kind: "property", price: 300, rent: 50, color: "#f59e0b", icon: "🐋", note: "Big players move here." },
  { name: "The Hoard Vault", kind: "vault", color: "#f6bd4b", icon: "💎", note: "Claim a vault bonus." },
  { name: "Legacy Lane", kind: "property", price: 340, rent: 58, color: "#f59e0b", icon: "🏆", note: "Build something that lasts." },
  { name: "Network Fee", kind: "tax", color: "#fb7185", icon: "⚡", note: "Pay 100 credits to keep the network running." },
  { name: "Founder's Row", kind: "property", price: 380, rent: 68, color: "#f59e0b", icon: "🚀", note: "The top tier of the city." },
  { name: "Community Drop", kind: "event", color: "#60a5fa", icon: "🎁", note: "A surprise from the network." },
  { name: "Moonshot Market", kind: "property", price: 420, rent: 78, color: "#f472b6", icon: "🌙", note: "High risk, high reward." },
  { name: "BOP Boulevard", kind: "property", price: 460, rent: 90, color: "#f472b6", icon: "🟡", note: "The home of the BOP community." },
];
const COORDS: [number, number][] = [[6,6],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,5],[0,4],[0,3],[0,2],[0,1],[0,0],[1,0],[2,0],[3,0],[4,0],[5,0],[6,0],[6,1],[6,2],[6,3],[6,4],[6,5]];
const fmt = (n: number) => n.toLocaleString("en-US");
const makeGame = (ids: number[]): State => ({ players: ids.map((id, i) => ({ id: i, name: CHARACTERS[id].name, avatar: CHARACTERS[id].avatar, color: CHARACTERS[id].color, cash: 1500, position: 0, properties: [], active: true })), owned: {}, turn: 0, round: 1, phase: "roll", dice: [1,1], message: "Welcome to Hoarderopoly. Roll the dice and build your empire.", feed: ["The city is open for business. Who will own the block?"], winner: null });
const feed = (items: string[], message: string) => [message, ...items].slice(0, 6);

const Home: NextPage = () => {
  const [chosen, setChosen] = useState([0,1]);
  const [count, setCount] = useState(2);
  const [game, setGame] = useState<State | null>(null);
  const [focus, setFocus] = useState(0);
  const [rolling, setRolling] = useState(false);
  const [showBop, setShowBop] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const coords = useMemo(() => COORDS.map((coord, index) => ({ coord, index })), []);
  const current = game?.players[game.turn];
  const focused = TILES[focus];
  const owner = game?.owned[focus];
  const netWorth = (p: Player, owned: State["owned"]) => p.cash + p.properties.reduce((sum, id) => sum + (TILES[id].price || 0) + (owned[id]?.level || 0) * 80, 0);
  const toggle = (id: number) => setChosen(old => old.includes(id) ? (old.length > 2 ? old.filter(x => x !== id) : old) : (old.length < 4 ? [...old, id] : old));
  const finishTurn = (s: State): State => {
    const active = s.players.filter(p => p.active);
    if (active.length <= 1 || s.round >= 18) {
      const winner = [...active].sort((a,b) => netWorth(b,s.owned)-netWorth(a,s.owned))[0];
      s.phase = "finished"; s.winner = winner?.id ?? 0; s.message = winner ? winner.name + " wins the city!" : "The game is over."; s.feed = feed(s.feed,s.message); return s;
    }
    s.turn = (s.turn + 1) % s.players.length;
    if (s.turn === 0) s.round += 1;
    s.phase = "roll"; s.message = s.players[s.turn].name + ", it's your turn. Roll the dice."; return s;
  };
  const roll = () => {
    if (!game || game.phase !== "roll" || rolling) return;
    setRolling(true);
    window.setTimeout(() => {
      setGame(old => {
        if (!old || old.phase !== "roll") return old;
        const s: State = { ...old, players: old.players.map(p => ({...p, properties:[...p.properties]})), owned:{...old.owned}, feed:[...old.feed] };
        const p = s.players[s.turn]; const a = 1 + Math.floor(Math.random()*6); const b = 1 + Math.floor(Math.random()*6); const before = p.position;
        p.position = (p.position + a + b) % TILES.length;
        if (p.position < before) { p.cash += 200; s.feed = feed(s.feed,p.name + " passed Hoarder HQ and collected 200 credits."); }
        s.dice = [a,b]; const tile = TILES[p.position]; s.message = p.name + " rolled " + a + " + " + b + " and landed on " + tile.name + "."; s.feed = feed(s.feed,s.message); setFocus(p.position);
        const held = s.owned[p.position];
        if (tile.kind === "property" && !held) s.phase = "buy";
        else if (tile.kind === "property" && held && held.owner !== p.id) {
          const rent = Math.round((tile.rent || 0) * (1 + held.level * .65)); p.cash -= rent; s.players[held.owner].cash += rent;
          s.message += " Rent of " + rent + " credits paid to " + s.players[held.owner].name + "."; s.feed = feed(s.feed,p.name + " paid " + rent + " credits in rent."); s.phase = "manage";
        } else if (tile.kind === "tax") {
          const fee = p.position === 19 ? 100 : 75; p.cash -= fee; s.message += " " + fee + " credits paid."; s.feed = feed(s.feed,p.name + " paid a " + fee + " credit network fee."); s.phase = "manage";
        } else if (tile.kind === "vault") {
          const bonus = 100 + Math.floor(Math.random()*151); p.cash += bonus; s.message += " The vault released " + bonus + " credits!"; s.feed = feed(s.feed,p.name + " claimed " + bonus + " credits from the vault."); s.phase = "manage";
        } else if (tile.kind === "event") {
          const cards = [{v:120,t:"Your community project went viral. +120 credits!"},{v:-80,t:"A surprise maintenance bill. -80 credits."},{v:60,t:"You found a forgotten wallet. +60 credits!"},{v:0,t:"A quiet day in the network. No balance change."}];
          const card = cards[Math.floor(Math.random()*cards.length)]; p.cash += card.v; s.message += " " + card.t; s.feed = feed(s.feed,p.name + ": " + card.t); s.phase = "manage";
        } else { s.phase = "manage"; if (tile.kind === "rest") s.message += " Take a breather. You're safe here."; }
        if (p.cash < 0) { p.active = false; s.phase = "manage"; s.message += " You're bankrupt and out of the game."; s.feed = feed(s.feed,p.name + " has gone bankrupt."); }
        return s;
      });
      setRolling(false);
    }, 550);
  };
  const buy = () => setGame(old => {
    if (!old || old.phase !== "buy") return old;
    const s: State = {...old, players:old.players.map(p=>({...p,properties:[...p.properties]})), owned:{...old.owned}, feed:[...old.feed]};
    const p=s.players[s.turn], id=p.position, price=TILES[id].price || 0;
    if (p.cash < price) { s.message="Not enough credits to buy this property."; s.phase="manage"; return s; }
    p.cash-=price; p.properties.push(id); s.owned[id]={owner:p.id,level:0}; s.message=p.name+" acquired "+TILES[id].name+" for "+price+" credits."; s.feed=feed(s.feed,s.message); s.phase="manage"; return s;
  });
  const upgrade = (id: number) => setGame(old => {
    if (!old) return old;
    const s: State={...old,players:old.players.map(p=>({...p,properties:[...p.properties]})),owned:{...old.owned},feed:[...old.feed]};
    const p=s.players[s.turn], item=s.owned[id]; if (!item || item.owner!==p.id || item.level>=3 || p.cash<80) return s;
    p.cash-=80; item.level+=1; s.message=p.name+" upgraded "+TILES[id].name+" to level "+item.level+"."; s.feed=feed(s.feed,s.message); return s;
  });
  const endTurn = () => setGame(old => old ? finishTurn({...old,players:old.players.map(p=>({...p,properties:[...p.properties]})),feed:[...old.feed]}) : old);
  const winner = game && game.winner !== null ? game.players[game.winner] : null;

  return <>
    <MetaHeader title="Hoarderopoly | MHGN" description="Buy bold. Build bigger. Make every move count." />
    <main className="hoard-app">
      <nav className="hoard-nav"><a className="hoard-logo" href="/"><span>MH</span><b>MHGN <small>HOARDER LABS</small></b></a><div><span className="hoard-live">● GAME PREVIEW</span><button onClick={()=>setShowRules(!showRules)}>HOW TO PLAY</button><button onClick={()=>setShowBop(!showBop)}>BOP REWARDS</button></div></nav>
      <section className="hoard-hero"><div className="hoard-hero-text"><small>THE CITY IS YOURS TO BUILD</small><h1>HOARDER<span>OPOLY</span></h1><p>Buy bold. Build bigger. Make every move count.</p><button className="hoard-gold" onClick={()=>document.getElementById(game?"board":"setup")?.scrollIntoView({behavior:"smooth"})}>{game?"RETURN TO THE BOARD":"BUILD YOUR TABLE"} <b>↗</b></button></div><div className="hoard-mascot"><div className="hoard-orbit"></div><div className="hoard-bag"><img src="/assets/mr-money-hoarder.svg" alt="Mr. Money Hoarder, MHGN mascot" /></div><b>MR. MONEY HOARDER</b><small>THE ORIGINAL HOARDER</small></div><div className="hoard-stats"><span><b>24</b><small>UNIQUE SPACES</small></span><span><b>6</b><small>CHARACTERS</small></span><span><b>2–4</b><small>LOCAL PLAYERS</small></span></div></section>
      {!game ? <section className="hoard-setup" id="setup"><div className="hoard-heading"><div><small>STEP INTO THE CITY</small><h2>Choose your crew</h2><p>Pick 2–4 characters for a local pass-and-play match.</p></div><span>{chosen.length} / 4 SELECTED</span></div><div className="hoard-characters">{CHARACTERS.map((c,i)=><button key={c.name} className={"hoard-character "+(chosen.includes(i)?"chosen":"")} style={{"--c":c.color} as CSSProperties} onClick={()=>toggle(i)}><i>{c.avatar}</i><span><b>{c.name}</b><small>{c.line}</small></span><strong>{chosen.includes(i)?"✓":"+"}</strong></button>)}</div><div className="hoard-setup-bottom"><div className="hoard-count"><small>PLAYERS</small><button onClick={()=>setCount(Math.max(2,count-1))}>−</button><b>{count}</b><button onClick={()=>setCount(Math.min(4,count+1))}>+</button></div><button className="hoard-gold" disabled={chosen.length<count} onClick={()=>setGame(makeGame(chosen.slice(0,count)))}>START THE GAME <b>→</b></button></div><p className="hoard-muted">Local hot-seat mode · No wallet or tokens required to play this preview.</p></section> : <section className="hoard-play" id="board"><div className="hoard-board-area"><div className="hoard-heading"><div><small>THE MHGN METROPOLIS</small><h2>City board <em>/ Round {game.round}</em></h2></div><button className="hoard-link" onClick={()=>setGame(null)}>NEW GAME ↗</button></div><div className="hoard-board"><div className="hoard-grid">{coords.map(({coord,index})=>{const t=TILES[index], own=game.owned[index], occupants=game.players.filter(p=>p.active&&p.position===index);return <button key={index} onClick={()=>setFocus(index)} className={"hoard-tile "+(focus===index?"focused":"")} style={{gridColumn:coord[0]+1,gridRow:coord[1]+1,"--tile":t.color} as CSSProperties}><i>{t.icon}</i><b>{t.name}</b><small>{t.price?fmt(t.price)+" CR":t.kind==="start"?"COLLECT 200":t.kind.toUpperCase()}</small>{own&&<u style={{background:game.players[own.owner].color}}/>}{own&&own.level>0&&<label>LV {own.level}</label>}<span className="hoard-occupants">{occupants.map(p=><i key={p.id} style={{background:p.color}}>{p.avatar}</i>)}</span></button>})}<div className="hoard-board-center"><small>MHGN ✦ CITY</small><div><img src="/assets/mr-money-hoarder.svg" alt="Mr. Money Hoarder" /></div><h3>HOARDER<span>OPOLY</span></h3><p>OWN IT. UPGRADE IT. HOARD IT.</p><section><b>{game.dice[0]}</b><b>{game.dice[1]}</b></section><small>BUY · BUILD · TRADE · WIN</small></div></div></div><div className="hoard-legend"><span>● Owned property</span><span>● Player marker</span><span>● Upgraded property</span></div></div>
      <aside className="hoard-sidebar"><section className="hoard-card"><div className="hoard-card-head"><small>CURRENT TURN</small><label>ROUND {game.round}</label></div><div className="hoard-active"><i style={{color:current?.color,borderColor:current?.color}}>{current?.avatar}</i><span><b>{current?.name}</b><small>Player {(current?.id||0)+1}</small></span></div><div className="hoard-cash"><small>AVAILABLE CREDITS</small><b>{fmt(current?.cash||0)} <i>CR</i></b></div><div className="hoard-roll-row"><b>{game.dice[0]}</b><b>{game.dice[1]}</b><button onClick={roll} disabled={game.phase!=="roll"||rolling}>{rolling?"ROLLING…":"🎲 ROLL DICE"}</button></div><p className="hoard-message">{game.message}</p>{game.phase==="buy"&&<div className="hoard-decision"><b>Claim this property?</b><p>{TILES[current?.position||0].name} costs {fmt(TILES[current?.position||0].price||0)} credits.</p><button className="hoard-gold" onClick={buy}>BUY PROPERTY</button><button className="hoard-link" onClick={()=>setGame({...game,phase:"manage",message:"You passed on this property."})}>MAYBE LATER</button></div>}{game.phase==="manage"&&<button className="hoard-gold hoard-end" onClick={endTurn}>END TURN →</button>}{game.phase==="finished"&&<div className="hoard-decision"><b>🏆 {winner?.name} wins!</b><p>Top total assets after {game.round} rounds.</p><button className="hoard-gold" onClick={()=>setGame(null)}>PLAY AGAIN</button></div>}</section>
      <section className="hoard-card"><div className="hoard-card-head"><small>THE PLAYERS</small><label>{game.players.length} IN THE CITY</label></div>{game.players.map(p=><div className={"hoard-player "+(p.id===game.turn?"active":"")+(p.active?"":" bankrupt")} key={p.id}><i style={{background:p.color}}>{p.avatar}</i><span><b>{p.name}</b><small>{p.properties.length} properties · {p.active?"In the game":"Bankrupt"}</small></span><strong>{fmt(p.cash)}<small> CR</small></strong></div>)}</section>
      <section className="hoard-card hoard-inspector"><div className="hoard-card-head"><small>PROPERTY INSPECTOR</small><label>#{focus+1}</label></div><div className="hoard-property-icon" style={{"--tile":focused.color} as CSSProperties}>{focused.icon}</div><h3>{focused.name}</h3><p>{focused.note}</p>{focused.price&&<div className="hoard-stats-row"><span><small>BUY PRICE</small><b>{fmt(focused.price)} CR</b></span><span><small>BASE RENT</small><b>{fmt(focused.rent||0)} CR</b></span></div>}{owner&&<p className="hoard-owner">Owned by <b style={{color:game.players[owner.owner].color}}>{game.players[owner.owner].name}</b> · Level {owner.level}</p>}{owner?.owner===current?.id&&owner.level<3&&<button className="hoard-upgrade" disabled={(current?.cash||0)<80} onClick={()=>upgrade(focus)}>⬆ UPGRADE · 80 CR</button>}</section>
      <section className="hoard-card hoard-feed"><div className="hoard-card-head"><small>CITY ACTIVITY</small><label>LIVE LOG</label></div>{game.feed.map((line,i)=><p key={i}>{line}</p>)}</section></aside></section>}
      {showRules&&<section className="hoard-info"><button onClick={()=>setShowRules(false)}>×</button><small>QUICK GUIDE</small><h2>How to play</h2><p>Roll two dice, move around the 24-space city, acquire unowned properties and collect rent when rivals land on your blocks. Spend 80 credits to upgrade a property (up to three levels). Vaults and community drops can change your balance. After 18 rounds, the player with the highest total assets wins.</p><p>This is a local pass-and-play preview. Online multiplayer, player trading and verified on-chain rewards come in later development stages.</p></section>}
      {showBop&&<section className="hoard-info"><button onClick={()=>setShowBop(false)}>×</button><small>MHGN COMMUNITY REWARDS</small><h2>BOP rewards</h2><p>Hoarderopoly is designed to support BOP as a community rewards token. The game uses Hoard Credits for property purchases, rent and upgrades, so players never need to spend BOP just to take a turn.</p><p>Future BOP rewards will come from a funded rewards pool using verified results, anti-cheat checks and per-wallet limits. Rewards are not claimable in this preview.</p><code>{BOP}</code><a href={"https://polygonscan.com/token/"+BOP} target="_blank" rel="noreferrer">View BOP on PolygonScan ↗</a></section>}
      <footer className="hoard-footer"><span>© MHGN HOARDER LABS</span><span>HOARDEROPOLY · OWN YOUR NEXT MOVE</span><span>POWERED BY COMMUNITY</span></footer>
    </main>
  </>;
};
export default Home;
