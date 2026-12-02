"use client"
import { useRef, useState } from "react"
import Image from "next/image"
import { AnimatePresence } from "motion/react"
import FadeDown from "@/components/animations/FadeDown"
import CertLightbox from "@/components/CertLightbox"

type Key = "projects" | "certificates" | "awards"
type Item = { title: string; sub: string; date?: string; img?: string; imgs?: string[] }

const data: Record<Key, Item[]> = {
  projects: [
    { title: "FactScope", sub: "AI Fact-Checking Web App & Browser Extension", date: "2026" },
  ],
  certificates: [
    { title: "Bootcamp Data Analyst", sub: "Karirnex by PT Ebiz Karisma Internasional, Intermediate", date: "2, 4, 7 & 9 Sep 2026", img: "/images/certs/karirnex.jpg", imgs: ["/images/certs/karirnex.jpg", "/images/certs/karirnex-2.jpg"] },
    { title: "Staff Operation, 15th English Parade", sub: "Universitas Brawijaya", date: "Apr - May 2025", img: "/images/certs/english-parade.jpg" },
    { title: "Introduction to MS Excel", sub: "Simplilearn SkillUP", date: "6 Nov 2026", img: "/images/certs/introduction-excel.jpg" },
    { title: "Excel Automation using ChatGPT", sub: "Simplilearn SkillUP", date: "6 Nov 2026", img: "/images/certs/excel-automation-chatgpt.jpg" },
    { title: "Excel Dashboard for Beginners", sub: "Simplilearn SkillUP", date: "6 Nov 2026", img: "/images/certs/excel-dashboard.jpg" },
  ],
  awards: [{ title: "Finalist, Semar Entrepreneur 2026", sub: "Business Model Canvas Competition, BEM Universitas Sebelas Maret, 4th Place", date: "2026", img: "/images/certs/semar-finalis.jpg" }],
}
const labels: Record<Key, string> = { projects: "Projects", certificates: "Certificates", awards: "Awards" }

export default function Archive() {
  const [tab, setTab] = useState<Key>("certificates")
  const [zoom, setZoom] = useState<Item | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const scrollList = (dir: number) => {
    const el = listRef.current
    if (el) el.scrollBy({ left: dir * Math.max(280, el.clientWidth * 0.8), behavior: "smooth" })
  }

  return (
    <section id="archive" className="w-full max-w-7xl mx-auto py-16 md:py-32 cursor-default bg-background relative border-t border-text-secondary/10 overflow-hidden">
      <FadeDown>
        <div className="max-w-7xl mx-auto px-6 md:px-12 mb-10 md:mb-16 w-full text-left">
          <h2 className="text-sm font-bold tracking-[0.2em] text-text-secondary uppercase mb-4">Archive</h2>
          <h3 className="text-4xl md:text-5xl lg:text-6xl font-black text-text-primary tracking-tighter">Certificates, Projects & Awards</h3>
        </div>
      </FadeDown>

      <div id="archive-list" className="px-6 md:px-12">
        <div className="flex justify-center mb-8">
        <div className="inline-flex p-1 rounded-2xl border border-text-secondary/20 bg-text-secondary/5">
          {(["certificates", "projects", "awards"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-colors ${tab === t ? "bg-text-primary text-background" : "text-text-secondary hover:text-text-primary"}`}
            >
              {labels[t]}
            </button>
          ))}
        </div>
        </div>
        <div className="relative w-full md:w-fit max-w-full mx-auto">
        {data[tab].length > 1 && (
          <button type="button" aria-label="Previous" onClick={() => scrollList(-1)} className="absolute left-1 md:left-3 top-[34%] -translate-y-1/2 z-10 w-9 h-9 md:w-11 md:h-11 rounded-full bg-background/90 border border-text-secondary/30 text-text-primary grid place-items-center shadow-lg hover:bg-text-primary hover:text-background transition-colors">
            <svg className="w-4 h-4 md:w-5 md:h-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
        )}
        <div ref={listRef} className="flex gap-4 md:gap-6 overflow-x-auto snap-x snap-mandatory pb-4 px-[7%] md:px-0 w-full md:w-fit max-w-full mx-auto">
          {data[tab].map((it) => (
            <button
              key={it.title}
              onClick={() => it.img && tab !== "projects" && setZoom(it)}
              className={`snap-center md:snap-start shrink-0 w-full md:w-[360px] text-left rounded-2xl border border-text-secondary/20 bg-background overflow-hidden hover:border-text-primary/40 transition-colors ${it.img && tab !== "projects" ? "cursor-zoom-in" : "cursor-default"}`}
            >
              <div className="relative aspect-1414/1000 bg-text-secondary/10" onContextMenu={(e) => e.preventDefault()}>
                {it.img ? (
                  <Image src={it.img} alt={it.title} fill sizes="(max-width: 768px) 300px, 360px" draggable={false} className="object-cover pointer-events-none" />
                ) : (
                  <div className="absolute inset-0 grid place-items-center p-6 text-center text-xl font-black text-text-primary">{it.title}</div>
                )}
              </div>
              <div className="p-5">
                <h4 className="font-bold text-text-primary">{it.title}</h4>
                <p className="text-sm font-medium text-text-secondary mt-1">{it.sub}</p>
                {it.date && <p className="text-xs font-semibold text-text-secondary/80 mt-3">{it.date}</p>}
              </div>
            </button>
          ))}
        </div>
        {data[tab].length > 1 && (
          <button type="button" aria-label="Next" onClick={() => scrollList(1)} className="absolute right-1 md:right-3 top-[34%] -translate-y-1/2 z-10 w-9 h-9 md:w-11 md:h-11 rounded-full bg-background/90 border border-text-secondary/30 text-text-primary grid place-items-center shadow-lg hover:bg-text-primary hover:text-background transition-colors">
            <svg className="w-4 h-4 md:w-5 md:h-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M9 18l6-6-6-6" /></svg>
          </button>
        )}
        </div>
      </div>

      <AnimatePresence>
        {zoom && zoom.img && <CertLightbox images={zoom.imgs ?? [zoom.img]} title={zoom.title} onClose={() => setZoom(null)} />}
      </AnimatePresence>
    </section>
  )
}
