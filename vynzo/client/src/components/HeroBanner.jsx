import { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

function HeroBanner() {
  const [active, setActive] = useState(0);
  const [slides, setSlides] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/banners').then(({ data }) => setSlides(data.banners || [])).catch(() => setSlides([]));
  }, []);

  useEffect(() => {
    if (slides.length < 2) return undefined;
    const timer = window.setInterval(() => setActive((current) => (current + 1) % slides.length), 6000);
    return () => window.clearInterval(timer);
  }, [slides]);

  const move = (direction) => {
    setActive((current) => (current + direction + slides.length) % slides.length);
  };

  if (!slides.length) return null;
  const slide = slides[active] || slides[0];

  const openSlide = () => {
    if (slide.linkUrl) navigate(slide.linkUrl);
    else if (slide.categorySlug) navigate(`/category/${slide.categorySlug}`);
    else navigate('/products');
  };
  return (
    <section className="hero-banner" aria-roledescription="carousel">
      <div className="container">
        <div className="hero-banner__frame">
          {slides.map((item, index) => (
            <img key={item._id} className={index === active ? 'is-active' : ''} src={item.image} alt={item.title} />
          ))}
          <div className="hero-banner__shade" />
          <div className="hero-banner__copy" key={slide.title}>
            <small>VYNZO SPECIAL</small>
            <h1>{slide.title}</h1>
            <p>{slide.subtitle}</p>
            <button type="button" onClick={openSlide}>Shop now <ArrowRight size={17} /></button>
          </div>
          <button className="hero-control hero-control--prev" type="button" onClick={() => move(-1)} aria-label="Previous banner">
            <ChevronLeft size={22} />
          </button>
          <button className="hero-control hero-control--next" type="button" onClick={() => move(1)} aria-label="Next banner">
            <ChevronRight size={22} />
          </button>
          <div className="hero-dots">
            {slides.map((item, index) => (
              <button key={item._id} type="button" className={index === active ? 'is-active' : ''} onClick={() => setActive(index)} aria-label={`Show banner ${index + 1}`} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default HeroBanner;
