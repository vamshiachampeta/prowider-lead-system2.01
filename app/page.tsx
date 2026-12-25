
import Link from "next/link";

export default function Home() {
  return (
    <main className="container">
      <nav className="navbar">
        <h2>Prowider</h2>
        <span>Lead Management System</span>
      </nav>

      <section className="hero">
        <p className="eyebrow">LEAD GENERATION PLATFORM</p>
        <h1>Connect customers with the right service providers.</h1>
        <p>
          Submit your service enquiry and let Prowider
          automatically distribute it to eligible providers.
        </p>

        <div className="actions">
          <Link className="btn primary" href="/request-service">
            Submit an Enquiry
          </Link>

          <Link className="btn secondary" href="/dashboard">
            Provider Dashboard
          </Link>
        </div>
      </section>

      <section className="cards">
        <article className="card">
          <h3>Customer Enquiries</h3>
          <p>Submit service requirements easily.</p>
        </article>

        <article className="card">
          <h3>Automatic Distribution</h3>
          <p>Distribute leads to three eligible providers.</p>
        </article>

        <article className="card">
          <h3>Provider Management</h3>
          <p>Monitor leads and monthly quotas.</p>
        </article>
      </section>

      <footer>© 2026 Prowider Lead Management System</footer>
    </main>
  );
}
