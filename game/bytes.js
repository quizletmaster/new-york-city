// Model files travel as base64 text (made by build.sh), because the page's host only serves .bin files as downloads.
const T=new Uint8Array(256);'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'.split('').forEach((c,i)=>T[c.charCodeAt(0)]=i);
export async function bytes(url){const r=await fetch(url+'.txt');if(!r.ok)throw new Error(url);const s=new Uint8Array(await r.arrayBuffer());let n=s.length;while(n&&(s[n-1]===61||s[n-1]<33))n--;const o=new Uint8Array(n*3>>2);
  for(let i=0,j=0;i<n;i+=4){const v=T[s[i]]<<18|T[s[i+1]]<<12|(i+2<n?T[s[i+2]]<<6:0)|(i+3<n?T[s[i+3]]:0);o[j++]=v>>16;if(j<o.length)o[j++]=v>>8&255;if(j<o.length)o[j++]=v&255}return o.buffer}
