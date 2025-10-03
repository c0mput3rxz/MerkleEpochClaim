"use client";
import Link from "next/link";
import { Wallet } from "@coinbase/onchainkit/wallet";
import styles from "./page.module.css";

export default function HomePage() {
  const features = [
    {
      icon: "🚀",
      title: "Fast Claims",
      description: "Claim your tokens instantly with gas-efficient Merkle proofs",
    },
    {
      icon: "🛡️",
      title: "Secure",
      description: "Built with OpenZeppelin standards and battle-tested security",
    },
    {
      icon: "👥",
      title: "Multi-Epoch",
      description: "Support for multiple distribution periods with different tokens",
    },
    {
      icon: "📈",
      title: "Transparent",
      description: "Full visibility into claim statistics and unclaimed amounts",
    },
  ];

  return (
    <div className={styles.container}>
      {/* Navigation */}
      <nav className={styles.nav}>
        <div className={styles.navContent}>
          <div className={styles.navLeft}>
            <h1 className={styles.logo}>MerkleEpoch Claim</h1>
          </div>
          <div className={styles.navLinks}>
            <Link href="/" className={styles.navLink}>Home</Link>
            <Link href="/claim" className={styles.navLink}>Claim</Link>
            <Link href="/stats" className={styles.navLink}>Stats</Link>
            <Link href="/admin" className={styles.navLink}>Admin</Link>
          </div>
          <div className={styles.navRight}>
            <Wallet />
          </div>
        </div>
      </nav>

      <div className={styles.mainContent}>
        <div className={styles.content}>
          {/* Hero Section */}
          <div className={styles.hero}>
            <h1 className={styles.title}>MerkleEpoch Claim Platform</h1>
            <p className={styles.subtitle}>
              A comprehensive token distribution platform that enables organizations to distribute 
              multiple ERC20 tokens to recipients using Merkle tree-based claims across multiple epochs.
            </p>
            <div className={styles.ctaButtons}>
              <Link href="/claim" className={styles.primaryButton}>
                Check Eligibility
              </Link>
              <Link href="/stats" className={styles.secondaryButton}>
                View Statistics
              </Link>
            </div>
          </div>

          {/* Features Section */}
          <div className={styles.featuresSection}>
            <h2 className={styles.featuresTitle}>Key Features</h2>
            <div className={styles.featuresGrid}>
              {features.map((feature, index) => (
                <div key={index} className={styles.featureCard}>
                  <div className={styles.featureIcon}>{feature.icon}</div>
                  <h3 className={styles.featureTitle}>{feature.title}</h3>
                  <p className={styles.featureDescription}>{feature.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* CTA Section */}
          <div className={styles.ctaSection}>
            <h2 className={styles.ctaTitle}>Ready to Claim Your Tokens?</h2>
            <p className={styles.ctaDescription}>
              Connect your wallet to get started and see if you're eligible 
              for any token distributions.
            </p>
            <Link href="/claim" className={styles.ctaButton}>
              Get Started
            </Link>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerContent}>
          <p className={styles.footerText}>Multi-Epoch Merkle Claim Platform</p>
          <p className={styles.footerSubtext}>Built with Next.js, OnchainKit, and Base</p>
        </div>
      </footer>
    </div>
  );
}