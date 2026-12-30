import Link from "next/link";

export default function HomePage() {
  return (
    <main className="landing">
      <header className="landing-nav">
        <div className="brand">
          <strong>SKYCONTROL</strong>
          <span>Cabin</span>
        </div>
        <nav className="nav">
          <a href="#produit">Produit</a>
          <a href="#ecrans">Écrans</a>
          <Link className="primary" href="/console">Ouvrir la console</Link>
        </nav>
      </header>

      <section className="hero">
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
        <div className="hero-strip">
          <article><b>12</b><span>phases de vol suivies</span></article>
          <article><b>4</b><span>langues d&apos;annonce</span></article>
          <article><b>3</b><span>écrans cabine séparés</span></article>
          <article><b>MSFS</b><span>pont SimConnect 2024</span></article>
        </div>
      </section>

      <section id="produit" className="feature-grid">
        <article>
          <h2>Dispatch</h2>
          <p>Compagnie, porte, langues, services et import SimBrief. La météo METAR entre dans les annonces de croisière et de descente.</p>
        </article>
        <article>
          <h2>Cabine vivante</h2>
          <p>Chaque passager a un siège, une peur de voler, parfois une correspondance. Le roulage, les turbulences et le toucher changent leur humeur.</p>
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
        <h2>Trois écrans, un seul vol</h2>
        <div className="feature-grid">
          <article>
            <h3>Porte d&apos;embarquement</h3>
            <p>Un affichage plein écran pour un téléviseur ou une tablette à côté du simulateur.</p>
            <a href="/boarding" target="_blank" rel="noreferrer">Ouvrir la porte</a>
          </article>
          <article>
            <h3>Carte IFE</h3>
            <p>Route, trace réellement parcourue, avion et ligne jour/nuit pour l&apos;écran passagers.</p>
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
