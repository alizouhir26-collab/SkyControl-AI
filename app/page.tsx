import Link from "next/link";

export default function HomePage() {
  return (
    <main className="landing">
      <header className="landing-nav">
        <div className="brand">
          <span className="brand-mark">S</span>
          <div>
            <strong>SKYCONTROL</strong>
            <span>Cabin</span>
          </div>
        </div>
        <nav className="nav">
          <a href="#produit">Produit</a>
          <a href="#ecrans">Écrans</a>
          <Link className="primary" href="/console">Ouvrir la console</Link>
        </nav>
      </header>

      <section className="hero">
        <div>
          <p className="eyebrow">Microsoft Flight Simulator 2024</p>
          <h1>La cabine qui réagit à votre façon de voler.</h1>
          <p className="lead">
            SkyControl transforme chaque rotation en vol de ligne : annonces commandant et cabine,
            passagers avec leur propre histoire, écrans de porte, carte IFE et débrief d&apos;atterrissage.
          </p>
          <div className="controls">
            <Link className="primary" href="/console">Préparer un vol</Link>
            <a className="ghost" href="/ife" target="_blank" rel="noreferrer">Voir la carte IFE</a>
          </div>
        </div>
        <aside className="hero-card" aria-label="Exemple de vol">
          <small>Vol du jour</small>
          <b>AT 810</b>
          <div className="hero-route">
            <div><span>DÉPART</span><strong>CMN</strong></div>
            <div><span>ARRIVÉE</span><strong>RAK</strong></div>
          </div>
          <div className="hero-line" />
          <div className="hero-meta">
            <span>Casablanca → Marrakech</span>
            <span>Porte B12</span>
          </div>
        </aside>
      </section>

      <div className="hero-strip">
        <article><b>12</b><span>phases de vol suivies</span></article>
        <article><b>4</b><span>langues d&apos;annonce</span></article>
        <article><b>3</b><span>écrans cabine séparés</span></article>
        <article><b>MSFS</b><span>pont SimConnect 2024</span></article>
      </div>

      <section id="produit" className="feature-grid" style={{ marginTop: 28 }}>
        <article>
          <h2>Dispatch</h2>
          <p>Compagnie, porte, retard, langues, services et import SimBrief. La préparation est mémorisée pour le vol suivant.</p>
        </article>
        <article>
          <h2>Cabine vivante</h2>
          <p>Sièges, sonnettes, groupes d&apos;embarquement et service. Le roulage, les turbulences et le toucher changent l&apos;humeur de la cabine.</p>
        </article>
        <article>
          <h2>Parler à l&apos;équipage</h2>
          <p>Écrivez ou maintenez le bouton pour parler. Le chef de cabine répond selon la phase, lance une annonce, ou refuse un service trop tôt.</p>
        </article>
        <article>
          <h2>Débrief</h2>
          <p>À l&apos;arrivée, SkyControl note le toucher, la satisfaction cabine et les moments qui ont marqué le vol.</p>
        </article>
      </section>

      <section id="ecrans" className="screens">
        <p className="eyebrow">Écrans</p>
        <h2>Trois écrans, un seul vol</h2>
        <p className="section-kicker">La porte, la carte et le téléphone suivent la même cabine.</p>
        <div className="feature-grid">
          <article>
            <h3>Porte d&apos;embarquement</h3>
            <p>Un affichage plein écran pour un téléviseur ou une tablette à côté du simulateur.</p>
            <a href="/boarding" target="_blank" rel="noreferrer">Ouvrir la porte</a>
          </article>
          <article>
            <h3>Carte IFE</h3>
            <p>Villes, cap, heure d&apos;arrivée estimée, trace du vol et ligne jour/nuit.</p>
            <a href="/ife" target="_blank" rel="noreferrer">Ouvrir la carte</a>
          </article>
          <article>
            <h3>Compagnon mobile</h3>
            <p>Phase, satisfaction, prochaine annonce et carte, lisibles sur un téléphone pendant le vol.</p>
            <a href="/companion" target="_blank" rel="noreferrer">Ouvrir le compagnon</a>
          </article>
        </div>
      </section>
    </main>
  );
}
