import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import {
  ArrowUpRight,
  Camera,
  Users,
  MessageCircle,
  ArrowRight,
  Play,
  Heart,
  Bookmark,
} from "lucide-react";
import HomeSessionRedirect from "@/components/shared/HomeSessionRedirect";
import {
  SITE_NAME,
  SITE_DESCRIPTION,
  SITE_TITLE,
  absoluteUrl,
  serializeJsonLd,
} from "@/lib/seo";

export const metadata: Metadata = {
  title: { absolute: SITE_TITLE },
  alternates: { canonical: absoluteUrl() },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: absoluteUrl(),
    images: [
      {
        url: absoluteUrl("/og"),
        width: 1200,
        height: 630,
        alt: "Vibora - Share your world. Find your people.",
      },
    ],
  },
};

const features = [
  {
    Icon: Camera,
    title: "Your moments, in every format.",
    text: "A photo from your walk. A video from the weekend. A thought you want to put into words. Share it with a caption, location, and tags.",
  },
  {
    Icon: Users,
    title: "A feed that feels like you.",
    text: "Discover creators, follow the people who inspire you, and switch to your Following feed for their latest posts. Find more through interests and tags.",
  },
  {
    Icon: MessageCircle,
    title: "Keep the conversation going.",
    text: "Leave a like, add a comment, or share a post with someone who would love it. Save your favourites to come back to whenever you want.",
  },
];
const questions = [
  {
    title: "What is Vibora?",
    answer:
      "Vibora is a social media platform for sharing photos, videos, and everyday thoughts. Discover creators, follow people with similar interests, and connect through comments and shared moments.",
  },
  {
    title: "Can I share both photos and videos?",
    answer:
      "Yes. Create a post with a photo, an MP4 or WebM video, or just text. Add a caption, tags, and an optional location. You can edit or delete your own posts.",
  },
  {
    title: "How do I find people to follow?",
    answer:
      "Browse the People directory, search by name or username, or discover creators through posts and tags. Follow someone to see their posts in your Following feed.",
  },
  {
    title: "Who can see my posts and saved collection?",
    answer:
      "Posts and media are public and can be viewed through share links. Your saved collection, liked-post list, and account email are visible only to you when you are signed in.",
  },
];

