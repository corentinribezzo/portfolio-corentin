(function(){
  function load(k, n){
    var img=document.querySelector('.fc-'+k+' img[data-shirt]');
    if(!img) return;
    var parts=[];
    for(var i=0;i<n;i++) parts.push(i);
    Promise.all(parts.map(function(p){
      return fetch('/js/tshirt-'+k+(n>1?'-'+p:'')+'.b64?v=1797271000').then(function(r){return r.text()});
    })).then(function(chunks){
      img.src='data:image/webp;base64,'+chunks.map(function(c){return c.trim()}).join('');
    });
  }
  // blanc is single file without -0 suffix
  (function(){
    var img=document.querySelector('.fc-blanc img[data-shirt]');
    if(!img) return;
    fetch('/js/tshirt-blanc.b64?v=1797271000').then(function(r){return r.text()}).then(function(b64){
      img.src='data:image/webp;base64,'+b64.trim();
    });
  })();
  load('vert', 3);
  load('noir', 4);
  load('gris', 4);
})();
