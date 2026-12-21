// A wholly fictional continent on the far side of the polar rim.
const {sin,cos,hypot,max,min,exp}=Math
export const farSide=z=>z>282
export const outerChart={side:1080,baseX:540,baseZ:320}
const smooth=(a,b,t)=>{const k=min(1,max(0,(t-a)/(b-a)));return k*k*(3-2*k)}
export const thaw=z=>smooth(318,387,z)
const gauss=q=>exp(-q*q)
export const sitesOfAsterra=[
 ['frostbreak','Frostbreak Pass',12,320,Math.PI,'A frozen slope leads down from the far face of the wall. Follow the stone cairns south.'],
 ['asterra','Asterra • Lost Coast',-17,398,Math.PI,'A sheltered coast beneath the ice. The builders left an enormous gateway facing the sea.'],
 ['seven-crowns','City of Seven Crowns',-93,474,Math.PI,'Weathered terraces and seven ruined towers surround an inscribed sanctuary.'],
 ['obsidian-crown','Obsidian Crown',28,525,Math.PI,'An impossible ring of black standing stones surrounds a machine older than the surface cities.'],
 ['amberwood','Amberwood Forest',111,459,Math.PI,'Giant ancient trees conceal carved pillars. Follow the amber lights into the grove.'],
 ['titan-valley','Valley of Titans',-122,585,Math.PI,'Colossal fossil ribs emerge from the stone. An ancient remembrance lies among them.'],
 ['silent-watch','The Silent Watch',62,635,Math.PI,'A ruined observatory at the edge of the continent. The last archive points toward the stars.']
]
export const tablets=[
 {title:'The boundary was a promise',text:'The ice was not made to imprison our people. We built the frost barrier around the tide cities to hide the refuge from the creatures that followed the gates. Beyond it lay Asterra, the second homeland.',last:'The gateway is aligned with the echo grotto. The seven towers held the records of seven families.'},
 {title:'Seven crowns, one sky',text:'The refugees raised seven towers, each a memory of a lost city on another world. Ione recorded the water routes; Sael brought the language of the red planet. Their children learned both.',last:'The black crown was a receiver, not a throne. Every seventh pulse came from beneath the ice.'},
 {title:'The crown heard Mars',text:'When Sael touched the obsidian instrument, its rings turned toward Ares Basin. The signal was a warning: the living giants had awakened. The keepers shut the crossings and buried their laboratories.',last:'A golden leaf marks the forest route, where the last engineers kept the biological archive.'},
 {title:'The forest remembers',text:'The seeds came from the inner sun. We planted them here to restore a world scarred by the gate machines. Their roots grew around the stone conduits; at night the grove answered with light.',last:'Walk south-west to the bones of the old guardians. Their builders were not the monsters.'},
 {title:'Beneath the ribs',text:'The giants once carried the first settlers through the tunnels. We found their bones after the final crossing. Something had changed the Martian queen and broken the pact between our worlds.',last:'The astronomers left a final message at the Silent Watch. Do not mistake a warning for a weapon.'},
 {title:'The last watch',text:'We left the observatory open to the night sky. The seventh family crossed neither to Mars nor below the crust. Their beacon went outward, to a place our maps cannot name. Asterra waits for their return.',last:'The same three concentric circles appear on the Star Gate and in the hidden laboratories. The story is not over.'}
]
export function asterraStation(r){
 if(r.mars||r.inner||r.deep||r.cave||r.pos[2]<365)return ''
 const i=sitesOfAsterra.slice(1).findIndex((s)=>hypot(r.pos[0]-s[2],r.pos[2]-s[3]-5)<9)
 return i<0?'':'asterra'+i
}
export function outerFloor(x,z,edge){
 const k=z-306,noise=sin(x*.035+z*.041)+.58*cos(z*.073-x*.047)+.23*sin(x*.17+z*.15)
 const core=1-hypot((x+8)/223,(z-539)/165)+.075*noise
 let h=core>0?core*32:core*24
 h+=12*gauss((x+173)/39)*gauss((z-520)/92)+14*gauss((x-158)/43)*gauss((z-570)/83)
 const river=8*gauss((x-(-38+27*sin((z-434)*.023)))/12)*smooth(395,440,z)*smooth(665,611,z)
 h-=river
 h+=smooth(-.3,.12,core)*(.85*sin(.31*x+.13*z)*cos(.27*z)+.34*cos(.86*x+.19*z))
 for(const s of sitesOfAsterra.slice(1)){
   const d=hypot(x-s[2],z-s[3]),target=s[0]==='asterra'?3.8:s[0]==='silent-watch'?17:s[0]==='titan-valley'?13:9.5
   h=h+(target-h)*smooth(25,10,d)
 }
 // A narrow moraine makes the far-side descent walkable; terrain starts
 // at the exact final row of the original shelf.
 const pass=gauss((x-12-9*sin(k*.028))/14)
 const descent=edge*(1-smooth(0,65,k))-5*smooth(0,65,k)
 const causeway=max(0,4-descent)*pass
 const connection=descent+causeway*smooth(0,19,k)
 return connection+(h-connection)*smooth(49,91,k)
}
