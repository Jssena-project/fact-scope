"use client"
import FadeDown from "@/components/animations/FadeDown"
import FadeUp from "@/components/animations/FadeUp"

export default function TechStack() {
  return (
    <section id="techstack" className="w-full max-w-7xl mx-auto py-10 md:py-32 cursor-default bg-background relative border-t border-text-secondary/10 overflow-hidden">
      <FadeDown>
        <div className="max-w-7xl mx-auto px-6 md:px-12 mb-6 md:mb-24 w-full text-left">
          <h2 className="text-sm font-bold tracking-[0.2em] text-text-secondary uppercase mb-4">Skills & Tools</h2>
          <h3 className="text-4xl md:text-5xl lg:text-6xl font-black text-text-primary tracking-tighter">My Toolkit</h3>
        </div>
      </FadeDown>

      <div className="max-w-7xl mx-auto px-6 md:px-12 flex flex-col gap-6 md:gap-16">
        {techCategories.map((category, idx) => (
          <div key={idx} className="flex flex-col md:flex-row gap-3 md:gap-16 items-start">
            <div className="md:w-1/3">
              <FadeDown delay={idx * 0.1}>
                <h4 className="text-lg md:text-2xl font-black text-text-primary tracking-tight mb-0 md:mb-2">{category.title}</h4>
                <p className="hidden md:block text-text-secondary font-medium text-sm">{category.description}</p>
              </FadeDown>
            </div>
            <div className="md:w-2/3 grid grid-cols-4 gap-2 md:gap-4 w-full">
              {category.technologies.map((tech, techIdx) => (
                <FadeUp key={techIdx} delay={idx * 0.1 + techIdx * 0.05}>
                  <div className="group flex flex-col items-center justify-center p-2 md:p-6 bg-thirdary/20 hover:bg-thirdary/50 border border-text-secondary/10 hover:border-text-primary/50 rounded-xl md:rounded-2xl transition-all duration-300 hover:-translate-y-2 h-full">
                    <div className="w-6 h-6 md:w-12 md:h-12 mb-1 md:mb-4 transition-colors flex items-center justify-center pointer-events-none">
                      {tech.svg ? (
                        tech.svg.startsWith("<") ? (
                          <div className="w-full h-full" dangerouslySetInnerHTML={{ __html: tech.svg }} />
                        ) : (
                          <img src={tech.svg} alt={tech.name} className="w-full h-full tech-icon-img" />
                        )
                      ) : (
                        <div className="w-full h-full flex items-center justify-center font-bold text-xl bg-thirdary/50 rounded-lg">{tech.name.charAt(0)}</div>
                      )}
                    </div>
                    <span className="text-[10px] leading-tight md:text-sm md:leading-normal font-bold text-text-primary text-center">{tech.name}</span>
                  </div>
                </FadeUp>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

const techCategories = [
  { title: "Data & Office", description: "Alat yang saya pakai untuk mengatur, menganalisis, dan menyajikan data.", technologies: [{ name: "Excel" }, { name: "Google Sheets" }, { name: "Word" }, { name: "PowerPoint" }] },
  { title: "Web", description: "Membuat website yang sederhana dan berguna.", technologies: [{ name: "HTML5", svg: "./icons/html.svg" }, { name: "CSS3", svg: "./icons/css.svg" }, { name: "Next.js", svg: "./icons/nextjs.svg" }, { name: "Apps Script" }] },
  { title: "Tools & Workflow", description: "Desain, kolaborasi, dan deployment.", technologies: [{ name: "GitHub", svg: "./icons/github.svg" }, { name: "Vercel" }, { name: "Canva" }, { name: "Google Workspace" }] },
]
