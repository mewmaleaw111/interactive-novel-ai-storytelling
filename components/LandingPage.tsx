'use client';

import React, {
  useEffect,
  useMemo,
  useState,
} from 'react';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import {
  SignUpButton,
  useAuth,
} from '@clerk/nextjs';

import LoginRequiredModal from '@/components/LoginRequiredModal';

import '@/styles/story-login.css';

/* =========================================================
   TYPES
========================================================= */

type PublicStory = {
  id: string;
  title?: string | null;
  synopsis?: string | null;
  genre?: string | null;
  total_chapters?: number | null;
  cover_image_url?: string | null;
  created_at?: string | null;
};

/* =========================================================
   CONTENT
========================================================= */

const GENRES = [
  'แฟนตาซี',
  'โรแมนติก',
  'สืบสวนสอบสวน',
  'ไซไฟ',
  'ประวัติศาสตร์',
  'สยองขวัญ',
  'ดราม่า',
  'แอ็กชัน',
  'ผจญภัย',
];

const FEATURES = [
  {
    number: '01',
    title: 'สร้างโลกในแบบของคุณ',
    description:
      'เลือกแนวเรื่อง โทน และตัวละครที่อยากพบ แล้วให้ AI ช่วยปั้นโลกทั้งใบให้มีชีวิต',
    icon: 'world' as const,
  },
  {
    number: '02',
    title: 'ทุกตัวเลือกมีความหมาย',
    description:
      'การตัดสินใจของคุณจะพาเรื่องไปในเส้นทางใหม่ ไม่มีตอนจบเดียวที่ถูกกำหนดไว้',
    icon: 'choice' as const,
  },
  {
    number: '03',
    title: 'ทุกเส้นทางถูกเก็บไว้',
    description:
      'ย้อนกลับไปดูทางเลือกอื่น กลับมาอ่านต่อจากจุดเดิม และสะสมเรื่องราวที่เป็นของคุณ',
    icon: 'path' as const,
  },
];

const STEPS = [
  {
    number: '01',
    title: 'สร้างเรื่องของคุณ',
    description:
      'ตั้งชื่อเรื่อง เลือกแนวและโทน กำหนดตัวละครและฉากหลังที่คุณอยากให้เรื่องราวเกิดขึ้น',
  },
  {
    number: '02',
    title: 'อ่านและเลือก',
    description:
      'AI จะเขียนบทแรกให้ จากนั้นคุณเลือกการกระทำของตัวละคร เพื่อกำหนดว่าอะไรจะเกิดขึ้นต่อไป',
  },
  {
    number: '03',
    title: 'กลับมาเดินต่อ',
    description:
      'ทุกความคืบหน้าและทุกเส้นเรื่องถูกบันทึกไว้ กลับมาอ่านต่อหรือเริ่มทางใหม่ได้ทุกเมื่อ',
  },
];

/* =========================================================
   ICONS
========================================================= */

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

function SparkIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="m12 2.8 2.05 5.4 5.4 2.05-5.4 2.05L12 17.7l-2.05-5.4-5.4-2.05 5.4-2.05L12 2.8Z" />
    </svg>
  );
}

function FeatureIcon({
  name,
}: {
  name: 'world' | 'choice' | 'path';
}) {
  if (name === 'world') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="8.5" />
        <path d="M3.8 9.5h16.4" />
        <path d="M3.8 14.5h16.4" />
        <path d="M12 3.5c2.2 2.3 3.3 5.1 3.3 8.5s-1.1 6.2-3.3 8.5c-2.2-2.3-3.3-5.1-3.3-8.5s1.1-6.2 3.3-8.5Z" />
        <path d="m18.5 4.5.55 1.45 1.45.55-1.45.55-.55 1.45-.55-1.45L16.5 6.5l1.45-.55.55-1.45Z" />
      </svg>
    );
  }

  if (name === 'choice') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="6" cy="6" r="2.2" />
        <circle cx="18" cy="6" r="2.2" />
        <circle cx="12" cy="18" r="2.2" />
        <path d="M6 8.2v2.3c0 1.7 1.3 3 3 3h1.4c1.7 0 3 1.3 3 3v.3" />
        <path d="M18 8.2v2.3c0 1.7-1.3 3-3 3h-1.4" />
        <path d="m4.5 4.5 3 3" />
        <path d="m19.5 4.5-3 3" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H19v17H7.5A2.5 2.5 0 0 0 5 21.5v-17Z" />
      <path d="M5 6h11" />
      <path d="M9 9.5h6" />
      <path d="M9 13h6" />
      <path d="M12 16v5" />
      <path d="m9.5 18.5 2.5 2.5 2.5-2.5" />
    </svg>
  );
}

