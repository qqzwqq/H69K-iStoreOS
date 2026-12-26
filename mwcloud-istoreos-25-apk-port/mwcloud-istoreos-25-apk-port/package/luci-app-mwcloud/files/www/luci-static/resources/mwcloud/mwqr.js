
(function(root){"use strict";var ECC=[0,10,16,26,18,24,16,18,22,22,26];var NBLK=[0,1,1,1,2,2,4,4,4,5,5];function rawModules(v){var r=(16*v+128)*v+64;if(v>=2){var na=Math.floor(v/7)+2;r-=(25*na-10)*na-55;if(v>=7)r-=36;}
return r;}
function dataCodewords(v){return Math.floor(rawModules(v)/8)-ECC[v]*NBLK[v];}
function gmul(x,y){var z=0;for(var i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x;}return z&255;}
function rsDivisor(deg){var r=[],i,j;for(i=0;i<deg-1;i++)r.push(0);r.push(1);var root=1;for(i=0;i<deg;i++){for(j=0;j<r.length;j++){r[j]=gmul(r[j],root);if(j+1<r.length)r[j]^=r[j+1];}
root=gmul(root,2);}
return r;}
function rsRemainder(data,div){var r=div.map(function(){return 0;});data.forEach(function(b){var f=b^r.shift();r.push(0);div.forEach(function(c,i){r[i]^=gmul(c,f);});});return r;}
function utf8(s){var out=[],i;s=unescape(encodeURIComponent(s));for(i=0;i<s.length;i++)out.push(s.charCodeAt(i));return out;}
function make(text,maskOverride){var bytes=utf8(text),v,bits=[],i,k;for(v=1;v<=10;v++){if(8*dataCodewords(v)>=4+(v<10?8:16)+8*bytes.length)break;}
if(v>10)throw new Error("文本过长");function put(val,n){for(var q=n-1;q>=0;q--)bits.push((val>>>q)&1);}
put(4,4);put(bytes.length,v<10?8:16);bytes.forEach(function(b){put(b,8);});var cap=8*dataCodewords(v);put(0,Math.min(4,cap-bits.length));put(0,(8-bits.length%8)%8);for(var pad=0xEC;bits.length<cap;pad^=0xEC^0x11)put(pad,8);var data=[];for(i=0;i<bits.length;i+=8){var b=0;for(k=0;k<8;k++)b=(b<<1)|bits[i+k];data.push(b);}
var nb=NBLK[v],ecl=ECC[v],raw=Math.floor(rawModules(v)/8);var shortLen=Math.floor(raw/nb)-ecl,numShort=nb-raw%nb;var blocks=[],div=rsDivisor(ecl),pos=0;for(i=0;i<nb;i++){var len=shortLen+(i<numShort?0:1);var dat=data.slice(pos,pos+len);pos+=len;var ec=rsRemainder(dat,div);if(i<numShort)dat.push(0);blocks.push(dat.concat(ec));}
var all=[];for(i=0;i<blocks[0].length;i++){for(var j=0;j<blocks.length;j++){if(i!==shortLen||j>=numShort)all.push(blocks[j][i]);}}
return build(v,all,maskOverride);}
function build(ver,codewords,maskOverride){var size=ver*4+17,mod=[],fn=[],r,i;for(r=0;r<size;r++){mod.push(new Array(size).fill(false));fn.push(new Array(size).fill(false));}
function setf(x,y,dark){mod[y][x]=dark;fn[y][x]=true;}
for(i=0;i<size;i++){setf(6,i,i%2===0);setf(i,6,i%2===0);}
function finder(cx,cy){for(var dy=-4;dy<=4;dy++)for(var dx=-4;dx<=4;dx++){var d=Math.max(Math.abs(dx),Math.abs(dy)),x=cx+dx,y=cy+dy;if(x>=0&&x<size&&y>=0&&y<size)setf(x,y,d!==2&&d!==4);}}
finder(3,3);finder(size-4,3);finder(3,size-4);var na=ver===1?0:Math.floor(ver/7)+2,ap=[];if(na>0){var step=(ver===32)?26:Math.ceil((ver*4+4)/(na*2-2))*2;ap=[6];for(i=0,r=size-7;i<na-1;i++,r-=step)ap.splice(1,0,r);}
ap.forEach(function(ay,a){ap.forEach(function(ax,b){if((a===0&&b===0)||(a===0&&b===ap.length-1)||(a===ap.length-1&&b===0))return;for(var dy=-2;dy<=2;dy++)for(var dx=-2;dx<=2;dx++)
setf(ax+dx,ay+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);});});function drawFormat(mask){var d=mask;var rem=d,q;for(q=0;q<10;q++)rem=(rem<<1)^((rem>>>9)*0x537);var bits=((d<<10)|rem)^0x5412;function gb(n){return((bits>>>n)&1)!==0;}
for(q=0;q<=5;q++)setf(8,q,gb(q));setf(8,7,gb(6));setf(8,8,gb(7));setf(7,8,gb(8));for(q=9;q<15;q++)setf(14-q,8,gb(q));for(q=0;q<8;q++)setf(size-1-q,8,gb(q));for(q=8;q<15;q++)setf(8,size-15+q,gb(q));setf(8,size-8,true);}
drawFormat(0);if(ver>=7){var rem=ver;for(i=0;i<12;i++)rem=(rem<<1)^((rem>>>11)*0x1F25);var vb=ver<<12|rem;for(i=0;i<18;i++){var bit=((vb>>>i)&1)!==0,a=size-11+i%3,b=Math.floor(i/3);setf(a,b,bit);setf(b,a,bit);}}
var k=0;for(var right=size-1;right>=1;right-=2){if(right===6)right=5;for(var vert=0;vert<size;vert++)for(var j=0;j<2;j++){var x=right-j,upward=((right+1)&2)===0,y=upward?size-1-vert:vert;if(!fn[y][x]&&k<codewords.length*8){mod[y][x]=((codewords[k>>>3]>>>(7-(k&7)))&1)!==0;k++;}}}
function applyMask(m){for(var y=0;y<size;y++)for(var x=0;x<size;x++){var inv;switch(m){case 0:inv=(x+y)%2===0;break;case 1:inv=y%2===0;break;case 2:inv=x%3===0;break;case 3:inv=(x+y)%3===0;break;case 4:inv=(Math.floor(x/3)+Math.floor(y/2))%2===0;break;case 5:inv=x*y%2+x*y%3===0;break;case 6:inv=(x*y%2+x*y%3)%2===0;break;default:inv=((x+y)%2+x*y%3)%2===0;}
if(!fn[y][x]&&inv)mod[y][x]=!mod[y][x];}}
function count(s,pat){var n=0,p=-1;while((p=s.indexOf(pat,p+1))>=0)n++;return n;}
function linePen(line){var p=0,run=1,t;for(t=1;t<line.length;t++){if(line[t]===line[t-1]){run++;if(run===5)p+=3;else if(run>5)p++;}else run=1;}
var s=line.join("");return p+(count(s,"10111010000")+count(s,"00001011101"))*40;}
function penalty(){var p=0,x,y,dark=0,col;for(y=0;y<size;y++)p+=linePen(mod[y].map(function(b){return b?1:0;}));for(x=0;x<size;x++){col=[];for(y=0;y<size;y++)col.push(mod[y][x]?1:0);p+=linePen(col);}
for(y=0;y<size-1;y++)for(x=0;x<size-1;x++){var cc=mod[y][x];if(cc===mod[y][x+1]&&cc===mod[y+1][x]&&cc===mod[y+1][x+1])p+=3;}
for(y=0;y<size;y++)for(x=0;x<size;x++)if(mod[y][x])dark++;var total=size*size,kk=Math.ceil(Math.abs(dark*20-total*10)/total)-1;return p+kk*10;}
var best=0,bestPen=Infinity;if(typeof maskOverride==="number")best=maskOverride;else for(var m=0;m<8;m++){applyMask(m);drawFormat(m);var pn=penalty();if(pn<bestPen){bestPen=pn;best=m;}
applyMask(m);}
applyMask(best);drawFormat(best);return{size:size,version:ver,mask:best,get:function(x,y){return x>=0&&y>=0&&x<size&&y<size&&mod[y][x];}};}
function svg(q,border){border=border==null?4:border;var d=[],x,y,n=q.size+border*2;for(y=0;y<q.size;y++)for(x=0;x<q.size;x++)
if(q.get(x,y))d.push("M"+(x+border)+","+(y+border)+"h1v1h-1z");return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+n+" "+n+'" shape-rendering="crispEdges">'+'<rect width="100%" height="100%" fill="#fff"/><path d="'+d.join("")+'" fill="#000"/></svg>';}
root.mwQR={make:make,svg:svg};if(typeof module!=="undefined")module.exports=root.mwQR;})(typeof window!=="undefined"?window:this);