export default function LandingPage() {
  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": absoluteUrl("/#organization"),
        name: SITE_NAME,
        url: absoluteUrl(),
        logo: {
          "@type": "ImageObject",
          url: absoluteUrl("/assets/icons/vibora-192.png"),
          width: 192,
          height: 192,
        },
      },
      {
        "@type": "WebSite",
        "@id": absoluteUrl("/#website"),
        url: absoluteUrl(),
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        inLanguage: "en",
        publisher: { "@id": absoluteUrl("/#organization") },
      },
    ],
  };
  return (
    <div className="vibora-landing">
      <HomeSessionRedirect />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structured) }}
      />
      <a className="landing-skip" href="#main-content">
        Skip to content
      </a>
      <header className="landing-header">
        <Link href="/" aria-label="Vibora home">
          <img
            src="/assets/images/vibora-logo.svg"
            width={145}
            height={34}
            alt="Vibora"
          />
        </Link>
        <nav aria-label="Main navigation">
          <a href="#why-vibora">Why Vibora</a>
          <a href="#how-it-works">How it works</a>
          <a href="#questions">Questions</a>
        </nav>
        <Link href="/sign-in" prefetch={false} className="landing-signin">
          Sign in <ArrowUpRight size={16} />
        </Link>
      </header>
      <main id="main-content">
        <section className="landing-hero" aria-labelledby="hero-title">
          <div className="landing-hero-copy">
            <p className="landing-eyebrow">
              <span /> A LITTLE MORE CONNECTION
            </p>
            <h1 id="hero-title">
              Share your world.
              <br />
              <span>Find your people.</span>
            </h1>
            <p className="landing-lead">
              The big adventures. The little discoveries. The everyday in
              between. A social space for your photos, videos, and the people
              who get you.
            </p>
            <div className="landing-hero-actions">
              <Link
                href="/sign-up"
                prefetch={false}
                className="landing-primary">
                Make yourself at home <ArrowRight size={18} />
              </Link>
              <a href="#why-vibora" className="landing-secondary">
                Take a look around <ArrowUpRight size={16} />
              </a>
            </div>
            <p className="landing-small">
              Less noise. More of the things that make you, you.
            </p>
          </div>
          <div className="landing-hero-art">
            <div className="landing-art-frame">
              <Image
                src="/assets/images/vibora-neon.webp"
                alt="Vibora in purple neon above a laptop"
                width={900}
                height={900}
                sizes="(min-width: 1100px) 460px, (min-width: 768px) 42vw, 88vw"
                loading="eager"
                fetchPriority="high"
                className="landing-brand-image"
              />
              <div className="landing-art-caption">
                <span>YOUR WORLD, SHARED.</span>
                <p>Some moments are better together.</p>
              </div>
            </div>
            <div className="landing-floating-note">
              <Heart size={19} />
              <span>A little connection goes a long way.</span>
            </div>
          </div>
        </section>
        <div className="landing-interests" aria-label="Explore your interests">
          <span>FOR YOUR KIND OF CURIOUS</span>
          <p>
            Photography <span aria-hidden="true">/</span> Travel{" "}
            <span aria-hidden="true">/</span> Food{" "}
            <span aria-hidden="true">/</span> Creativity{" "}
            <span aria-hidden="true">/</span> Everyday life
          </p>
        </div>
        <section
          id="why-vibora"
          className="landing-section"
          aria-labelledby="features-title">
          <div className="landing-section-heading">
            <p className="landing-eyebrow">A SPACE THAT FEELS LIKE YOURS</p>
            <h2 id="features-title">
              Good people. Fresh perspectives.
              <br />
              Real moments.
            </h2>
            <p>
              Share what you love, discover something new, and make room for a
              conversation.
            </p>
          </div>
          <div className="landing-feature-grid">
            {features.map(({ Icon, title, text }) => (
              <article className="landing-feature" key={title}>
                <span className="landing-feature-icon">
                  <Icon size={24} />
                </span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>
        <section
          id="how-it-works"
          className="landing-section landing-how"
          aria-labelledby="how-title">
          <div className="landing-section-heading">
            <p className="landing-eyebrow">START WITH A HELLO</p>
            <h2 id="how-title">
              Your next connection
              <br />
              starts here.
            </h2>
            <p>
              You do not need a perfect picture or a big announcement. Just
              something worth sharing.
            </p>
            <Link
              href="/sign-up"
              prefetch={false}
              className="landing-text-link">
              Join Vibora <ArrowUpRight size={17} />
            </Link>
          </div>
          <ol className="landing-steps">
            <li>
              <span>01</span>
              <div>
                <h3>Make it yours.</h3>
                <p>
                  Create an account and add a photo and a little about yourself.
                </p>
              </div>
              <Users size={20} />
            </li>
            <li>
              <span>02</span>
              <div>
                <h3>Share a moment.</h3>
                <p>
                  Post a photo, a video, or a thought. Let your perspective do
                  the talking.
                </p>
              </div>
              <Play size={20} />
            </li>
            <li>
              <span>03</span>
              <div>
                <h3>Find your people.</h3>
                <p>
                  Follow creators, join the comments, and save what inspires
                  you.
                </p>
              </div>
              <Bookmark size={20} />
            </li>
          </ol>
        </section>
        <section
          id="questions"
          className="landing-section landing-faq"
          aria-labelledby="faq-title">
          <div className="landing-section-heading">
            <p className="landing-eyebrow">A FEW THINGS TO KNOW</p>
            <h2 id="faq-title">Before you say hello.</h2>
          </div>
          <div>
            {questions.map((question) => (
              <details key={question.title}>
                <summary>
                  {question.title}
                  <span aria-hidden="true">+</span>
                </summary>
                <p>{question.answer}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="landing-final">
          <p className="landing-eyebrow">THERE IS ROOM FOR YOUR WORLD</p>
          <h2>
            A little more you.
            <br />A little more together.
          </h2>
          <Link href="/sign-up" prefetch={false} className="landing-primary">
            Find your people <ArrowRight size={18} />
          </Link>
        </section>
      </main>
      <footer className="landing-footer">
        <Link href="/" aria-label="Vibora home">
          <img
            src="/assets/images/vibora-logo.svg"
            width={120}
            height={29}
            alt="Vibora"
          />
        </Link>
        <p>
          Made for connection. Built by{" "}
          <a href="https://github.com/praharaj03" rel="author">
            praharaj03
          </a>
          .
        </p>
        <span>&copy; {new Date().getFullYear()} Vibora</span>
      </footer>
    </div>
  );
}
