export const B={AIR:0,GRASS:1,DIRT:2,STONE:3,COBBLE:4,SAND:5,LOG:6,PLANK:7,LEAF:8,GLASS:9,BRICK:10,
  WATER:11,BEDROCK:12,GLOW:13,COAL_ORE:14,IRON_ORE:15,DIAMOND_ORE:16,SNOW:17,POPPY:18,DANDELION:19,TALLGRASS:20,
  CRAFT:21,FURNACE:22,CHEST:23,STONE_BRICK:24};

export const BLOCKS=[];
function def(id,name,o={}){BLOCKS[id]=Object.assign({id,name,solid:true,opaque:true,cutout:false,flora:false,
  hardness:1,tool:null,tier:0,drop:id,container:null},o)}
def(0,'Воздух',{solid:false,opaque:false,hardness:0});
def(1,'Трава',{hardness:.5,tool:'shovel',drop:B.DIRT});
def(2,'Земля',{hardness:.45,tool:'shovel'});
def(3,'Камень',{hardness:1.7,tool:'pickaxe',tier:1,drop:B.COBBLE});
def(4,'Булыжник',{hardness:1.8,tool:'pickaxe',tier:1});
def(5,'Песок',{hardness:.4,tool:'shovel'});
def(6,'Бревно',{hardness:1.1,tool:'axe'});
def(7,'Доски',{hardness:1,tool:'axe'});
def(8,'Листва',{hardness:.25,opaque:false,cutout:true});
def(9,'Стекло',{hardness:.35,opaque:false,cutout:true});
def(10,'Кирпичи',{hardness:2,tool:'pickaxe',tier:1});
def(11,'Вода',{solid:false,opaque:false,hardness:Infinity});
def(12,'Бедрок',{hardness:Infinity});
def(13,'Светокамень',{hardness:.6,glow:true});
def(14,'Угольная руда',{hardness:2.2,tool:'pickaxe',tier:1,drop:101});
def(15,'Железная руда',{hardness:2.6,tool:'pickaxe',tier:2});
def(16,'Алмазная руда',{hardness:3.2,tool:'pickaxe',tier:3,drop:103});
def(17,'Снежная трава',{hardness:.4,tool:'shovel',drop:B.DIRT});
def(18,'Мак',{hardness:.05,solid:false,opaque:false,cutout:true,flora:true});
def(19,'Одуванчик',{hardness:.05,solid:false,opaque:false,cutout:true,flora:true});
def(20,'Высокая трава',{hardness:.05,solid:false,opaque:false,cutout:true,flora:true});
def(21,'Верстак',{hardness:1.2,tool:'axe',container:'craft'});
def(22,'Печь',{hardness:2.2,tool:'pickaxe',tier:1,container:'furnace'});
def(23,'Сундук',{hardness:1.2,tool:'axe',container:'chest'});
def(24,'Каменные кирпичи',{hardness:2,tool:'pickaxe',tier:1});

export const SOLID=[],OPAQUE=[],CUTOUT=[],FLORA=[],GLOWB=[];
for(let i=0;i<32;i++){const b=BLOCKS[i];SOLID[i]=!!(b&&b.solid);OPAQUE[i]=!!(b&&b.opaque);CUTOUT[i]=!!(b&&b.cutout);FLORA[i]=!!(b&&b.flora);GLOWB[i]=!!(b&&b.glow)}
export const isBlock=id=>id>0&&id<32&&!!BLOCKS[id];
export const blockName=id=>BLOCKS[id]?BLOCKS[id].name:'—';
export const PLACEABLE=new Set(BLOCKS.filter(b=>b&&b.id!==0&&b.id!==B.WATER&&b.id!==B.BEDROCK).map(b=>b.id));
export function containerOf(id){return BLOCKS[id]?.container||null}
