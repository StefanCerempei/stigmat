import React from 'react';
import { Link } from 'react-router-dom';
import Carousel from '../components/Carousel';
import Flipbook from '../components/Flipbook';
import { usePage } from '../hooks/usePage';

const photos = ['poza4.jpg', 'poza6.jpg', 'poza2.jpg', 'poza 1.png', 'poza3.jpg', 'poza5.jpg'];

export default function HomePage() {
  usePage('page-home', 'STIGMAT – Poezii, Cărți & Artă Contemporană Online');
  return (
    <>
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-title-container">
          <a
            href="#rasfoieste"
            className="order-button"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById('rasfoieste')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            RĂSFOIEȘTE CARTEA
          </a>
          <h1 className="hero-title">STIGMAT</h1>
          <div className="hero-overlay1"><img src="/coperta3.png" alt="Coperta cartii" className="coperta" /></div>
          <div className="hero-overlay">
            Acest volum de poezii a fost, mai degrabă, un vis decât o conștientizare a propriilor mele capacități. Fiecare
            vers din carte ocupă un loc aparte în sufletul meu. Sper ca aceste poezii să îți trezească orice fel de emoții,
            pentru că, până la urmă, asta face poezia - atinge.
          </div>
        </div>
        <div className="hero-image"></div>
      </section>

      {/* Carousel Section */}
      <Carousel photos={photos} />

      {/* Răsfoiește cartea (Heyzine) + comanda */}
      <section id="rasfoieste" className="flipbook-section">
        <Flipbook url="https://heyzine.com/flip-book/066cd3b23b.html" />
        <div className="flipbook-actions">
          <Link to="/comanda" className="flipbook-order-button">COMANDĂ CARTEA</Link>
        </div>
      </section>

      {/* Author Section */}
      <section className="section1">
        <div className="author-section">
          <div className="author-image">
            <img src="/poza.JPEG" alt="Autorul cărții" />
          </div>
          <div className="author-text">
            <p>Mă numesc Adelina Lungu și am 18 ani. M-am născut în orașul Rîșcani, Republica Moldova.</p>
            <p>Stigmat este volumul meu de debut. Am scris fiecare vers fără intenția de a-l face public vreodată, așa că aceste texte sunt mai mult decât simple cuvinte - sunt urme.</p>
            <p>Poate nu sunt o scriitoare înrăită, dar cu siguranță port în mine ceva din farmecul unui poet. Aș vrea ca fiecare poezie din această carte să atingă ceva în tine. Dacă se întâmplă asta, atunci poate chiar am reușit să scriu poezie.</p>
          </div>
        </div>
      </section>

      {/* Poem Section */}
      <section className="section">
        <div className="poem-section">
          <div className="poem">
            <p className="poem-line">nu ți-am promis să-ți scriu dedicații de iubire</p>
            <p className="poem-line">nici romane întregi despre tine n-am să scriu</p>
            <p className="poem-line">îți las această poezie - amintire</p>
            <p className="poem-line">bărbat cu ochi de tăciune și păr cenușiu</p>
            <br />
            <p className="poem-signature">Stigmat, Lungu Adelina</p>
          </div>
          <div className="poem-image">
            <img src="/iris12.png" alt="poezie imagine" />
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <p className="copyright">&copy; 2025 Adelina Lungu. Toate drepturile rezervate.</p>
      </footer>
    </>
  );
}