/* =========================================================
   SMALL PIECES
========================================================= */

function SectionHeading({
  kicker,
  title,
  description,
  center = false,
  action,
}: {
  kicker: string;
  title: string;
  description?: string;
  center?: boolean;
  action?: React.ReactNode;
}) {
  return (
    <div
      className={`landing-section-head ${center ? 'is-center' : ''
        }`}
    >
      <div className="landing-section-heading">
        <span className="landing-kicker">
          {kicker}
        </span>

        <h2 className="landing-section-title">
          {title}
        </h2>

        {description && (
          <p className="landing-section-desc">
            {description}
          </p>
        )}
      </div>

      {action && (
        <div className="landing-section-action">
          {action}
        </div>
      )}
    </div>
  );
}

function FeaturedStoryCard({
  story,
  onOpen,
}: {
  story: PublicStory;
  onOpen: (storyId: string) => void;
}) {
  const [coverFailed, setCoverFailed] =
    useState(false);

  const title =
    story.title || 'นิยายไม่มีชื่อ';

  const coverSrc =
    story.cover_image_url && !coverFailed
      ? story.cover_image_url
      : '/images/default-cover.png';

  const chapterCount =
    story.total_chapters ?? 0;

  return (
    <a
      href={`/story/${story.id}`}
      className="landing-story-card"
      onClick={(event) => {
        event.preventDefault();
        onOpen(story.id);
      }}
    >
      <div className="landing-story-cover">
        <img
          src={coverSrc}
          alt={`ปกเรื่อง ${title}`}
          loading="lazy"
          decoding="async"
          onError={() => setCoverFailed(true)}
        />

        <span className="landing-story-genre">
          {story.genre || 'นิยาย'}
        </span>
      </div>

      <div className="landing-story-body">
        <h3 className="landing-story-title">
          {title}
        </h3>

        <p className="landing-story-synopsis">
          {story.synopsis ||
            'เรื่องราวใหม่ที่รอให้คุณเข้าไปเป็นส่วนหนึ่ง'}
        </p>

        <div className="landing-story-meta">
          <span>
            {chapterCount.toLocaleString()}{' '}
            บท
          </span>

          <span aria-hidden="true">·</span>

          <span>AI Interactive</span>

          <span
            className="landing-story-arrow"
            aria-hidden="true"
          >
            <ArrowIcon />
          </span>
        </div>
      </div>
    </a>
  );
}

function StorySkeleton() {
  return (
    <div
      className="landing-story-card landing-story-skeleton"
      aria-hidden="true"
    >
      <div className="landing-story-cover landing-skeleton-block" />

      <div className="landing-story-body">
        <div className="landing-skeleton-line is-title" />
        <div className="landing-skeleton-line" />
        <div className="landing-skeleton-line is-short" />
        <div className="landing-skeleton-line is-meta" />
      </div>
    </div>
  );
}

/* =========================================================
   LANDING PAGE
========================================================= */

