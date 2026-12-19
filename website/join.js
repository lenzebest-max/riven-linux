const joinButton=document.getElementById('join'),parts=document.getElementById('parts'),result=document.getElementById('result');
const expectedParts=["643b55f8b4ec42517779817ca60d923e6fa0e20a983f1fb95981c7bdf6c2ebc3","525de10476a85d73ce0fdcde6aa527171f909bb78733301551ec06dad02f4428"];
if(window.showSaveFilePicker && window.isSecureContext){
  document.getElementById('localJoin').hidden=false;
  parts.onchange=()=>{
    joinButton.disabled=parts.files.length!==2;
    result.textContent=joinButton.disabled?'Select both downloaded parts.':'Ready to save the full image. Choose a new filename.';
  };
  joinButton.onclick=async()=>{
    const files=Array.from(parts.files).sort((a,b)=>a.name.localeCompare(b.name));
    if(files.some((f,i)=>!f.name.endsWith('.00'+(i+1))||f.size!==1909586944)){
      result.textContent='Choose one complete .001 file and one complete .002 file.';return;
    }
    let writer;
    joinButton.disabled=parts.disabled=true;
    try{
      const destination=await showSaveFilePicker({suggestedName:'riven-1.0.0-public-beta1+repair12-x86_64.iso'});
      if(!destination.name.toLowerCase().endsWith('.iso'))throw Error('Choose an .iso filename.');
      const whole=await hashwasm.createSHA256(),piece=await hashwasm.createSHA256();
      whole.init();
      writer=await destination.createWritable();
      let completed=0;
      for(const [i,f] of files.entries()){
        piece.init();
        for(let offset=0;offset<f.size;offset+=8388608){
          const data=new Uint8Array(await f.slice(offset,offset+8388608).arrayBuffer());
          piece.update(data);whole.update(data);await writer.write(data);
          completed+=data.length;
          result.textContent='Joining and verifying · '+Math.floor(100*completed/3819173888)+'%';
        }
        if(piece.digest()!==expectedParts[i])throw Error('Part '+(i+1)+' failed verification. Download that part again.');
      }
      if(whole.digest()!==document.getElementById('digest').textContent)throw Error('ISO verification failed.');
      await writer.close();writer=null;result.textContent='Verified and saved. The complete ISO matches the published SHA-256.';
    }catch(e){
      if(writer)await writer.abort().catch(()=>{});
      result.textContent=e.name==='AbortError'?'Save canceled.':e.message;
    }finally{joinButton.disabled=parts.disabled=false}
  }
}
