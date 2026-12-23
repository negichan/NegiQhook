'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const {fileURLToPath}=require('url');
const {ImageSource}=require('./image-source');
const MAX_FILE_BYTES=64*1024*1024;
function validFileName(name){if(!name)return '';if(/[\\/:*?"<>|\x00-\x1f]/.test(name)||/[. ]$/.test(name)||/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name))throw new Error('invalid file name');return name;}
class FileSource extends ImageSource {
 constructor(options={}){super({...options,maxBytes:options.maxBytes||MAX_FILE_BYTES});}
 async resolve(raw,{unlimitedLocal=false}={}){if(unlimitedLocal){const ref=String(raw||'').trim();if(!/^(?:https?:|base64:|data:|\/download\?)/i.test(ref)){const local=path.resolve(/^file:/i.test(ref)?fileURLToPath(ref):ref);const stat=await fs.promises.stat(local);if(!stat.isFile()||!stat.size)throw new Error('local file must be a non-empty regular file');const h=await fs.promises.open(local,'r');try{if(!(await h.read(Buffer.alloc(1),0,1,0)).bytesRead)throw new Error('local file is not readable');}finally{await h.close();}return local;}}let file;if(/^data:/i.test(String(raw))){const match=/^data:[^,]*;base64,([a-z0-9+/=\s]+)$/i.exec(raw);if(!match)throw new Error('file data URL must be base64');if(match[1].replace(/\s/g,'').length>Math.ceil(this.maxBytes/3)*4+8)throw new Error('file exceeds 64 MB limit');file=this._save(Buffer.from(match[1],'base64'));}else file=await super.resolve(raw);const stat=fs.statSync(file);if(!stat.isFile())throw new Error('file source is not a regular file');if(stat.size>this.maxBytes)throw new Error('file exceeds 64 MB limit');return path.resolve(file);}
 _save(buffer){if(buffer.length>this.maxBytes)throw new Error('file exceeds 64 MB limit');fs.mkdirSync(this.cacheDir,{recursive:true});const file=path.join(this.cacheDir,crypto.createHash('sha256').update(buffer).digest('hex')+'.bin');if(!fs.existsSync(file))fs.writeFileSync(file,buffer);return file;}
}
module.exports={FileSource,MAX_FILE_BYTES,validFileName};
