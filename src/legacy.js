const archived=[
 {key:'compact',label:'Compact',name:'Compact 850',span:850,chord:180,length:610,width:60,height:80,mass:510,
  note:'A small foam trainer with a spruce spar and one central aileron servo. Two more servos operate the elevator and rudder.',
  electronics:{fast:1,smallESC:1,prop8:2,pack1:1,servo:3,wires:1},materials:{board:2,pine:1,ply:1,hinges:1,glue:1,wheels:1},radio:'compactRadio'},
 {key:'classic',label:'Standard',name:'Standard 1000',span:1000,chord:230,length:711,width:65,height:100,mass:780,
  note:'A one-metre foam trainer with carbon reinforcement. Use a servo on each aileron and one each for the elevator and rudder.',
  electronics:{slow:1,medESC:1,prop10:2,pack2:1,servo:4,wires:1,splitter:1},materials:{board:3,tube:1,ply:1,hinges:1,glue:1,wheels:1},radio:'compactRadio'},
 {key:'wide',label:'Large',name:'Large 1200',span:1200,chord:240,length:870,width:75,height:110,mass:990,
  note:'A two-panel foam wing with a reinforced center joint. The allowance covers metal-gear servos, larger wheels and a programmable radio.',
  electronics:{slow:1,largeESC:1,prop10:2,pack2:1,metal:4,wires:1,splitter:1},materials:{board:4,tube:1,joiner:1,ply:1,hinges:1,glue:1,gear:1},radio:'radio'}
];

export const legacyPlan=key=>archived.find(p=>p.key===key);
