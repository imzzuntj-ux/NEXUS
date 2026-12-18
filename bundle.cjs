const fs=require('node:fs')
const read=name=>fs.readFileSync(__dirname+'/'+name,'utf8')
let page=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
for(const file of ['sim.js','art.js','game.js']){
 page=page.replace('<script src="'+file+'"></script>',()=>'<script>\n'+read(file)+'\n</script>')
}
fs.writeFileSync(__dirname+'/NEXUS.html',page)
