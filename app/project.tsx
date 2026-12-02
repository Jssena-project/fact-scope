"use client"
import Image from "next/image"
import { useState } from "react"
import { AnimatePresence } from "framer-motion"
import FadeDown from "@/components/animations/FadeDown"
import FadeUp from "@/components/animations/FadeUp"
import CertLightbox from "@/components/CertLightbox"

type Shot = { src: string; caption: string }

// Tambahkan screenshot di sini setelah file gambarnya ada di public/images/factscope/
// Contoh: { src: "/images/factscope/1-home.png", caption: "Halaman utama" }
const screenshots: Shot[] = []

const project = {
  title: "FactScope",
  tagline: "Cek fakta video YouTube",
  year: "2026",
  summary: "Aplikasi web dan ekstensi browser yang memeriksa pernyataan berisi fakta di dalam video YouTube, lalu mencocokkannya dengan sumber yang bisa dibuka sendiri oleh pengguna.",
  problem: "Video YouTube penuh dengan pernyataan berisi angka, data, dan kejadian yang sulit dicek sambil menonton. FactScope mengubah proses itu menjadi satu langkah: tempel tautan, lalu baca hasilnya.",
  principle: "FactScope tidak memberi vonis benar atau salah. Ia menunjukkan apa kata sumber yang ditemukan dan menandai apakah penilaiannya berasal dari AI atau hanya daftar sumber terkait, sehingga pengguna yang menilai.",
  labels: [
    { mark: "✓", text: "Sesuai sumber" },
    { mark: "✕", text: "Berbeda dengan sumber" },
    { mark: "?", text: "Belum bisa dipastikan" },
  ],
  steps: [
    { title: "Ambil transkrip", desc: "Pengguna menempel tautan video, atau ekstensi mengambil transkrip langsung dari halaman YouTube." },
    { title: "Pilih klaim", desc: "Aturan sederhana tanpa AI memilih kalimat berisi angka, persen, tahun, lembaga, atau kata seperti penelitian dan menurut, lalu membuang opini, sapaan, dan promosi." },
    { title: "Pahami dan cari bukti", desc: "AI membaca kalimat bersama konteks dan judul video, lalu bukti dicari di web. Sumber resmi, media besar, dan situs cek fakta diberi peringkat lebih tinggi." },
    { title: "Nilai dari bukti", desc: "AI menilai klaim hanya dari cuplikan bukti: sesuai, berbeda, atau belum bisa dipastikan, lengkap dengan tautan sumber." },
  ],
  features: [
    "Menyaring pernyataan berisi fakta dari transkrip video",
    "Tiga label hasil dengan tautan sumber di setiap pernyataan",
    "Ekstensi browser: periksa langsung di halaman YouTube, termasuk bagian tertentu seperti 5 menit ke depan",
    "Tanpa akun, riwayat pemeriksaan hanya tersimpan di perangkat pengguna",
    "Bisa memeriksa teks yang ditempel, untuk video tanpa subtitle",
    "Bisa dipakai di HP dan laptop, serta dipasang sebagai aplikasi (PWA)",
  ],
  engineering: [
    { title: "Hemat kuota", desc: "Pemilihan klaim memakai aturan, jadi AI hanya dipakai untuk memahami dan menilai, dengan sekitar 1 sampai 2 ribu token per klaim." },
    { title: "Tidak menebak", desc: "Tanpa AI aktif, semua klaim ditandai belum bisa dipastikan beserta sumber terkait, karena kecocokan kata saja bisa menyesatkan." },
    { title: "Tahan batas kuota", desc: "Beberapa penyedia LLM gratis dirotasi otomatis saat satu penyedia kena batas (429), dan pencarian punya jalur cadangan tanpa key." },
    { title: "Cache dan peringkat sumber", desc: "Satu video cukup dianalisis sekali untuk semua pengguna, dan sumber diperingkat berdasarkan tingkat kepercayaannya." },
    { title: "Teruji otomatis", desc: "Rangkaian tes berjalan offline, tanpa internet dan tanpa key, untuk memastikan logika pemilihan klaim, pencarian, dan penilaian." },
  ],
  tech: ["JavaScript", "Node.js", "Vercel Serverless", "Chrome Extension (MV3)", "LLM API", "Web Search API", "PWA"],
  liveDemoUrl: "",
}

