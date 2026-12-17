import { useEffect, useMemo, useState } from "react";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import type { CSSProperties } from "react";
import type { NextPage } from "next";
import { MetaHeader } from "~~/components/MetaHeader";

type Kind = "go" | "property" | "transit" | "utility" | "chance" | "community" | "tax" | "jail" | "free" | "gotojail";
type Tile = { name:string; kind:Kind; price?:number; rent?:number; color:string; icon:string; note:string };
type Player = { id:number; name:string; avatar:string; color:string; cash:number; position:number; properties:number[]; active:boolean; inJail:boolean; jailTurns:number; doubles:number; getOutCard:boolean; ai:boolean; openingRoll:number };
type Auction = { tile:number; highestBid:number; highestBidder:number|null; order:number[]; cursor:number; passed:number[] };
type TradeOffer = { from:number; to:number; property:number; price:number };
type Game = { players:Player[]; owned:Record<number,{owner:number;level:number}>; turn:number; round:number; phase:"roll"|"buy"|"manage"|"jail"|"auction"|"trade"|"finished"; dice:[number,number]; message:string; feed:string[]; winner:number|null; cardHolder:number|null; auction:Auction|null; tradeOffer:TradeOffer|null };
const BOP="0xC556Cf22AB6d65D7f0Be0355e80A54Ef9E23F7Bb";
const CHARACTERS=[
 {name:"Mr. Money Hoarder",avatar:"💰",color:"#f6bd4b",line:"The original hoarder"},
 {name:"Crypto Queen",avatar:"👑",color:"#c084fc",line:"Plays the long game"},
 {name:"Vault Boss",avatar:"🕶️",color:"#60a5fa",line:"Never misses a deal"},
 {name:"Block Baron",avatar:"🧊",color:"#34d399",line:"Builds the future"},
 {name:"Deal Maker",avatar:"🤝",color:"#fb923c",line:"Always negotiating"},
 {name:"Wildcard",avatar:"🎲",color:"#f472b6",line:"Expect the unexpected"},
];
const TILES:Tile[]=[
 {name:"Hoarder HQ",kind:"go",color:"#e8b84c",icon:"🏦",note:"Collect 200 credits when you pass or land here."},
 {name:"Coin Creek",kind:"property",price:60,rent:2,color:"#8b7355",icon:"🌊",note:"A quiet place to start stacking."},
 {name:"Community Drop",kind:"community",color:"#60a5fa",icon:"🎁",note:"Draw a community event card."},
 {name:"Pixel Plaza",kind:"property",price:60,rent:4,color:"#8b7355",icon:"🕹️",note:"The neighborhood's digital hub."},
 {name:"Network Fee",kind:"tax",color:"#fb7185",icon:"⚡",note:"Pay 200 credits to keep the network running."},
 {name:"Chain Line",kind:"transit",price:200,rent:25,color:"#64748b",icon:"🚆",note:"A major transit connection. Rent grows with each transit line owned."},
 {name:"Mint Street",kind:"property",price:100,rent:6,color:"#9fc7e8",icon:"🪙",note:"Freshly minted opportunity."},
 {name:"Byte Bazaar",kind:"property",price:80,rent:6,color:"#9fc7e8",icon:"🧩",note:"A lively marketplace for digital builders."},
 {name:"Block Boulevard",kind:"property",price:100,rent:6,color:"#9fc7e8",icon:"🧱",note:"Prime blockchain real estate."},
 {name:"Creator Corner",kind:"property",price:120,rent:8,color:"#9fc7e8",icon:"🎨",note:"Where the next big thing starts."},
 {name:"Jail / Just Visiting",kind:"jail",color:"#94a3b8",icon:"🔒",note:"Just visiting? Carry on. If sent here, serve your time or make bail."},
 {name:"Gas Galleria",kind:"property",price:140,rent:10,color:"#e9a66c",icon:"⛽",note:"A busy stop on the chain."},
 {name:"Utility Works",kind:"utility",price:150,rent:0,color:"#64748b",icon:"💡",note:"Rent is four times the dice roll, or ten times with both utilities."},
 {name:"Token Terrace",kind:"property",price:140,rent:10,color:"#e9a66c",icon:"🪙",note:"A premium place to hold."},
 {name:"Hoarder Heights",kind:"property",price:160,rent:12,color:"#e9a66c",icon:"🏙️",note:"Views worth stacking for."},
 {name:"Chain Line Express",kind:"transit",price:200,rent:25,color:"#64748b",icon:"🚄",note:"A major transit connection. Rent grows with each transit line owned."},
 {name:"Creator Commons",kind:"property",price:180,rent:14,color:"#d88cba",icon:"🎭",note:"A creative district where new ventures take shape."},
 {name:"Diamond District",kind:"property",price:180,rent:14,color:"#d88cba",icon:"💠",note:"Luxury on every block."},
 {name:"Network Node",kind:"property",price:200,rent:16,color:"#d88cba",icon:"🔗",note:"A strategic connection in the MHGN network."},
 {name:"Whale Way",kind:"property",price:180,rent:14,color:"#d88cba",icon:"🐋",note:"Big players move here."},
 {name:"Free Parking",kind:"free",color:"#6dbb9d",icon:"🅿️",note:"Take a breather. No fee, no penalty."},
 {name:"Legacy Lane",kind:"property",price:220,rent:18,color:"#d88cba",icon:"🏆",note:"Build something that lasts."},
 {name:"Chance",kind:"chance",color:"#f0a34a",icon:"❔",note:"Draw a surprise chance card."},
 {name:"Founder's Row",kind:"property",price:220,rent:18,color:"#d88cba",icon:"🚀",note:"The top tier of the city."},
 {name:"Moonshot Transit",kind:"transit",price:200,rent:25,color:"#64748b",icon:"🚇",note:"A major transit connection. Rent grows with each transit line owned."},
 {name:"Token Power",kind:"utility",price:150,rent:0,color:"#64748b",icon:"🔋",note:"Rent is four times the dice roll, or ten times with both utilities."},
 {name:"Moonshot Market",kind:"property",price:260,rent:22,color:"#e77f77",icon:"🌙",note:"High risk, high reward."},
 {name:"BOP Boulevard",kind:"property",price:260,rent:22,color:"#e77f77",icon:"🟡",note:"The home of the BOP community."},
 {name:"Community Drop",kind:"community",color:"#60a5fa",icon:"🎁",note:"Draw a community event card."},
 {name:"Vault Vista",kind:"property",price:280,rent:24,color:"#e77f77",icon:"💎",note:"A premium view over the metropolis."},
 {name:"Go To Jail",kind:"gotojail",color:"#fb7185",icon:"🚔",note:"Go directly to jail. Do not collect credits for passing Hoarder HQ."},
 {name:"Hoarder Harbor",kind:"property",price:300,rent:26,color:"#d9b45e",icon:"⚓",note:"A prized waterfront address."},
 {name:"Chain Line Central",kind:"transit",price:200,rent:25,color:"#64748b",icon:"🚈",note:"A major transit connection. Rent grows with each transit line owned."},
 {name:"Chance",kind:"chance",color:"#f0a34a",icon:"❔",note:"Draw a surprise chance card."},
 {name:"Goldmine Gardens",kind:"property",price:320,rent:28,color:"#d9b45e",icon:"🌳",note:"A lush neighborhood for serious holders."},
 {name:"Community Drop",kind:"community",color:"#60a5fa",icon:"🎁",note:"Draw a community event card."},
 {name:"Hoarder Heights Estate",kind:"property",price:350,rent:35,color:"#d9b45e",icon:"🏰",note:"An estate fit for a city builder."},
 {name:"Luxury Tax",kind:"tax",color:"#fb7185",icon:"💸",note:"Pay 100 credits in luxury tax."},
 {name:"Chance",kind:"chance",color:"#f0a34a",icon:"❔",note:"Draw a surprise chance card."},
 {name:"Moon Palace",kind:"property",price:400,rent:50,color:"#9b83ce",icon:"🌕",note:"The crown jewel of the MHGN metropolis."},
];
const coords:[number,number][]=[
 [10,10],[9,10],[8,10],[7,10],[6,10],[5,10],[4,10],[3,10],[2,10],[1,10],[0,10],
 [0,9],[0,8],[0,7],[0,6],[0,5],[0,4],[0,3],[0,2],[0,1],[0,0],
 [1,0],[2,0],[3,0],[4,0],[5,0],[6,0],[7,0],[8,0],[9,0],[10,0],
 [10,1],[10,2],[10,3],[10,4],[10,5],[10,6],[10,7],[10,8],[10,9],
];
const fmt=(n:number)=>n.toLocaleString("en-US");
const addFeed=(items:string[],message:string)=>[message,...items].slice(0,7);
const makeGame=(ids:number[]):Game=>{
 const players=ids.map((characterId,id)=>({id,name:CHARACTERS[characterId].name,avatar:CHARACTERS[characterId].avatar,color:CHARACTERS[characterId].color,cash:1500,position:0,properties:[],active:true,inJail:false,jailTurns:0,doubles:0,getOutCard:false,ai:false,openingRoll:0}));
 const rollOpening=()=>players.forEach(p=>{p.openingRoll=1+Math.floor(Math.random()*6)+1+Math.floor(Math.random()*6);});
 rollOpening();let highest=Math.max(...players.map(p=>p.openingRoll));let tied=players.filter(p=>p.openingRoll===highest);
 while(tied.length>1){tied.forEach(p=>{p.openingRoll=1+Math.floor(Math.random()*6)+1+Math.floor(Math.random()*6);});highest=Math.max(...tied.map(p=>p.openingRoll));tied=tied.filter(p=>p.openingRoll===highest);}
 const first=tied[0];const order=players.map(p=>p.name+" "+p.openingRoll).join(" · ");
 return {players,owned:{},turn:first.id,round:1,phase:"roll",dice:[1,1],auction:null,tradeOffer:null,message:"Opening rolls: "+order+". "+first.name+" rolled highest and goes first!",feed:[first.name+" won the opening roll with "+first.openingRoll+".", "The city is open for business. Who will own the block?"],winner:null,cardHolder:null};
};
const copyGame=(g:Game):Game=>({...g,players:g.players.map(p=>({...p,properties:[...p.properties]})),owned:{...g.owned},feed:[...g.feed]});
const Home:NextPage=()=>{
 const [chosen,setChosen]=useState([0,1]); const [count,setCount]=useState(2); const [game,setGame]=useState<Game|null>(null); const [focus,setFocus]=useState(0); const [rolling,setRolling]=useState(false); const [showBop,setShowBop]=useState(false); const [showRules,setShowRules]=useState(false); const [againstAI,setAgainstAI]=useState(true); const [tradeTarget,setTradeTarget]=useState(1);
 const coordsWithIndex=useMemo(()=>coords.map((coord,index)=>({coord,index})),[]);
 const current=game?.players[game.turn]; const tradeTargetId=game?.players.some(p=>p.id===tradeTarget&&p.active&&p.id!==current?.id)?tradeTarget:game?.players.find(p=>p.active&&p.id!==current?.id)?.id??tradeTarget; const focused=TILES[focus]; const owner=game?.owned[focus];
 const passTurn=(s:Game)=>{
   const active=s.players.filter(p=>p.active); if(active.length<=1||s.round>=30){const winner=[...active].sort((a,b)=>(b.cash+b.properties.reduce((n,id)=>n+(TILES[id].price||0),0))-(a.cash+a.properties.reduce((n,id)=>n+(TILES[id].price||0),0)))[0];s.phase="finished";s.winner=winner?.id??0;s.message=winner?winner.name+" wins the city!":"The game is over.";s.feed=addFeed(s.feed,s.message);return s;}
   let next=(s.turn+1)%s.players.length; while(!s.players[next].active) next=(next+1)%s.players.length;
   if(next<=s.turn)s.round+=1;s.turn=next;s.phase=s.players[next].inJail?"jail":"roll";s.message=s.players[next].name+(s.players[next].inJail?" is in jail. Choose how to get out.":", it's your turn. Roll the dice.");return s;
 };
 const sendToJail=(s:Game,p:Player,reason:string)=>{p.position=10;p.inJail=true;p.jailTurns=0;p.doubles=0;s.phase="manage";s.message=p.name+" was sent to jail: "+reason;s.feed=addFeed(s.feed,s.message);};
 const move=(s:Game,p:Player,steps:number)=>{const before=p.position;p.position=(p.position+steps)%40;if(p.position<before){p.cash+=200;s.feed=addFeed(s.feed,p.name+" passed Hoarder HQ and collected 200 credits.");}const tile=TILES[p.position];setFocus(p.position);s.message=p.name+" landed on "+tile.name+".";
   if(tile.kind==="go"){s.message+=" Hoarder HQ."; }
   else if(tile.kind==="gotojail"){sendToJail(s,p,"landed on Go To Jail");return;}
   else if(tile.kind==="property"||tile.kind==="transit"||tile.kind==="utility"){
     const held=s.owned[p.position];if(!held){s.phase="buy";return;}if(held.owner!==p.id){let rent=tile.rent||0;if(tile.kind==="transit"){const count=s.players[held.owner].properties.filter(id=>TILES[id].kind==="transit").length;rent=25*Math.pow(2,Math.max(0,count-1));}if(tile.kind==="utility"){const count=s.players[held.owner].properties.filter(id=>TILES[id].kind==="utility").length;rent=steps*(count===2?10:4);}rent=Math.round(rent*(1+held.level*.5));p.cash-=rent;s.players[held.owner].cash+=rent;s.message+=" Paid "+rent+" credits in rent to "+s.players[held.owner].name+".";s.feed=addFeed(s.feed,s.message);}
   }else if(tile.kind==="tax"){const fee=p.position===4?200:100;p.cash-=fee;s.message+=" Paid "+fee+" credits.";s.feed=addFeed(s.feed,s.message);}
   else if(tile.kind==="chance"||tile.kind==="community"){
     const cards=tile.kind==="community"?[
       {kind:"money",value:100,text:"A community grant lands in your account. +100 credits."},
       {kind:"money",value:-50,text:"Community upkeep contribution. -50 credits."},
       {kind:"jail",value:0,text:"A network dispute sends you straight to jail."},
       {kind:"getout",value:0,text:"You received the one-and-only Get Out of Jail Free card."},
       {kind:"money",value:150,text:"Your community project went viral. +150 credits."},
       {kind:"money",value:0,text:"A quiet day in the network. No balance change."},
     ]:[
       {kind:"money",value:200,text:"A major deal pays off. +200 credits."},
       {kind:"money",value:-100,text:"Unexpected chain maintenance. -100 credits."},
       {kind:"move",value:0,text:"Advance to Hoarder HQ and collect 200 credits."},
       {kind:"jail",value:0,text:"A surprise audit sends you to jail."},
     ];
     const card=cards[Math.floor(Math.random()*cards.length)];s.message+=" "+card.text;s.feed=addFeed(s.feed,p.name+": "+card.text);
     if(card.kind==="money")p.cash+=card.value;
     if(card.kind==="getout"){if(s.cardHolder===null){s.cardHolder=p.id;p.getOutCard=true;}else{s.message+=" The card is already held by "+s.players[s.cardHolder].name+"; you receive 50 credits instead.";p.cash+=50;}}
     if(card.kind==="move"){p.position=0;p.cash+=200;}
     if(card.kind==="jail"){sendToJail(s,p,card.text);return;}
   }
   else if(tile.kind==="free"){s.message+=" Free parking. Enjoy the break.";}
   else if(tile.kind==="jail"){s.message+=" Just visiting.";}
   if(p.cash<0){p.active=false;s.message+=" "+p.name+" is bankrupt and out of the game.";s.feed=addFeed(s.feed,s.message);}
   s.phase="manage";
 };
 const roll=()=>{
   if(!game||(game.phase!=="roll"&&game.phase!=="jail")||rolling)return;setRolling(true);
   window.setTimeout(()=>{setGame(old=>{if(!old||(old.phase!=="roll"&&old.phase!=="jail"))return old;const s=copyGame(old);const p=s.players[s.turn];const a=1+Math.floor(Math.random()*6),b=1+Math.floor(Math.random()*6),doubles=a===b;s.dice=[a,b];
     if(p.inJail){if(doubles){p.inJail=false;p.jailTurns=0;p.doubles=0;s.message=p.name+" rolled doubles and escaped jail!";s.feed=addFeed(s.feed,s.message);move(s,p,a+b);}else{p.jailTurns+=1;if(p.jailTurns>=3){p.cash-=50;p.inJail=false;p.jailTurns=0;s.message=p.name+" paid 50 credits after three failed jail rolls.";move(s,p,a+b);}else{s.message=p.name+" did not roll doubles. Jail turn "+p.jailTurns+" of 3.";s.phase="manage";}}return s;}
     p.doubles=doubles?p.doubles+1:0;
     if(p.doubles>=3){sendToJail(s,p,"rolled doubles three times in a row");return s;}
     s.message=p.name+" rolled "+a+" + "+b+(doubles?" (doubles!)":"")+". ";move(s,p,a+b);
     if(doubles&&!p.inJail&&p.active&&s.phase!=="buy"){s.phase="roll";s.message+="Doubles! Roll again.";}else if(doubles&&!p.inJail&&p.active&&s.phase==="buy"){s.message+=" Doubles! Buy or pass, then roll again."; }
     return s;});setRolling(false);},450);
 };
 const buy=()=>setGame(old=>{if(!old||old.phase!=="buy")return old;const s=copyGame(old),p=s.players[s.turn],id=p.position,t=TILES[id],price=t.price||0;if(p.cash<price){s.message="Not enough credits to buy this space.";s.phase="manage";return s;}p.cash-=price;p.properties.push(id);s.owned[id]={owner:p.id,level:0};s.message=p.name+" acquired "+t.name+" for "+price+" credits.";s.feed=addFeed(s.feed,s.message);s.phase=p.doubles>0?"roll":"manage";return s;});
 const passPurchase=()=>setGame(old=>{if(!old)return old;const s=copyGame(old);const order=s.players.filter(p=>p.active).map(p=>p.id);const start=order.indexOf(s.turn);const rotated=[...order.slice(start),...order.slice(0,start)];s.auction={tile:s.players[s.turn].position,highestBid:0,highestBidder:null,order:rotated,cursor:0,passed:[]};s.phase="auction";s.message="The space is going to auction. Bidding starts at 10 credits.";return s;});
 const auctionAction=(bid:boolean)=>setGame(old=>{if(!old||!old.auction)return old;const s=copyGame(old),a=s.auction!,pid=a.order[a.cursor],p=s.players[pid],nextBid=a.highestBid+10;if(bid&&p.cash>=nextBid){a.highestBid=nextBid;a.highestBidder=pid;s.message=p.name+" bids "+nextBid+" credits.";s.feed=addFeed(s.feed,s.message);}else{a.passed.push(pid);s.message=p.name+" passes on the auction.";}a.cursor+=1;if(a.cursor>=a.order.length){if(a.highestBidder!==null){const winner=s.players[a.highestBidder];winner.cash-=a.highestBid;winner.properties.push(a.tile);s.owned[a.tile]={owner:winner.id,level:0};s.message=winner.name+" wins "+TILES[a.tile].name+" at auction for "+a.highestBid+" credits.";}else{s.message="No bids. "+TILES[a.tile].name+" remains unowned.";}s.feed=addFeed(s.feed,s.message);s.auction=null;s.phase=s.players[s.turn].doubles>0?"roll":"manage";}else{s.message+=" Next: "+s.players[a.order[a.cursor]].name+"."; }return s;});
 const makeTrade=(to:number,property:number,price:number)=>setGame(old=>{if(!old)return old;const s=copyGame(old),from=s.players[s.turn],target=s.players[to];if(!target||!target.active||!s.owned[property]||s.owned[property].owner!==from.id||price<1||target.cash<price)return s;s.tradeOffer={from:from.id,to,property,price};s.phase="trade";s.message=from.name+" offers "+TILES[property].name+" to "+target.name+" for "+price+" credits.";return s;});
 const resolveTrade=(accept:boolean)=>setGame(old=>{if(!old||!old.tradeOffer)return old;const s=copyGame(old),offer=s.tradeOffer;if(!offer)return old;const buyer=s.players[offer.to],seller=s.players[offer.from];if(accept&&buyer.cash>=offer.price&&s.owned[offer.property]?.owner===seller.id){buyer.cash-=offer.price;seller.cash+=offer.price;seller.properties=seller.properties.filter(id=>id!==offer.property);buyer.properties.push(offer.property);s.owned[offer.property].owner=buyer.id;s.message=buyer.name+" accepted the deal for "+TILES[offer.property].name+" at "+offer.price+" credits.";}else{s.message=buyer.name+" declined the property deal.";}s.feed=addFeed(s.feed,s.message);s.tradeOffer=null;s.phase="manage";return s;});
 const UPGRADE_PRICES=[80,120,180];
 const nextUpgradePrice=(level:number)=>UPGRADE_PRICES[level]??Infinity;
 const upgrade=(id:number)=>setGame(old=>{if(!old)return old;const s=copyGame(old),p=s.players[s.turn],item=s.owned[id];if(!item||item.owner!==p.id||item.level>=UPGRADE_PRICES.length)return s;const price=nextUpgradePrice(item.level);if(p.cash<price)return s;p.cash-=price;item.level+=1;s.message="Upgraded "+TILES[id].name+" to level "+item.level+" for "+price+" credits.";s.feed=addFeed(s.feed,s.message);return s;});
 const payBail=()=>setGame(old=>{if(!old)return old;const s=copyGame(old),p=s.players[s.turn];if(!p.inJail||p.cash<50)return s;p.cash-=50;p.inJail=false;p.jailTurns=0;s.phase="roll";s.message=p.name+" paid 50 credits and is free to roll.";return s;});
 const useCard=()=>setGame(old=>{if(!old)return old;const s=copyGame(old),p=s.players[s.turn];if(!p.inJail||!p.getOutCard)return s;p.getOutCard=false;s.cardHolder=null;p.inJail=false;p.jailTurns=0;s.phase="roll";s.message=p.name+" used the Get Out of Jail Free card. The card is back in the community deck.";s.feed=addFeed(s.feed,s.message);return s;});
 const endTurn=()=>setGame(old=>{if(!old)return old;const s=copyGame(old);if(s.players[s.turn].doubles>0&&!s.players[s.turn].inJail){s.phase="roll";s.message="You rolled doubles. Take your bonus turn!";return s;}s.players[s.turn].doubles=0;return passTurn(s);});
 const forfeit=()=>{if(!game||!current?.active||!window.confirm("Forfeit and leave Hoarderopoly? Your properties will return to the city and you cannot rejoin this match."))return;setGame(old=>{if(!old)return old;const s=copyGame(old),leaving=s.players[s.turn];leaving.active=false;leaving.properties.forEach(id=>{delete s.owned[id];});leaving.properties=[];if(leaving.getOutCard){leaving.getOutCard=false;s.cardHolder=null;}if(s.auction&&(s.auction.order.includes(leaving.id))){s.auction=null;s.message=leaving.name+" forfeited. The interrupted auction was cancelled.";}if(s.tradeOffer&&(s.tradeOffer.from===leaving.id||s.tradeOffer.to===leaving.id)){s.tradeOffer=null;s.message=leaving.name+" forfeited. The pending trade was cancelled.";}s.feed=addFeed(s.feed,leaving.name+" forfeited and left the game. Their properties returned to the city.");s.players.forEach(p=>{if(p.active&&p.cash<0)p.active=false;});s.players[s.turn].doubles=0;return passTurn(s);});};
 // eslint-disable-next-line react-hooks/exhaustive-deps
 useEffect(()=>{if(!game)return;const p=game.phase==="auction"&&game.auction?game.players[game.auction.order[game.auction.cursor]]:game.phase==="trade"&&game.tradeOffer?game.players[game.tradeOffer.to]:game.players[game.turn];if(!p?.ai)return;const timer=window.setTimeout(()=>{if(game.phase==="roll"||game.phase==="jail"){roll();return;}if(game.phase==="buy"){const t=TILES[p.position];if(p.cash>=((t.price||0)*1.15))buy();else passPurchase();return;}if(game.phase==="auction"&&game.auction){const a=game.auction,who=a.order[a.cursor];if(who!==p.id)return;const value=TILES[a.tile].price||0;auctionAction(p.cash>=a.highestBid+10&&a.highestBid+10<=value*.85);}if(game.phase==="trade"&&game.tradeOffer?.to===p.id){const offer=game.tradeOffer;resolveTrade(p.cash>=offer.price&&(TILES[offer.property].price||0)*1.4>=offer.price);return;}if(game.phase==="manage"){const owned=p.properties.find(id=>(game.owned[id]?.level||0)<UPGRADE_PRICES.length&&p.cash>=nextUpgradePrice(game.owned[id]?.level||0));if(owned!==undefined)upgrade(owned);else endTurn();}},850);return()=>window.clearTimeout(timer);},[game]);
 const auctionPlayer=game?.auction?game.players[game.auction.order[game.auction.cursor]]:undefined; const tradeRecipient=game?.tradeOffer?game.players[game.tradeOffer.to]:undefined; const winner=game&&game.winner!==null?game.players[game.winner]:null;
 return <>
 <MetaHeader title="Hoarderopoly | MHGN" description="Buy bold. Build bigger. Make every move count."/>
 <main className="hoard-app">
 <nav className="hoard-nav"><a className="hoard-logo" href="/"><span>MH</span><b>MHGN <small>HOARDER LABS</small></b></a><div><span className="hoard-live">● GAME PREVIEW</span><button onClick={()=>setShowRules(!showRules)}>HOW TO PLAY</button><button onClick={()=>setShowBop(!showBop)}>BOP REWARDS</button><ConnectButton accountStatus="address" chainStatus="icon" showBalance={false}/></div></nav>
 <section className="hoard-hero"><div className="hoard-hero-text"><small>THE CITY IS YOURS TO BUILD</small><h1>HOARDER<span>OPOLY</span></h1><p>Buy bold. Build bigger. Make every move count.</p><button className="hoard-gold" onClick={()=>document.getElementById(game?"board":"setup")?.scrollIntoView({behavior:"smooth"})}>{game?"RETURN TO THE BOARD":"BUILD YOUR TABLE"} <b>↗</b></button></div><div className="hoard-mascot"><div className="hoard-orbit"></div><div className="hoard-bag"><img src="/assets/mr-money-hoarder.svg" alt="Mr. Money Hoarder, MHGN mascot"/></div><b>MR. MONEY HOARDER</b><small>THE ORIGINAL HOARDER</small></div><div className="hoard-stats"><span><b>40</b><small>BOARD SPACES</small></span><span><b>6</b><small>CHARACTERS</small></span><span><b>2–6</b><small>LOCAL PLAYERS</small></span></div></section>
 {!game?<section className="hoard-setup" id="setup"><div className="hoard-heading"><div><small>STEP INTO THE CITY</small><h2>Choose your crew</h2><p>Play with 2–6 players. Choose your characters or play against AI rivals.</p></div><span>{chosen.length} / 6 SELECTED</span></div><div className="hoard-characters">{CHARACTERS.map((c,i)=><button key={c.name} className={"hoard-character "+(chosen.includes(i)?"chosen":"")} style={{"--c":c.color} as CSSProperties} onClick={()=>setChosen(old=>old.includes(i)?(old.length>2?old.filter(x=>x!==i):old):(old.length<6?[...old,i]:old))}><i>{c.avatar}</i><span><b>{c.name}</b><small>{c.line}</small></span><strong>{chosen.includes(i)?"✓":"+"}</strong></button>)}</div><label className="hoard-ai-toggle"><input type="checkbox" checked={againstAI} onChange={e=>setAgainstAI(e.target.checked)}/> Play against AI opponents (one human + AI rivals)</label><div className="hoard-setup-bottom"><div className="hoard-count"><small>PLAYERS</small><button onClick={()=>setCount(Math.max(2,count-1))}>−</button><b>{count}</b><button onClick={()=>setCount(Math.min(6,count+1))}>+</button></div><button className="hoard-gold" disabled={againstAI?chosen.length<1:chosen.length<count} onClick={()=>setGame((()=>{const ids=againstAI?[chosen[0],...CHARACTERS.map((_,i)=>i).filter(i=>i!==chosen[0]).slice(0,count-1)]:chosen.slice(0,count);const g=makeGame(ids);if(againstAI)g.players.forEach((p,i)=>p.ai=i>0);return g;})())}>START THE GAME <b>→</b></button></div><p className="hoard-muted">Hot-seat multiplayer or AI opponents · Wallet connection is optional; BOP claims remain disabled pending a verified reward contract.</p></section>:<section className="hoard-play" id="board">
 <div className="hoard-board-area"><div className="hoard-heading"><div><small>THE MHGN METROPOLIS</small><h2>City board <em>/ Round {game.round}</em></h2></div><button className="hoard-link" onClick={()=>setGame(null)}>NEW GAME ↗</button></div>
 <div className="hoard-board"><div className="hoard-grid hoard-grid-40">{coordsWithIndex.map(({coord,index})=>{const t=TILES[index],own=game.owned[index],occupants=game.players.filter(p=>p.active&&p.position===index);return <button key={index} onClick={()=>setFocus(index)} className={"hoard-tile "+(focus===index?"focused":"")+" "+(coord[0]===0||coord[0]===10?"hoard-side-vertical":"")} style={{gridColumn:coord[0]+1,gridRow:coord[1]+1,"--tile":t.color} as CSSProperties}><i>{t.icon}</i><b>{t.name}</b><small>{t.price?fmt(t.price)+" CR":t.kind.toUpperCase()}</small>{own&&<u style={{background:game.players[own.owner].color}}/>}{own&&own.level>0&&<label>LV {own.level}</label>}<span className="hoard-occupants">{occupants.map(p=><i key={p.id} style={{background:p.color}}>{p.avatar}</i>)}</span></button>;})}
 <div className="hoard-board-center"><small>MHGN ✦ METROPOLIS</small><div><img src="/assets/mr-money-hoarder.svg" alt="Mr. Money Hoarder"/></div><h3>HOARDER<span>OPOLY</span></h3><p>OWN IT. UPGRADE IT. HOARD IT.</p><section><b>{game.dice[0]}</b><b>{game.dice[1]}</b></section><small>40 SPACES · OPENING ROLL: {game.players.map(p=>p.name.split(" ")[0]+" "+p.openingRoll).join(" · ")}</small></div></div></div>
 <div className="hoard-legend"><span>● Owned property</span><span>● Player marker</span><span>● Upgraded property</span></div></div>
 <aside className="hoard-sidebar"><section className="hoard-card"><div className="hoard-card-head"><small>CURRENT TURN</small><label>ROUND {game.round}</label></div><div className="hoard-active"><i style={{color:current?.color,borderColor:current?.color}}>{current?.avatar}</i><span><b>{current?.name}</b><small>Player {(current?.id||0)+1}</small></span></div><div className="hoard-cash"><small>AVAILABLE CREDITS</small><b>{fmt(current?.cash||0)} <i>CR</i></b></div><div className="hoard-roll-row"><b>{game.dice[0]}</b><b>{game.dice[1]}</b><button onClick={roll} disabled={(game.phase!=="roll"&&game.phase!=="jail")||rolling}>{rolling?"ROLLING…":"🎲 ROLL DICE"}</button></div><p className="hoard-message">{game.message}</p>
 {game.phase==="buy"&&<div className="hoard-decision"><b>Claim this space?</b><p>{TILES[current?.position||0].name} costs {fmt(TILES[current?.position||0].price||0)} credits.</p><button className="hoard-gold" onClick={buy}>BUY SPACE</button><button className="hoard-link" onClick={passPurchase}>PASS</button></div>}
 {game.phase==="jail"&&<div className="hoard-decision"><b>You're in the holding cell</b><p>Pay 50 credits, use your Get Out of Jail Free card, or roll for doubles. You get up to three attempts.</p><button className="hoard-gold" onClick={payBail} disabled={(current?.cash||0)<50}>PAY 50 CR BAIL</button>{current?.getOutCard&&<button className="hoard-upgrade" onClick={useCard}>USE GET OUT OF JAIL FREE</button>}</div>}
 {game.phase==="manage"&&<button className="hoard-gold hoard-end" onClick={endTurn}>{current?.doubles?"ROLL BONUS TURN →":"END TURN →"}</button>}
 <button className="hoard-upgrade" onClick={forfeit} disabled={!current?.active||game.phase==="finished"}>FORFEIT & LEAVE GAME</button>{game.phase==="finished"&&<div className="hoard-decision"><b>🏆 {winner?.name} wins!</b><p>Top total assets after {game.round} rounds.</p><button className="hoard-gold" onClick={()=>setGame(null)}>PLAY AGAIN</button></div>}</section>
 <section className="hoard-card"><div className="hoard-card-head"><small>THE PLAYERS</small><label>{game.players.length} IN THE CITY</label></div>{game.players.map(p=><div className={"hoard-player "+(p.id===game.turn?"active":"")+(p.active?"":" bankrupt")} key={p.id}><i style={{background:p.color}}>{p.avatar}</i><span><b>{p.name}</b><small>{p.properties.length} spaces · Opening roll {p.openingRoll} · {p.ai?"AI opponent":p.inJail?"In jail":p.active?"In the game":"Bankrupt"}{p.getOutCard?" · Holds escape card":""}</small></span><strong>{fmt(p.cash)}<small> CR</small></strong></div>)}</section>
 <section className="hoard-card hoard-inspector"><div className="hoard-card-head"><small>SPACE INSPECTOR</small><label>#{focus+1} / 40</label></div><div className="hoard-property-icon" style={{"--tile":focused.color} as CSSProperties}>{focused.icon}</div><h3>{focused.name}</h3><p>{focused.note}</p>{focused.price&&<div className="hoard-stats-row"><span><small>BUY PRICE</small><b>{fmt(focused.price)} CR</b></span><span><small>BASE RENT</small><b>{fmt(focused.rent||0)} CR</b></span></div>}{owner&&<p className="hoard-owner">Owned by <b style={{color:game.players[owner.owner].color}}>{game.players[owner.owner].name}</b> · Level {owner.level}{owner.level<UPGRADE_PRICES.length?" · Next upgrade "+fmt(nextUpgradePrice(owner.level))+" CR": " · MAX LEVEL"}</p>}{owner&&owner.owner===current?.id&&owner.level<UPGRADE_PRICES.length&&<button className="hoard-upgrade" disabled={(current?.cash||0)<nextUpgradePrice(owner.level)} onClick={()=>upgrade(focus)}>⬆ UPGRADE TO LV {owner.level+1} · {fmt(nextUpgradePrice(owner.level))} CR</button>}
 {owner&&owner.owner===current?.id&&game.players.some(p=>p.active&&p.id!==current.id)&&<div className="hoard-trade-controls"><select value={tradeTargetId} onChange={e=>setTradeTarget(Number(e.target.value))}>{game.players.filter(p=>p.active&&p.id!==current.id).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><button className="hoard-upgrade" onClick={()=>makeTrade(tradeTargetId,focus,Math.round((focused.price||100)*1.1))}>OFFER TRADE · {fmt(Math.round((focused.price||100)*1.1))} CR</button></div>}</section>
 {game.phase==="auction"&&game.auction&&<section className="hoard-card"><div className="hoard-card-head"><small>PROPERTY AUCTION</small><label>ROUND {game.auction.cursor+1}/{game.auction.order.length}</label></div><p className="hoard-message">{auctionPlayer?.ai?"AI bidder thinking…":"Your bid"} · {TILES[game.auction.tile].name} · Current bid {fmt(game.auction.highestBid)} CR · {game.auction.highestBidder===null?"No bidder yet":game.players[game.auction.highestBidder].name}</p><div className="hoard-auction-actions"><button className="hoard-gold" disabled={!!auctionPlayer?.ai||(auctionPlayer?.cash||0)<game.auction.highestBid+10} onClick={()=>auctionAction(true)}>BID +10 CR</button><button className="hoard-upgrade" disabled={!!auctionPlayer?.ai} onClick={()=>auctionAction(false)}>PASS</button></div></section>}
 {game.phase==="trade"&&game.tradeOffer&&<section className="hoard-card"><div className="hoard-card-head"><small>PROPERTY DEAL</small><label>OFFER WAITING</label></div><p className="hoard-message">{game.players[game.tradeOffer.from].name} offers {TILES[game.tradeOffer.property].name} to {game.players[game.tradeOffer.to].name} for {fmt(game.tradeOffer.price)} CR.</p><p className="hoard-muted">{tradeRecipient?.ai?"AI opponent is reviewing this offer.":"Pass the device to the recipient to accept or decline."}</p><button className="hoard-gold" onClick={()=>resolveTrade(true)} disabled={!!tradeRecipient?.ai||(game.players[game.tradeOffer.to].cash)<game.tradeOffer.price}>ACCEPT DEAL</button><button className="hoard-upgrade" onClick={()=>resolveTrade(false)} disabled={!!tradeRecipient?.ai}>DECLINE</button></section>}
 <section className="hoard-card"><div className="hoard-card-head"><small>JAIL CARD STATUS</small><label>{game.cardHolder===null?"AVAILABLE":"IN USE"}</label></div><p className="hoard-message">{game.cardHolder===null?"The unique Get Out of Jail Free card is available in the Community Drop deck.":game.players[game.cardHolder].name+" currently holds the only Get Out of Jail Free card."}</p></section>
 <section className="hoard-card hoard-feed"><div className="hoard-card-head"><small>CITY ACTIVITY</small><label>LIVE LOG</label></div>{game.feed.map((line,i)=><p key={i}>{line}</p>)}</section></aside></section>}
 {showRules&&<section className="hoard-info"><button onClick={()=>setShowRules(false)}>×</button><small>QUICK GUIDE</small><h2>How to play</h2><p>Up to six players compete across 40 city spaces. At the start, everyone rolls two dice; the highest total takes the first turn, and tied players reroll. Buy properties, transit lines and utilities, collect rent, bid in auctions and negotiate trades. Roll doubles to earn another turn; three consecutive doubles send you to jail. Community Drop cards can send you to jail or award the unique Get Out of Jail Free card. In jail, pay 50 credits, use your card, or try rolling doubles for up to three turns.</p><p>Build upgrades on owned spaces, watch your cash and become the top city holder after 30 rounds. You can play hot-seat with friends or select AI rivals to fill the table.</p></section>}
 {showBop&&<section className="hoard-info"><button onClick={()=>setShowBop(false)}>×</button><small>MHGN COMMUNITY REWARDS</small><h2>BOP rewards</h2><p>Hoard Credits power property purchases, rent, auctions and upgrades. The new HoarderopolyRewards contract is designed for a separately funded BOP pool with one-time, expiring, capped match vouchers. It is not deployed or funded yet, so BOP claims are disabled until server-side match verification is live.</p><code>{BOP}</code><a href={"https://polygonscan.com/token/"+BOP} target="_blank" rel="noreferrer">View BOP on PolygonScan ↗</a></section>}
 <footer className="hoard-footer"><span>© MHGN HOARDER LABS</span><span>HOARDEROPOLY · OWN YOUR NEXT MOVE</span><span>POWERED BY COMMUNITY</span></footer>
 </main></>;
};
export default Home;
