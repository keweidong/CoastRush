const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const build=path.resolve(__dirname,'../build/web-mobile');
const root=fs.existsSync(path.join(build,'index.html'))?build:path.resolve(__dirname,'../docs');
const types={'.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.html':'text/html','.wasm':'application/wasm','.jpg':'image/jpeg','.svg':'image/svg+xml','.ico':'image/x-icon'};
function server(){
 return http.createServer((req,res)=>{
    const url=new URL(req.url,'http://localhost');
    const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});
    fs.createReadStream(file).pipe(res);
 });
}
module.exports=server;
if(require.main===module){
 const port=Number(process.argv[2]||8321);
 server().listen(port,'127.0.0.1',()=>console.log('Coast Rush  http://127.0.0.1:'+port+'   (Ctrl+C to close)'));
}
