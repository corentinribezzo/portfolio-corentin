(function(){
  ['vert','blanc','noir','gris'].forEach(function(k){
    var img=document.querySelector('.fc-'+k+' img[data-shirt]');
    if(!img) return;
    fetch('/js/tshirt-'+k+'.b64?v=1797270000').then(function(r){return r.text()}).then(function(b64){
      img.src='data:image/webp;base64,'+b64.trim();
    });
  });
})();
