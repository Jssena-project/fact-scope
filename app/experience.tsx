"use client"
import { useRef, useState } from "react"
import Protected from "@/components/Protected"
import CertLightbox from "@/components/CertLightbox"
import { motion, useScroll, useSpring } from "framer-motion"
import FadeDown from "@/components/animations/FadeDown"

interface ExperienceItem {
  id: number
  company: string
  role: string
  date: string
  description: string | string[]
  skills: string[]
  certificate?: string | string[]
}

const experiences: ExperienceItem[] = [
  { id: 1, company: "15th English Parade", role: "Staff Operation", date: "Apr 2025 - May 2025", description: [
      "Supported the execution of a national-level English competition.",
      "Managed the operational and logistical needs of the event.",
      "Served as the Zoom administrator, setting up and managing the Zoom sessions so the online program ran smoothly.",
      "Coordinated with cross-division committees throughout preparation and execution.",
    ], skills: ["Zoom", "Operations", "Event Support"] },
  { id: 2, company: "Lingkarpreneur", role: "Creative Income Staff", date: "Jul 2026 - Oct 2026", description: [
      "Raised program funds through danusan (food and merchandise sales) and event booth sales.",
      "Responsible for handy-talkie (HT) communications at the final event to keep committee coordination running smoothly.",
    ], skills: ["Fundraising", "Sales", "Communication"] },
]

const courses: ExperienceItem[] = [
  { id: 11, company: "Karirnex by PT Ebiz Karisma Internasional", role: "Data Analyst Bootcamp", date: "2, 4, 7 & 9 Sep 2026", description: [
      "Completed a 15-hour online bootcamp with an Intermediate predicate.",
      "Covered data formatting and cleansing, SQL with Google BigQuery, Python with Google Colab, and dashboards with Power BI.",
      "Included a 3-hour mini project.",
    ], skills: ["SQL", "Python", "Power BI"] },
  { id: 13, company: "Digital Skola", role: "Data Entry Bootcamp", date: "Bootcamp", description: "Practiced fast, accurate data entry and data handling workflows.", skills: ["Data Entry", "Excel"] },
  { id: 14, company: "Rakamin Academy in collaboration with Kimia Farma", role: "Big Data Analytics Project Based Internship Program", date: "Internship", description: [
      "Analyzed real Kimia Farma pharmaceutical sales data to identify trends and evaluate performance across branches and periods.",
      "Presented the results as a sales dashboard with business recommendations in the final project.",
    ], skills: ["Data Analysis", "Dashboard", "Business Insight"] },
]

function ExperienceBlock({ id, kicker, title, items, tight }: { id: string; kicker: string; title: string; items: ExperienceItem[]; tight?: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [cert, setCert] = useState<{ srcs: string[]; title: string } | null>(null)

  // Track scroll position of the entire section
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start center", "end center"],
  })

  // Add a slight spring physics to the line growth for smoothness
  const scaleY = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  })

  return (
    <section id={id} className={`w-full max-w-7xl mx-auto ${tight ? "pt-4 pb-16 md:pt-8 md:pb-32" : "py-16 md:py-32 border-t border-text-secondary/10"} cursor-default bg-background relative`} ref={containerRef}>
      <FadeDown>
        <div className="max-w-7xl mx-auto px-6 md:px-12 mb-10 md:mb-24 w-full text-left">
          <h2 className="text-sm font-bold tracking-[0.2em] text-text-secondary uppercase mb-4">{kicker}</h2>
          <h3 className="text-4xl md:text-5xl lg:text-6xl font-black text-text-primary tracking-tighter">{title}</h3>
        </div>
      </FadeDown>

      <div className="max-w-7xl mx-auto px-6 md:px-12 relative group/list flex flex-col">
        {items.map((exp, index) => {
          return (
            <motion.div key={exp.id} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-100px" }} transition={{ duration: 0.8, delay: index * 0.1 }} className="group/item relative grid grid-cols-1 md:grid-cols-4 gap-4 md:gap-8 p-6 md:p-8 -mx-6 md:-mx-8 rounded-2xl transition-all duration-500 hover:!opacity-100 hover:!blur-none group-hover/list:opacity-40 group-hover/list:blur-[2px] hover:bg-text-secondary/5 hover:shadow-lg border border-transparent hover:border-text-secondary/10">
              
              {/* Left Column: Date */}
              <div className="md:col-span-1 pt-1 md:pt-2">
                <span className="text-xs font-bold tracking-widest text-text-secondary uppercase">{exp.date}</span>
              </div>

              {/* Right Column: Details */}
              <div className="md:col-span-3 flex flex-col">
                <h4 className="text-2xl font-bold text-text-primary tracking-tight mb-1 group-hover/item:text-text-primary transition-colors">{exp.role}</h4>
                <h5 className="text-sm font-bold text-text-secondary tracking-wide uppercase mb-6">{exp.company}</h5>

                {Array.isArray(exp.description) ? (
                  <ul className="list-disc pl-5 space-y-2 text-base text-text-secondary font-medium leading-relaxed mb-6 marker:text-text-secondary/60">
                    {exp.description.map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-base text-text-secondary font-medium leading-relaxed mb-6">{exp.description}</p>
                )}

                <div className="flex flex-wrap gap-2">
                  {exp.skills.map((skill, i) => (
                    <span key={i} className="text-xs font-bold bg-background md:bg-thirdary text-text-primary px-3 py-1.5 rounded-lg border border-text-secondary/10 uppercase tracking-wider group-hover/item:bg-background transition-colors duration-300">
                      {skill}
                    </span>
                  ))}
                </div>

                {exp.certificate && (
                  <button type="button" onClick={() => setCert({ srcs: Array.isArray(exp.certificate) ? exp.certificate : [exp.certificate as string], title: `${exp.role}, ${exp.company}` })} className="mt-8 block w-full max-w-sm text-left cursor-zoom-in group/cert">
                    <p className="text-xs font-bold tracking-widest text-text-secondary uppercase mb-3">Certificate</p>
                    <Protected src={Array.isArray(exp.certificate) ? exp.certificate[0] : exp.certificate} alt={`Certificate, ${exp.company}`} width={1200} height={848} className="w-full h-auto rounded-xl border border-text-secondary/20 group-hover/cert:border-text-primary/40 transition-colors" />
                  </button>
                )}
              </div>
            </motion.div>
          )
        })}
      </div>
      {cert && <CertLightbox images={cert.srcs} title={cert.title} onClose={() => setCert(null)} />}
    </section>
  )
}

export default function Experience() {
  return (
    <>
      <ExperienceBlock id="experience" kicker="Career Path" title="Organizational Experience" items={experiences} />
      <ExperienceBlock id="learning" kicker="Learning Path" title="Courses & Bootcamps" items={courses} tight />
    </>
  )
}
