// Shared behaviour: copy buttons on terminal blocks. Falls back to selecting the text when the clipboard is blocked.
(function(){
  document.querySelectorAll('.copy').forEach(function(btn){
    btn.addEventListener('click',function(){
      var text=btn.getAttribute('data-copy');
      var done=function(){flash(btn,'Copied')};
      try{
        navigator.clipboard.writeText(text).then(done,function(){selectPre(btn)});
      }catch(e){selectPre(btn)}
    });
  });
  function selectPre(btn){
    var pre=btn.closest('.term').querySelector('pre');
    var r=document.createRange();r.selectNodeContents(pre);
    var s=window.getSelection();s.removeAllRanges();s.addRange(r);
    flash(btn,'Selected');
  }
  function flash(btn,label){
    btn.textContent=label;
    setTimeout(function(){btn.textContent='Copy'},1600);
  }
})();

// Scroll areas: mark which side hides content (drives the edge fade in site.css), and while
// an area overflows make it reachable by keyboard with a name. Illustrations inside .mock are skipped.
(function(){
  var SEL='.chips, pre.out, .term pre, .tbl, .top nav';
  var areas=[].filter.call(document.querySelectorAll(SEL),function(el){return !el.closest('.mock')});
  if(!areas.length) return;

  function text(el){return el?el.textContent.replace(/\s+/g,' ').trim():''}
  function name(el){
    if(el.dataset.scrollLabel) return el.dataset.scrollLabel;
    if(el.matches('pre.out')){var h=el.closest('article');h=h&&(h.querySelector('h2 a')||h.querySelector('h2'));return 'Example '+(text(h)||'output')+' report'}
    if(el.matches('.term pre')){
      var term=el.closest('.term'),label=text(term.querySelector('.term-h span'));
      var way=el.closest('.way'),h3=way&&text(way.querySelector('h3'));
      var lines=el.textContent.trim().split('\n').length;
      return (h3?h3+': ':'')+label+(lines>1?' commands':' command');
    }
    var sec=el.closest('section'),m=sec&&sec.querySelector('.margin');
    return text(m)||'Table';
  }
  // .chips is a named group of buttons and the nav is a landmark of links: they scroll, but get no region role
  function focusable(el){return el.matches('pre.out, .term pre, .tbl')}

  function measure(el){
    var max=el.scrollWidth-el.clientWidth;
    var state='none';
    if(max>1){
      var x=Math.abs(el.scrollLeft); // negative in RTL
      var s=x>1, e=x<max-1;
      state=s&&e?'both':s?'start':e?'end':'none';
    }
    if(el.dataset.overflow!==state) el.dataset.overflow=state;
    if(!focusable(el)) return;
    var over=max>1;
    if(over&&!el.hasAttribute('data-scroll-region')){
      el.setAttribute('data-scroll-region','');
      el.tabIndex=0;el.setAttribute('role','region');el.setAttribute('aria-label',name(el));
    }else if(!over&&el.hasAttribute('data-scroll-region')){
      el.removeAttribute('data-scroll-region');
      el.removeAttribute('tabindex');el.removeAttribute('role');el.removeAttribute('aria-label');
    }
  }
  function all(){areas.forEach(measure)}

  areas.forEach(function(el){
    var queued=false;
    ['wheel','touchstart','keydown','pointerdown'].forEach(function(t){
      el.addEventListener(t,function(){el.__userScrolled=true},{passive:true});
    });
    el.addEventListener('scroll',function(){
      if(queued) return;queued=true;
      requestAnimationFrame(function(){queued=false;measure(el)});
    },{passive:true});
  });
  if('ResizeObserver' in window){
    // watching the first child too catches content-width changes (font swap, filtered rows)
    var ro=new ResizeObserver(function(entries){
      entries.forEach(function(en){
        var a=en.target.__scrollArea||en.target;measure(a);
        // late width changes (web fonts) can push the current page link back out of view
        if(a.matches('.top nav')&&!a.__userScrolled&&window.revealInline) revealCurrent();
      });
    });
    areas.forEach(function(el){
      ro.observe(el);
      var c=el.firstElementChild;if(c){c.__scrollArea=el;ro.observe(c)}
    });
  }else{window.addEventListener('resize',all)}
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(all);
  all();

  // Bring an element into view inside its horizontal scroller only; never moves the page.
  function revealInline(el,box){
    box=box||el.parentElement;if(!el||!box) return;
    var r=el.getBoundingClientRect(),b=box.getBoundingClientRect(),pad=28; // fade width + a little air
    if(r.left<b.left+pad) box.scrollLeft-=(b.left+pad)-r.left;
    else if(r.right>b.right-pad) box.scrollLeft+=r.right-(b.right-pad);
    measure(box);
  }
  window.revealInline=revealInline;
  // reveal the current page link and the pressed chip; again once web fonts have changed the widths
  function revealCurrent(){
    var nav=document.querySelector('.top nav'),cur=nav&&nav.querySelector('[aria-current="page"]');
    if(cur) revealInline(cur,nav);
    var pressed=document.querySelector('.chips [aria-pressed="true"]');
    if(pressed) revealInline(pressed);
  }
  revealCurrent();
  window.addEventListener('load',function(){
    revealCurrent();
    if(document.fonts&&document.fonts.ready) document.fonts.ready.then(revealCurrent);
  });
})();