export default function LandingPage() {
  const router = useRouter();
  const { isSignedIn } = useAuth();

  const [allStories, setAllStories] =
    useState<PublicStory[]>([]);

  const [storiesLoading, setStoriesLoading] =
    useState(true);

  const [
    showLoginRequired,
    setShowLoginRequired,
  ] = useState(false);

  const [heroCoverFailed, setHeroCoverFailed] =
    useState(false);

  const [backCoverFailed, setBackCoverFailed] =
    useState(false);

  /* =======================================================
     LOAD PUBLIC STORIES
  ======================================================= */

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    const loadStories = async () => {
      try {
        const response = await fetch(
          '/api/stories/public',
          {
            cache: 'no-store',
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (
          active &&
          response.ok &&
          result.success &&
          Array.isArray(result.stories)
        ) {
          setAllStories(result.stories);
        }
      } catch (error) {
        if (
          error instanceof DOMException &&
          error.name === 'AbortError'
        ) {
          return;
        }

        console.error(
          'Landing stories error:',
          error
        );
      } finally {
        if (active) {
          setStoriesLoading(false);
        }
      }
    };

    loadStories();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  /* =======================================================
     DERIVED CONTENT
  ======================================================= */

  const featuredStories = useMemo(
    () => allStories.slice(0, 6),
    [allStories]
  );

  const storyCount = allStories.length;

  const chapterCount = useMemo(
    () =>
      allStories.reduce(
        (total, story) =>
          total + (story.total_chapters ?? 0),
        0
      ),
    [allStories]
  );

  const heroStory = featuredStories[0];
  const backStory = featuredStories[1];

  const heroCover =
    heroStory?.cover_image_url &&
    !heroCoverFailed
      ? heroStory.cover_image_url
      : '/images/default-cover.png';

  const backCover =
    backStory?.cover_image_url &&
    !backCoverFailed
      ? backStory.cover_image_url
      : '/images/default-cover.png';

  const heroGenre =
    heroStory?.genre || 'แฟนตาซี';

  const heroTitle =
    heroStory?.title ||
    'GonnaTales Interactive Story';

  /* =======================================================
     ACTIONS
  ======================================================= */

  const handleOpenStory = (storyId: string) => {
    if (isSignedIn) {
      router.push(`/story/${storyId}`);
      return;
    }

    setShowLoginRequired(true);
  };

  return (
    <div className="landing-page">

      {/* =====================================================
          HERO
      ===================================================== */}

      <section className="landing-hero">
        <div
          className="landing-hero-glow is-one"
          aria-hidden="true"
        />

        <div
          className="landing-hero-glow is-two"
          aria-hidden="true"
        />

        <div className="landing-hero-inner">

          <div className="landing-hero-copy">

            <span className="landing-eyebrow">
              <span className="landing-eyebrow-dot" />
              INTERACTIVE AI STORYTELLING
            </span>

            <h1 className="landing-hero-title">
              ทุกการเลือก
              <em>คือเรื่องราวใหม่</em>
            </h1>

            <p className="landing-hero-desc">
              ก้าวเข้าไปในโลกที่คุณเป็นผู้กำหนดชะตา
              ทุกการตัดสินใจจะเปลี่ยนบทถัดไป
              และ AI จะเขียนเรื่องราวที่ไม่มีใครเคยอ่านมาก่อน
              — เฉพาะคุณเท่านั้น
            </p>

            <div className="landing-cta-row">
              <SignUpButton mode="modal">
                <button
                  type="button"
                  className="landing-btn landing-btn-primary"
                >
                  <span>
                    เริ่มเรื่องราวของคุณ
                  </span>

                  <span
                    className="landing-btn-icon"
                    aria-hidden="true"
                  >
                    <ArrowIcon />
                  </span>
                </button>
              </SignUpButton>

              <Link
                href="/discover"
                className="landing-btn landing-btn-ghost"
              >
                <span>สำรวจเรื่องราว</span>

                <span
                  className="landing-btn-icon"
                  aria-hidden="true"
                >
                  <SparkIcon />
                </span>
              </Link>
            </div>

            <p className="landing-hero-note">
              <span aria-hidden="true">✦</span>
              เริ่มต้นฟรี · ไม่ต้องใช้บัตรเครดิต ·
              เก็บทุกเส้นเรื่องไว้ให้คุณ
            </p>

            <div className="landing-hero-stats">
              <div className="landing-stat">
                <strong>
                  {storiesLoading
                    ? '—'
                    : storyCount > 0
                      ? storyCount.toLocaleString()
                      : '—'}
                </strong>

                <span>เรื่องราวที่เผยแพร่</span>
              </div>

              <div
                className="landing-stat-divider"
                aria-hidden="true"
              />

              <div className="landing-stat">
                <strong>
                  {storiesLoading
                    ? '—'
                    : chapterCount > 0
                      ? chapterCount.toLocaleString()
                      : '—'}
                </strong>

                <span>บทที่รอให้ค้นพบ</span>
              </div>

              <div
                className="landing-stat-divider"
                aria-hidden="true"
              />

              <div className="landing-stat">
                <strong>9</strong>
                <span>แนวเรื่องให้เลือก</span>
              </div>
            </div>

          </div>

          {/* =================================================
              HERO ART
          ================================================= */}

          <div
            className="landing-hero-art"
            aria-hidden="true"
          >
            <div className="landing-hero-halo" />

            <div className="landing-hero-ring is-outer" />
            <div className="landing-hero-ring is-inner" />

            <span className="landing-art-star is-one">
              <SparkIcon />
            </span>

            <span className="landing-art-star is-two">
              <SparkIcon />
            </span>

            <span className="landing-art-star is-three">
              <SparkIcon />
            </span>

            <div className="landing-hero-book-back">
              <img
                src={backCover}
                alt=""
                loading="lazy"
                decoding="async"
                onError={() =>
                  setBackCoverFailed(true)
                }
              />
            </div>

            <div className="landing-hero-book">
              <img
                src={heroCover}
                alt=""
                loading="eager"
                decoding="async"
                onError={() =>
                  setHeroCoverFailed(true)
                }
              />

              <span className="landing-hero-book-sheen" />

              <span className="landing-hero-book-label">
                {heroGenre}
              </span>
            </div>

            <div className="landing-hero-badge">
              <span className="landing-pulse" />

              <div>
                <strong>
                  เรื่องราวกำลังดำเนินอยู่
                </strong>

                <small>
                  {heroTitle}
                </small>
              </div>
            </div>

            <div className="landing-choice-card">
              <span className="landing-choice-kicker">
                <span className="landing-choice-kicker-dot" />
                การตัดสินใจ
              </span>

              <p>
                ประตูไม้โบราณเปิดออกช้า ๆ
                เสียงกระซิบจากอีกฟากหนึ่งเรียกชื่อคุณ...
              </p>

              <div className="landing-choice-options">
                <span className="is-selected">
                  <i>1</i>
                  ก้าวเข้าไป
                </span>

                <span>
                  <i>2</i>
                  หันกลับและวิ่งหนี
                </span>
              </div>

              <small className="landing-choice-status">
                <span className="landing-pulse" />
                AI กำลังเขียนบทถัดไป...
              </small>
            </div>

            <span className="landing-art-caption">
              YOUR STORY · YOUR CHOICE
            </span>
          </div>

        </div>
      </section>

      {/* =====================================================
          GENRE MARQUEE
      ===================================================== */}

      <div
        className="landing-marquee"
        aria-hidden="true"
      >
        <div className="landing-marquee-track">
          {[...GENRES, ...GENRES].map(
            (genre, index) => (
              <span
                className="landing-marquee-item"
                key={`${genre}-${index}`}
              >
                {genre}
              </span>
            )
          )}
        </div>
      </div>

      {/* =====================================================
          FEATURES
      ===================================================== */}

      <section className="landing-section landing-features">
        <SectionHeading
          kicker="THE EXPERIENCE"
          title="นิยายที่คุณไม่ได้แค่อ่าน"
          description="GonnaTales คือพื้นที่ที่เรื่องราวเติบโตไปพร้อมกับคุณ ไม่ใช่แค่หน้าหนังสือที่ถูกเขียนจบไว้แล้ว"
        />

        <div className="landing-feature-grid">
          {FEATURES.map((feature) => (
            <article
              className="landing-feature-card"
              key={feature.number}
            >
              <span
                className="landing-feature-number"
                aria-hidden="true"
              >
                {feature.number}
              </span>

              <span className="landing-feature-icon">
                <FeatureIcon name={feature.icon} />
              </span>

              <h3>{feature.title}</h3>

              <p>{feature.description}</p>

              <span className="landing-feature-line" />
            </article>
          ))}
        </div>
      </section>

      {/* =====================================================
          HOW IT WORKS
      ===================================================== */}

      <section className="landing-process-wrap">
        <div className="landing-process">
          <SectionHeading
            kicker="HOW IT WORKS"
            title="เริ่มต้นง่ายใน 3 ก้าว"
            description="จากไอเดียในหัว สู่โลกที่คุณอยากกลับไปทุกวัน"
          />

          <div className="landing-steps">
            {STEPS.map((step) => (
              <article
                className="landing-step"
                key={step.number}
              >
                <span className="landing-step-number">
                  {step.number}
                </span>

                <h3>{step.title}</h3>

                <p>{step.description}</p>
              </article>
            ))}
          </div>

          <div className="landing-process-cta">
            <SignUpButton mode="modal">
              <button
                type="button"
                className="landing-btn landing-btn-light"
              >
                <span>เริ่มเรื่องแรกของคุณ</span>

                <span
                  className="landing-btn-icon"
                  aria-hidden="true"
                >
                  <ArrowIcon />
                </span>
              </button>
            </SignUpButton>

            <Link
              href="/guide"
              className="landing-text-link is-light"
            >
              อ่านคู่มือการใช้งาน
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* =====================================================
          FEATURED STORIES
      ===================================================== */}

      <section
        className="landing-section landing-featured"
        id="featured-stories"
      >
        <SectionHeading
          kicker="FROM THE LIBRARY"
          title="เรื่องราวที่กำลังรอคุณอยู่"
          description="สำรวจโลกที่นักเขียนคนอื่นสร้างไว้ แล้วเลือกเรื่องที่คุณอยากเข้าไปมีส่วนร่วม"
          action={
            <Link
              href="/discover"
              className="landing-text-link"
            >
              ดูทั้งหมด
              <span aria-hidden="true">→</span>
            </Link>
          }
        />

        {storiesLoading ? (
          <div className="landing-story-grid">
            {Array.from(
              { length: 6 },
              (_, index) => (
                <StorySkeleton key={index} />
              )
            )}
          </div>
        ) : featuredStories.length > 0 ? (
          <div className="landing-story-grid">
            {featuredStories.map((story) => (
              <FeaturedStoryCard
                story={story}
                onOpen={handleOpenStory}
                key={story.id}
              />
            ))}
          </div>
        ) : (
          <div className="landing-empty">
            <span
              className="landing-empty-icon"
              aria-hidden="true"
            >
              <SparkIcon />
            </span>

            <h3>
              ยังไม่มีเรื่องราวที่เผยแพร่ในขณะนี้
            </h3>

            <p>
              มาร่วมเป็นคนแรกที่สร้างโลกใหม่
              ให้กับ GonnaTales
            </p>

            <SignUpButton mode="modal">
              <button
                type="button"
                className="landing-btn landing-btn-primary"
              >
                <span>เริ่มสร้างเรื่องแรก</span>

                <span
                  className="landing-btn-icon"
                  aria-hidden="true"
                >
                  <ArrowIcon />
                </span>
              </button>
            </SignUpButton>
          </div>
        )}
      </section>

      {/* =====================================================
          FINAL CTA
      ===================================================== */}

      <section className="landing-cta">
        <div
          className="landing-cta-arch is-one"
          aria-hidden="true"
        />

        <div
          className="landing-cta-arch is-two"
          aria-hidden="true"
        />

        <div className="landing-cta-mark">
          <img
            src="/images/logo.png"
            alt=""
            loading="lazy"
            decoding="async"
          />
        </div>

        <span className="landing-cta-kicker">
          YOUR STORY STARTS HERE
        </span>

        <h2>
          เรื่องราวของคุณ
          <br />
          เริ่มต้นที่ตรงนี้
        </h2>

        <p>
          ทุกโลกที่คุณจินตนาการ ทุกทางเลือกที่คุณอยากลอง
          — ปล่อยให้มันเกิดขึ้นในบทถัดไป
        </p>

        <div className="landing-cta-actions">
          <SignUpButton mode="modal">
            <button
              type="button"
              className="landing-btn landing-btn-light"
            >
              <span>สมัครฟรี</span>

              <span
                className="landing-btn-icon"
                aria-hidden="true"
              >
                <ArrowIcon />
              </span>
            </button>
          </SignUpButton>

          <Link
            href="/guide"
            className="landing-btn landing-btn-dark-ghost"
          >
            <span>อ่านคู่มือก่อน</span>
          </Link>
        </div>

        <small className="landing-cta-note">
          เริ่มต้นฟรี · เรื่องราวทั้งหมดเป็นของคุณ
        </small>
      </section>

      {/* =====================================================
          FOOTER
      ===================================================== */}

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="landing-footer-brand">
            <span className="landing-footer-logo">
              <img
                src="/images/logo.png"
                alt=""
                loading="lazy"
                decoding="async"
              />
            </span>

            <div>
              <strong>GonnaTales</strong>
              <p>Interactive AI Storytelling</p>
            </div>
          </div>

          <nav
            className="landing-footer-links"
            aria-label="ลิงก์ท้ายหน้า"
          >
            <Link href="/">หน้าหลัก</Link>
            <Link href="/discover">สำรวจเรื่องราว</Link>
            <Link href="/guide">คู่มือการใช้งาน</Link>
            <Link href="/my-stories">นิยายของฉัน</Link>
          </nav>
        </div>

        <div className="landing-footer-bottom">
          <span>
            © {new Date().getFullYear()} GonnaTales ·
            ทุกเรื่องราวเป็นของคุณ
          </span>

          <span>Made for storytellers.</span>
        </div>
      </footer>

      <LoginRequiredModal
        isOpen={showLoginRequired}
        onClose={() =>
          setShowLoginRequired(false)
        }
      />
    </div>
  );
}
