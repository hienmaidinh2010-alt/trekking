export async function attach(form:HTMLFormElement,text:string,max:number){
 const data=new FormData(form);
 const link=String(data.get("attachmentLink")||"").trim();
 if(link){
  if(!/^https:\/\/[^\s]+$/i.test(link)||!new URL(link).hostname)throw Error("Dùng liên kết https:// hợp lệ.");
  text+="\n"+link;
 }
 const file=data.get("attachment");
 if(file instanceof File&&file.name){
  if(file.type==="text/plain"&&file.size<=900){
   text+="\n"+file.name.replace(/[^\p{L}\d._ -]/gu,"_")+"\ndata:text/plain;base64,"+btoa(String.fromCharCode(...new Uint8Array(await file.arrayBuffer())));
  }else if(/^image\/(jpeg|png|webp)$/.test(file.type)&&file.size<=8000000){
   const img=await createImageBitmap(file);
   try{
    const canvas=document.createElement("canvas");
    for(const size of [480,320,240,180,140,110,84,64]){
     const scale=Math.min(1,size/Math.max(img.width,img.height));
     canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
     canvas.getContext("2d")!.drawImage(img,0,0,canvas.width,canvas.height);
     const src=canvas.toDataURL("image/webp",.48);
     if(src.startsWith("data:image/webp;")&&text.length+1+src.length<=max)return text+"\n"+src;
    }
   }finally{img.close()}
   throw Error("Không đủ chỗ cho ảnh. Rút ngắn lời nhắn hoặc dán liên kết.");
  }else throw Error("Chọn JPG, PNG, WebP đến 8 MB, TXT đến 900 byte hoặc dùng liên kết.");
 }
 if(text.length>max)throw Error("Nội dung và tệp vượt giới hạn "+max+" ký tự. Hãy dùng liên kết ngắn hơn.");
 return text.trim();
}
export function Attach({chat=false}:{chat?:boolean}){
 return <details className="costBox"><summary>＋ Ảnh, liên kết{chat?" hoặc tệp":""}</summary>
 <label>Liên kết chia sẻ<input name="attachmentLink" type="url" placeholder="https://…"/></label>
 <label>Ảnh JPG, PNG, WebP{chat?" hoặc tệp TXT":""}<input type="file" name="attachment" accept={"image/jpeg,image/png,image/webp"+(chat?",text/plain":"")}/></label>
 <p>Ảnh đến 8 MB sẽ được nén thành ảnh nhỏ. {chat?"TXT tối đa 900 byte. ":""}Với PDF hoặc ảnh gốc, dán liên kết đã cấp quyền xem.</p></details>
}
export function Shared({body}:{body:string}){
 return <span className="sharedTT">{body.split(/(https:\/\/[^\s]+|data:(?:image\/webp|text\/plain);base64,[a-zA-Z0-9+/]+=*)/g).map((s,i)=>i%2===0?s:s.startsWith("data:image")?<img key={i} alt="Ảnh đính kèm" loading="lazy" src={s}/>:s.startsWith("data:text")?<a key={i} download="trek.txt" href={s}>Tải tệp TXT ↓</a>:<a key={i} href={s} target="_blank" rel="noreferrer ugc">{s} ↗</a>)}</span>
}