export default function Project() {
  const [zoom, setZoom] = useState(false)

  return (
    <section id="projects" className="w-full max-w-7xl mx-auto py-16 md:py-32 cursor-default bg-background relative border-t border-text-secondary/10">
      <FadeDown>
        <div className="max-w-7xl mx-auto px-6 md:px-12 mb-10 md:mb-24 w-full text-left">
          <h2 className="text-sm font-bold tracking-[0.2em] text-text-secondary uppercase mb-4">Portfolio</h2>
          <h3 className="text-4xl md:text-5xl lg:text-6xl font-black text-text-primary tracking-tighter">Selected Works</h3>
        </div>
      </FadeDown>

      <FadeUp>
        <div className="max-w-7xl mx-auto px-6 md:px-12 grid grid-cols-1 lg:grid-cols-5 gap-10 lg:gap-14">
          {/* Left: story */}
          <div className="lg:col-span-2 flex flex-col">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-xs font-bold tracking-widest text-text-secondary uppercase">Featured Project</span>
              <span className="text-xs font-bold bg-thirdary text-text-primary px-3 py-1 rounded-lg border border-text-secondary/10">{project.year}</span>
            </div>
            <h4 className="text-4xl md:text-5xl font-black text-text-primary tracking-tight leading-none">{project.title}</h4>
            <p className="mt-2 text-lg font-bold text-text-secondary">{project.tagline}</p>
            <p className="mt-6 text-base text-text-secondary font-medium leading-relaxed">{project.summary}</p>

            <div className="mt-8 flex flex-wrap gap-2">
              {project.labels.map((l) => (
                <span key={l.text} className="inline-flex items-center gap-2 text-xs font-bold bg-thirdary text-text-primary px-3 py-1.5 rounded-lg border border-text-secondary/10 uppercase tracking-wider">
                  <span aria-hidden>{l.mark}</span>
                  {l.text}
                </span>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-2">
              {project.tech.map((t) => (
                <span key={t} className="text-xs font-bold bg-background text-text-secondary px-3 py-1.5 rounded-lg border border-text-secondary/20 uppercase tracking-wider">
                  {t}
                </span>
              ))}
            </div>

            {project.liveDemoUrl && (
              <a href={project.liveDemoUrl} target="_blank" rel="noopener noreferrer" className="mt-10 inline-flex w-fit items-center gap-3 px-8 py-4 bg-text-primary text-background rounded-xl font-bold tracking-widest text-sm uppercase hover:-translate-y-1 transition-transform duration-300">
                Live Demo
              </a>
            )}
          </div>

          {/* Right: gallery */}
          <div className="lg:col-span-3">
            {screenshots.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {screenshots.map((s, i) => (
                  <button key={s.src} type="button" onClick={() => setZoom(true)} onContextMenu={(e) => e.preventDefault()} className={`text-left cursor-zoom-in group/shot ${i === 0 ? "sm:col-span-2" : ""}`}>
                    <div className="relative aspect-16/10 overflow-hidden rounded-2xl border border-text-secondary/20 bg-text-secondary/5 group-hover/shot:border-text-primary/40 transition-colors">
                      <Image src={s.src} alt={`${project.title}, ${s.caption}`} fill sizes="(max-width: 1024px) 100vw, 60vw" draggable={false} className="object-cover object-top pointer-events-none" />
                    </div>
                    <p className="mt-2 text-xs font-bold tracking-widest text-text-secondary uppercase">{s.caption}</p>
                  </button>
                ))}
              </div>
            ) : (
              <div className="relative aspect-16/10 rounded-2xl border border-text-secondary/20 bg-text-secondary/5 grid place-items-center overflow-hidden">
                <div className="text-center px-6">
                  <p className="text-4xl md:text-6xl font-black tracking-tighter text-text-primary">FACTSCOPE</p>
                  <p className="mt-3 text-sm font-bold text-text-secondary">{project.tagline}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </FadeUp>

      {/* Case study details */}
      <div className="max-w-7xl mx-auto px-6 md:px-12 mt-16 md:mt-24 grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-16">
        <FadeUp>
          <div>
            <span className="text-xs font-bold tracking-widest text-text-secondary uppercase block mb-4">Latar Belakang</span>
            <p className="text-base text-text-secondary font-medium leading-relaxed">{project.problem}</p>
            <span className="text-xs font-bold tracking-widest text-text-secondary uppercase block mt-10 mb-4">Prinsip</span>
            <p className="text-base text-text-secondary font-medium leading-relaxed">{project.principle}</p>
          </div>
        </FadeUp>
        <FadeUp>
          <div>
            <span className="text-xs font-bold tracking-widest text-text-secondary uppercase block mb-4">Cara Kerja</span>
            <ol className="space-y-5">
              {project.steps.map((s, i) => (
                <li key={s.title} className="flex gap-4">
                  <span className="text-sm font-black text-text-primary tabular-nums pt-0.5">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <p className="font-bold text-text-primary">{s.title}</p>
                    <p className="text-sm text-text-secondary font-medium leading-relaxed mt-1">{s.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </FadeUp>
      </div>

      <FadeUp>
        <div className="max-w-7xl mx-auto px-6 md:px-12 mt-16">
          <span className="text-xs font-bold tracking-widest text-text-secondary uppercase block mb-5">Key Features</span>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {project.features.map((f) => (
              <li key={f} className="flex items-start bg-thirdary/50 p-4 rounded-xl border border-text-secondary/5">
                <span className="text-text-primary mr-3 font-black">&rarr;</span>
                <span className="text-sm font-bold text-text-primary leading-relaxed">{f}</span>
              </li>
            ))}
          </ul>
        </div>
      </FadeUp>

      <FadeUp>
        <div className="max-w-7xl mx-auto px-6 md:px-12 mt-16">
          <span className="text-xs font-bold tracking-widest text-text-secondary uppercase block mb-5">Keputusan Teknis</span>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {project.engineering.map((e) => (
              <div key={e.title} className="p-5 rounded-xl border border-text-secondary/20 bg-background">
                <p className="font-bold text-text-primary">{e.title}</p>
                <p className="text-sm text-text-secondary font-medium leading-relaxed mt-2">{e.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </FadeUp>


        <FadeUp>
          <div className="mt-16 flex justify-center w-full px-6">
            <a href="https://github.com/Jssena-project" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-3 px-8 py-4 bg-background border border-text-secondary/20 text-text-primary hover:border-text-primary hover:bg-text-primary hover:text-background rounded-xl font-bold tracking-widest text-sm uppercase transition-all duration-300 ease-out group hover:-translate-y-1.5 hover:scale-[1.02] shadow-sm hover:shadow-xl">
              <span>View More Project</span>
              <svg className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          </div>
        </FadeUp>

      <AnimatePresence>
        {zoom && screenshots.length > 0 && <CertLightbox images={screenshots.map((s) => s.src)} title={project.title} onClose={() => setZoom(false)} />}
      </AnimatePresence>
    </section>
  )
}
