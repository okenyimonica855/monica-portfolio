document.addEventListener('DOMContentLoaded',()=>{
  document.documentElement.classList.add('js');

  const nav=document.querySelector('.topbar');
  const menu=document.querySelector('.menu');
  if(menu&&nav){
    menu.addEventListener('click',()=>{
      const open=nav.classList.toggle('open');
      menu.setAttribute('aria-expanded',String(open));
      menu.setAttribute('aria-label',open?'Close navigation':'Toggle navigation');
      menu.textContent=open?'×':'☰';
    });
    nav.querySelectorAll('nav a').forEach(link=>link.addEventListener('click',()=>{
      nav.classList.remove('open');
      menu.setAttribute('aria-expanded','false');
      menu.setAttribute('aria-label','Toggle navigation');
      menu.textContent='☰';
    }));
  }

  const currentPage=location.pathname.split('/').pop()||'index.html';
  document.querySelectorAll('nav a').forEach(link=>{
    if(link.getAttribute('href')===currentPage)link.classList.add('active');
  });

  const revealObserver=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        entry.target.classList.add('show');
        revealObserver.unobserve(entry.target);
      }
    });
  },{threshold:.12});
  document.querySelectorAll('.reveal').forEach(el=>{
    const siblings=[...el.parentElement.children].filter(child=>child.classList.contains('reveal'));
    el.style.setProperty('--d',Math.max(0,siblings.indexOf(el))*.08+'s');
    revealObserver.observe(el);
  });

  document.querySelectorAll('[data-count]').forEach(el=>{
    const target=Number(el.dataset.count);
    if(!Number.isFinite(target))return;
    let finished=false;
    const observer=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(entry.isIntersecting&&!finished){
          finished=true;
          const start=performance.now(),duration=900;
          const tick=now=>{
            const progress=Math.min((now-start)/duration,1);
            const eased=1-Math.pow(1-progress,3);
            el.textContent=Math.round(target*eased);
            if(progress<1)requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
          observer.disconnect();
        }
      });
    },{threshold:.55});
    observer.observe(el);
  });

  const progress=document.createElement('div');
  progress.className='progress';
  document.body.appendChild(progress);
  const onScroll=()=>{
    const root=document.documentElement;
    const max=root.scrollHeight-root.clientHeight;
    progress.style.transform='scaleX('+(max>0?root.scrollTop/max:0)+')';
    if(nav)nav.classList.toggle('scrolled',root.scrollTop>28);
  };
  window.addEventListener('scroll',onScroll,{passive:true});
  onScroll();

  document.querySelectorAll('.project-card').forEach(card=>{
    card.addEventListener('pointermove',event=>{
      const rect=card.getBoundingClientRect();
      card.style.setProperty('--mx',(event.clientX-rect.left)+'px');
      card.style.setProperty('--my',(event.clientY-rect.top)+'px');
    });
  });

  const form=document.querySelector('#contactForm');
  const status=document.querySelector('#formStatus');
  if(form){
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      if(status)status.textContent='Sending…';
      try{
        const response=await fetch(form.action,{
          method:'POST',
          body:new FormData(form),
          headers:{'Accept':'application/json'}
        });
        if(!response.ok)throw new Error('Submission failed');
        form.reset();
        if(status)status.textContent='Sent — thank you. I’ll get back to you soon.';
      }catch(error){
        if(status)status.textContent='The form could not send right now. Please email me directly instead.';
      }
    });
  }

  // Portfolio analytics: activated after the owner adds a GA4 Measurement ID.
  const GA4_MEASUREMENT_ID = 'G-9LBHKLBF66';
  const GA4_CONSENT_KEY = 'monicaPortfolioAnalyticsConsent';
  let analyticsAllowed = false;

  function loadGoogleAnalytics(){
    if (!/^G-[A-Z0-9]{6,}$/.test(GA4_MEASUREMENT_ID) || window.__monicaGaLoaded) return;
    window.__monicaGaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function(){window.dataLayer.push(arguments);};
    window.gtag('js', new Date());
    window.gtag('config', GA4_MEASUREMENT_ID);
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA4_MEASUREMENT_ID);
    document.head.appendChild(tag);
  }

  function portfolioAnalyticsEvent(name, params){
    if (analyticsAllowed && typeof window.gtag === 'function') {
      window.gtag('event', name, params || {});
    }
  }

  function showAnalyticsConsent(){
    if (!/^G-[A-Z0-9]{6,}$/.test(GA4_MEASUREMENT_ID)) return;
    let savedChoice = null;
    try { savedChoice = localStorage.getItem(GA4_CONSENT_KEY); } catch(error) {}
    if (savedChoice === 'granted') {
      analyticsAllowed = true;
      loadGoogleAnalytics();
      return;
    }
    if (savedChoice === 'denied') return;

    const banner = document.createElement('aside');
    banner.className = 'analytics-consent-banner';
    banner.setAttribute('aria-label','Analytics preferences');
    banner.innerHTML = '<strong>Analytics preferences</strong><p>I use Google Analytics to understand how visitors explore this portfolio, including which projects and videos are viewed. You can allow or decline analytics.</p><div class="analytics-consent-actions"><button type="button" data-analytics-choice="granted">Allow analytics</button><button type="button" data-analytics-choice="denied">Not now</button></div>';
    banner.addEventListener('click',event=>{
      const button = event.target.closest('[data-analytics-choice]');
      if (!button) return;
      const choice = button.dataset.analyticsChoice;
      try { localStorage.setItem(GA4_CONSENT_KEY,choice); } catch(error) {}
      banner.remove();
      if (choice === 'granted') {
        analyticsAllowed = true;
        loadGoogleAnalytics();
      }
    });
    document.body.appendChild(banner);
  }

  showAnalyticsConsent();

  document.querySelectorAll('video[data-portfolio-video]').forEach(video=>{
    const type = video.dataset.portfolioVideo;
    const title = video.dataset.gaTitle || document.title;
    let started = false;
    let previewEngaged = false;
    const milestones = new Set();

    video.addEventListener('playing',()=>{
      if (!started) {
        started = true;
        portfolioAnalyticsEvent(type === 'preview' ? 'portfolio_video_preview_start' : 'portfolio_video_start',{
          video_title:title,
          video_type:type
        });
      }
    });

    video.addEventListener('timeupdate',()=>{
      if (!Number.isFinite(video.duration) || video.duration <= 0) return;
      if (type === 'preview' && !previewEngaged && video.currentTime >= 5) {
        previewEngaged = true;
        portfolioAnalyticsEvent('portfolio_video_preview_engaged',{video_title:title,seconds_watched:5});
      }
      const percent = Math.floor((video.currentTime / video.duration) * 100);
      [25,50,75,90].forEach(mark=>{
        if (percent >= mark && !milestones.has(mark)) {
          milestones.add(mark);
          portfolioAnalyticsEvent(type === 'preview' ? 'portfolio_video_preview_' + mark + '_percent' : 'portfolio_video_' + mark + '_percent',{
            video_title:title,
            percent_complete:mark,
            video_duration_seconds:Math.round(video.duration)
          });
        }
      });
    });

    video.addEventListener('ended',()=>{
      portfolioAnalyticsEvent(type === 'preview' ? 'portfolio_video_preview_complete' : 'portfolio_video_complete',{
        video_title:title,
        video_duration_seconds:Number.isFinite(video.duration) ? Math.round(video.duration) : undefined
      });
    });
  });

  document.querySelectorAll('[data-ga-walkthrough-link]').forEach(link=>{
    link.addEventListener('click',()=>{
      portfolioAnalyticsEvent('portfolio_walkthrough_open',{link_url:link.href});
    });
  });

  // Video previews are click-to-play with sound; nothing starts automatically.


  // Mobile portfolio: app-style wayfinding on interior pages.
  const mobilePageLabels = {
    'about.html':'About','experience.html':'Experience','skills.html':'Skills',
    'work.html':'My Work','contact.html':'Contact','nubian-skin.html':'Nubian Skin',
    'nova-health.html':'Nova Health','onboarding-walkthrough.html':'Customer Onboarding'
  };
  if (!document.body.classList.contains('home-page')) {
    const interiorHeader = document.querySelector('.topbar');
    const mobilePageName = mobilePageLabels[currentPage] || 'Portfolio';
    if (interiorHeader && !interiorHeader.querySelector('.mobile-app-subheader')) {
      const mobileSubheader = document.createElement('div');
      mobileSubheader.className = 'mobile-app-subheader';
      mobileSubheader.innerHTML = '<a class="mobile-app-back" href="index.html" aria-label="Back to portfolio home screen"><span aria-hidden="true">‹</span><span>Home screen</span></a><span class="mobile-app-page-title">' + mobilePageName + '</span>';
      interiorHeader.appendChild(mobileSubheader);
    }
  }

});