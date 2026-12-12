import { createPalette } from '../core/palette.js';

const ramp=(a,b,c,edge='#262532',shade='#25242f')=>[a,b,c,edge,shade];
export const palette=createPalette({
  mare:ramp('#948a89','#777679','#575761','#45444c','#393943'),
  dust:ramp('#b4a49a','#998f8d','#69676f','#514c56','#48434d'),
  ash:ramp('#a89b96','#817c7f','#595861','#47434b','#3e3b44'),
  tuff:ramp('#b99f93','#9d8b83','#6a6162','#51474d','#443c46'),
  basalt:ramp('#78757a','#5b5e65','#3c404c','#302f39','#2c2c38'),
  strata:ramp('#a59b93','#898189','#5c5865','#48434e','#3f3b49'),
  shale:ramp('#d4b8a2','#ab9791','#776b70','#59505b','#443f4a'),
  farrock:ramp('#a79a94','#8a8387','#666675','#514f5b','#494854'),
  steel:ramp('#9eaaa8','#738080','#49535a','#353944','#333842'),
  iron:ramp('#818d8d','#5b696d','#3a434e','#292e38','#282c37'),
  gun:ramp('#607279','#46535c','#2e3641','#242832','#232630'),
  black:ramp('#424a54','#303740','#212630','#1c1e28','#1f212a'),
  panel:ramp('#cdbbaa','#a2988e','#746f70','#4f4c53','#4b4851'),
  ivory:ramp('#dfd3b9','#b8ad9c','#817e7a','#58535a','#525056'),
  pale:ramp('#eee1c2','#cdbdae','#938c88','#655a5c','#67606a'),
  repair:ramp('#a8b8ae','#879a93','#586b69','#3e4b50','#3c4750'),
  rubber:ramp('#655c5c','#4a4348','#312e38','#24232b','#28262e'),
  copper:ramp('#ca8663','#a96f54','#795042','#513b39','#503d3d'),
  coil:ramp('#e0a47a','#bb7857','#8b5645','#5d423e','#59413f'),
  oxide:ramp('#a27868','#8c645a','#64494a','#4a373e','#49383f'),
  orange:ramp('#e3a465','#be8457','#895e4d','#59443e','#60493e'),
  pane:ramp('#65888d','#486771','#354551','#29313f','#2b333f'),
  cyan:ramp('#a6e8d7','#75c6bd','#468e95','#30515b','#3c5b62'),
  lamp:ramp('#ffe4a5','#eac58c','#a98b69'),
  leaf:ramp('#a1b68d','#7c9b80','#536d61','#3d4b49','#3c4b49'),
  wilt:ramp('#c6be8c','#a69d78','#737960')
});
export const {M,MAT_NAMES,LUT_N,lutTexture,rampHex}=palette;
