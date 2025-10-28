import Header from "@/components/header/header";
import "./globals.css";

import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import Link from "next/link";
import Image from "next/image";
import styles from "@/components/search-form/search-form.module.css";
import notFoundStyles from "./global-not-found.module.css";


const poppinsFont = Poppins({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-poppins',
  weight: ['100', '200', '300', '400', '500', '600', '700', '800', '900'],
});

export const metadata: Metadata = {
  title: "Railway",
  description: "Official tickets for Indian Railways",
};

export default function NotFound() {
  return (
    <html lang="en">
      <body className={`${poppinsFont.variable}`}>
        <Header />
        <main className="main">
            <div className={notFoundStyles.container_404}>
                <div className={notFoundStyles.ghost}>
                    <Image src="4.svg" alt="Four" width={70} height={150} />
                    <Image src="Ghost.svg" alt="Ghost" width={120} height={150} />
                    <Image src="4.svg" alt="Four" width={70} height={150} />
                </div>
                <h1>Boo! Page missing!</h1>
                <p>Whoops! This page must be a ghost - it&#39;s not here!</p>
            </div>
            <div className={notFoundStyles.button}>
            <Link href="/">
            <button type="submit" className={styles.searchSubmit}>Find shelter</button>
            </Link>
            </div>
        </main>
      </body>
    </html>
  );
}
