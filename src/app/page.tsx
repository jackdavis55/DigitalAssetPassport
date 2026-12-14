import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowRight, ClipboardCheck, FileCheck2, Fingerprint, GitBranch, History, PackageSearch, ShieldCheck } from "lucide-react";
import { Theme } from "@/components/theme";
import { passwordSignInEnabled, publicDemoEnabled } from "@/lib/auth";
import { enterDemo } from "./demo-action";
import styles from "./landing.module.css";

export const metadata: Metadata = {
  title: "AssetPassport | Digital asset passports",
  description: "Follow asset identity, evidence, custody and handover in the fictional North Gare SMR demonstration.",
};

const steps = [
  { icon: Fingerprint, title: "Register the asset", description: "Give the asset a permanent passport ID. Record its tag, serial number, supplier and parent module, then assign an evidence template." },
  { icon: FileCheck2, title: "Submit and review evidence", description: "Contributors attach records against individual requirements. An independent reviewer records a disposition or requests a correction. Earlier revisions stay in the history." },
  { icon: History, title: "Record the asset’s history", description: "Link material origins to the asset. Add manufacturing, inspection, custody and storage records as they become available, then explore them on the timeline." },
  { icon: ClipboardCheck, title: "Prepare the handover pack", description: "Check mandatory evidence and open exceptions. Generate a versioned pack that preserves the source revisions and file hashes for later review." },
];

export default function Home() {
  return (
    <div className={styles.page}>
      <a href="#main-content" className={styles.skip}>Skip to content</a>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}><Fingerprint size={24} aria-hidden="true"/>AssetPassport</Link>
        <nav aria-label="Landing page" className={styles.nav}>
          <a href="#process">How it works</a>
          <Theme/>
          {(!publicDemoEnabled || passwordSignInEnabled) && <Link href="/login" className={styles.signIn}>Sign in <ArrowRight size={16} aria-hidden="true"/></Link>}
        </nav>
      </header>

      <main id="main-content">
        <section className={styles.hero} aria-labelledby="landing-title">
          <div className={styles.intro}>
            <p className={styles.eyebrow}>DIGITAL ASSET PASSPORTS</p>
            <h1 id="landing-title">An evidence history for every asset</h1>
            <p className={styles.lede}>AssetPassport connects a physical asset’s identity to its origins, records and review decisions. Follow the evidence from supplier submission through delivery, storage and handover.</p>
            <div className={styles.actions}>
              {publicDemoEnabled ? <form action={enterDemo.bind(null, "/dashboard")}>
                <button className={styles.primary}>Try the demo <ArrowRight size={18} aria-hidden="true"/></button>
              </form> : <Link href="/login" className={styles.primary}>Sign in to the demo <ArrowRight size={18} aria-hidden="true"/></Link>}
              <a href="#process" className={styles.secondary}>See how it works <ArrowDown size={16} aria-hidden="true"/></a>
            </div>
          </div>

          <aside className={styles.passport} aria-labelledby="passport-contents">
            <div className={styles.passportHeader}>
              <Fingerprint size={28} aria-hidden="true"/>
              <div><p className={styles.eyebrow}>NORTH GARE SMR DEMO</p><h2 id="passport-contents">What’s in a passport?</h2></div>
            </div>
            <dl>
              <div><PackageSearch size={20} aria-hidden="true"/><dt>Identity</dt><dd>Permanent ID, asset tag, serial and supplier</dd></div>
              <div><GitBranch size={20} aria-hidden="true"/><dt>Provenance</dt><dd>Documented links between material origins and assets</dd></div>
              <div><FileCheck2 size={20} aria-hidden="true"/><dt>Evidence</dt><dd>Requirements, files, revisions and reviewer decisions</dd></div>
              <div><History size={20} aria-hidden="true"/><dt>History</dt><dd>Lifecycle events, custody transfers and open exceptions</dd></div>
            </dl>
          </aside>
        </section>

        <section id="process" className={styles.process} aria-labelledby="process-title">
          <h2 id="process-title">From registration to handover</h2>
          <ol className={styles.steps}>
            {steps.map(({icon: Icon,title,description}) => (
              <li key={title}>
                <Icon size={22} aria-hidden="true"/>
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={styles.boundary} aria-labelledby="boundary-title">
          <ShieldCheck size={23} aria-hidden="true"/>
          <div>
            <h2 id="boundary-title">Administrative evidence management</h2>
            <p>North Gare SMR and its records are fictional. Review decisions and handover packs support administrative checks. Nuclear safety approval remains with the responsible authorities.</p>
          </div>
        </section>
      </main>
      <footer className={styles.footer}><span>AssetPassport</span><span>North Gare SMR · Demonstration data</span></footer>
    </div>
  );
}
