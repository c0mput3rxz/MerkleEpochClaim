"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wallet } from "@coinbase/onchainkit/wallet";
import styles from "./Navbar.module.css";

export default function Navbar() {
  const pathname = usePathname();

  const isActive = (path: string) => pathname === path;

  return (
    <nav className={styles.navbar}>
      <div className={styles.navbarContent}>
        {/* Logo */}
        <div className={styles.navbarLeft}>
          <Link href="/" className={styles.logo}>
            🎁 MerkleEpoch Claim
          </Link>
        </div>

        {/* Navigation Links */}
        <div className={styles.navbarCenter}>
          <Link 
            href="/" 
            className={`${styles.navLink} ${isActive('/') ? styles.navLinkActive : ''}`}
          >
            Home
          </Link>
          <Link 
            href="/claim" 
            className={`${styles.navLink} ${isActive('/claim') ? styles.navLinkActive : ''}`}
          >
            Claim
          </Link>
          <Link 
            href="/stats" 
            className={`${styles.navLink} ${isActive('/stats') ? styles.navLinkActive : ''}`}
          >
            Stats
          </Link>
          <Link 
            href="/admin" 
            className={`${styles.navLink} ${isActive('/admin') ? styles.navLinkActive : ''}`}
          >
            Admin
          </Link>
        </div>

        {/* Wallet Connection */}
        <div className={styles.navbarRight}>
          <Wallet />
        </div>
      </div>
    </nav>
  );
}

