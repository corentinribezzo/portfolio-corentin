(function(){
  function load(color){
    var img=document.querySelector('.fc-'+color+' img[data-shirt]');
    if(!img) return;
    fetch('/js/tshirt-'+color+'.b64.txt?v=1797265000').then(function(r){return r.text()}).then(function(b64){
      img.src='data:image/webp;base64,'+b64.trim();
    });
  }
  ['vert','blanc','gris'].forEach(load);
})();
