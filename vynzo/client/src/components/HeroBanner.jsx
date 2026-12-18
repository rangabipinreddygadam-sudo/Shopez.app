import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

function HeroBanner() {
  const [active, setActive] = useState(0);
  const [slides, setSlides] = useState([]);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    api.get('/banners')
      .then(({ data }) => {
        if (mounted) setSlides(data.banners || []);
      })
      .catch(() => {
        if (mounted) setSlides([]);
      });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (slides.length < 2 || paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % slides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [slides.length, paused]);

  const move = (direction) => {
    setActive((current) => (current + direction + slides.length) % slides.length);
  };

  const openSlide = (slide) => {
    if (slide.linkUrl) navigate(slide.linkUrl);
    else if (slide.categorySlug) navigate(`/category/${slide.categorySlug}`);
    else navigate('/products');
  };

  const handleTouchEnd = (event) => {
    if (touchStartX.current === null) return;
    const distance = event.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(distance) > 48) move(distance > 0 ? -1 : 1);
    touchStartX.current = null;
  };

  if (!slides.length) return null;

  return (
    <section className="hero-banner" aria-label="Featured VYNZO offers">
      <div className="container">
        <div
          className="hero-banner__frame"
          role="region"
          aria-roledescription="carousel"
          onTouchStart={(event) => { touchStartX.current = event.touches[0].clientX; }}
          onTouchEnd={handleTouchEnd}
        >
          <div className="hero-banner__track" style={{ transform: `translateX(-${active * 100}%)` }}>
            {slides.map((slide, index) => (
              <article className="hero-banner__slide" key={slide._id || `${slide.title}-${index}`} aria-hidden={index !== active}>
                <img src={slide.image} alt="" />
                <div className="hero-banner__shade" />
                <div className="hero-banner__copy">
                  <small>FEATURED OFFER <span>·</span> VYNZO</small>
                  <h1>{slide.title}</h1>
                  <p>{slide.subtitle}</p>
                  <button type="button" onClick={() => openSlide(slide)} tabIndex={index === active ? 0 : -1}>
                    Explore offers <ArrowRight size={17} />
                  </button>
                </div>
              </article>
            ))}
          </div>
          {slides.length > 1 && <>
            <button className="hero-control hero-control--prev" type="button" onClick={() => move(-1)} aria-label="Previous offer">
              <ChevronLeft size={22} />
            </button>
            <button className="hero-control hero-control--next" type="button" onClick={() => move(1)} aria-label="Next offer">
              <ChevronRight size={22} />
            </button>
            <button
              className="hero-control hero-control--pause"
              type="button"
              onClick={() => setPaused((value) => !value)}
              aria-label={paused ? 'Resume offer slides' : 'Pause offer slides'}
              aria-pressed={paused}
            >
              {paused ? <Play size={15} /> : <Pause size={15} />}
            </button>
            <div className="hero-dots" aria-label="Choose an offer">
              {slides.map((slide, index) => (
                <button
                  key={slide._id || `${slide.title}-${index}`}
                  type="button"
                  className={index === active ? 'is-active' : ''}
                  onClick={() => setActive(index)}
                  aria-label={`Show offer ${index + 1}`}
                  aria-current={index === active ? 'true' : undefined}
                />
              ))}
            </div>
          </>}
        </div>
      </div>
    </section>
  );
}

export default HeroBanner;
