import React from 'react';
import { useNavigate } from 'react-router-dom';
import { HeartHandshake, Shield, Zap, GraduationCap, ArrowRight } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useApp } from '../context/AppContext';

export const AboutPage: React.FC = () => {
  const { lang } = useApp();
  const navigate = useNavigate();

  return (
    <Layout>
      <div className="mx-auto max-w-4xl px-4 py-12 space-y-10">
        <div className="space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] border border-[var(--border-strong)] px-3 py-1 text-xs font-bold text-[var(--accent-text)]">
            <GraduationCap className="h-3.5 w-3.5" />
            <span>Shahjalal University of Science &amp; Technology (SUST)</span>
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight">
            {lang === 'bn'
              ? 'সাস্ট ক্যাম্পাসের গল্পের জন্য একটি শান্ত, নিরাপদ কোণা।'
              : 'A Quiet Corner for Real SUST Campus Conversations.'}
          </h1>
          <p className="text-sm sm:text-base text-secondary leading-relaxed">
            {lang === 'bn'
              ? 'UniTalk SUST তৈরি করা হয়েছে শুধুমাত্র সাস্টের শিক্ষার্থীদের জন্য — যেখানে কোনো ফলোয়ার কাউন্ট নেই, ডেটিং বা ক্রিপ স্প্যাম নেই, আর কোনো বিজ্ঞাপন নেই। পরীক্ষার চাপ, IICT ল্যাবের রাতজাগা গল্প, টংয়ের চা কিংবা বৃষ্টির দিনের কিলোমিটার রোড — সব আড্ডা হোক একদম স্বতঃস্ফূর্ত ও পরিচয় গোপন রেখেই।'
              : 'UniTalk SUST is an ad-free, lightweight, anonymous hangout built exclusively for SUST students in Sylhet. Whether you want to vent about term tests, share a late-night IICT project struggle, or just chat with another SUSTian across any of the 28 departments without social pressure — this space is yours.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              icon: Shield,
              title: lang === 'bn' ? 'কঠোরভাবে অ্যান্টি-ডেটিং' : 'Strictly Anti-Dating',
              desc:
                lang === 'bn'
                  ? 'সাধারণ র‍্যান্ডম চ্যাট সাইটগুলো M/F আর ক্রিপ স্প্যামে নষ্ট হয়ে যায়। আমাদের প্রি-সেন্ড শিল্ড শুরুতেই এসব আটকে দেয়।'
                  : 'Most anonymous chats drown in M/F and ASL spam. Our pre-send safety engine blocks creep spam before it ever reaches your screen.',
            },
            {
              icon: HeartHandshake,
              title: lang === 'bn' ? 'ডিফল্টভাবেই অ্যানোনিমাস' : 'Anonymous by Default',
              desc:
                lang === 'bn'
                  ? 'ম্যাসকট নামের আড়ালে আড্ডা শুরু করুন। শুধু আপনি চাইলে এবং মিউচুয়াল সোয়াপ একসেপ্ট করলেই ডিপার্টমেন্ট বা ব্যাচ শেয়ার হবে।'
                  : 'Start behind a random SUST mascot. Your department, batch, hall, or nickname only unlocks if and when you explicitly choose to reveal it.',
            },
            {
              icon: Zap,
              title: lang === 'bn' ? 'অ্যাড-ফ্রি ও লাইটওয়েট' : 'Ad-Free & Lightweight',
              desc:
                lang === 'bn'
                  ? 'হলের স্লো ওয়াইফাই বা মোবাইল ডেটাতেও দ্রুত লোড হয়। কোনো ট্র্যাকার বা বিরক্তিকর পপআপ বিজ্ঞাপন নেই।'
                  : 'Designed to load fast even on hall Wi-Fi or mobile data. Zero ads, zero third-party ad trackers, zero bloat.',
            },
          ].map((item) => (
            <div key={item.title} className="surface-card rounded-2xl p-5 space-y-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)]">
                <item.icon className="h-5 w-5" />
              </div>
              <h3 className="font-extrabold text-sm">{item.title}</h3>
              <p className="text-xs text-muted leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="surface-card rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold">
              {lang === 'bn' ? 'সাস্টের ২৮টি ডিপার্টমেন্ট এক ছাদের নিচে' : 'All 28 SUST Departments, One Safe Space'}
            </h2>
            <p className="text-xs text-muted mt-1">
              {lang === 'bn'
                ? 'কোনো অ্যাকাউন্ট ছাড়াই এখনই আপনার প্রথম আড্ডা শুরু করুন।'
                : 'Jump in anonymously right now — no signup needed.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="btn-accent rounded-xl px-5 py-2.5 text-xs font-bold inline-flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <span>{lang === 'bn' ? 'আড্ডা শুরু করুন' : 'Start Anonymous Adda'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </Layout>
  );
};
