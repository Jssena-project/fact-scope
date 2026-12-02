import ScrollVelocity from "@/components/ScrollVelocity"
import FadeDown from "@/components/animations/FadeDown"
import Fade from "@/components/animations/Fade"
import FadeLeft from "@/components/animations/FadeLeft"
import Image from "next/image"

export default function About() {
  const velocity = 50

  return (
    <>
      <section id="about" className="w-full max-w-7xl mx-auto py-16 md:py-32 cursor-default bg-background overflow-hidden border-t border-text-secondary/10">
        <FadeDown>
          <div className="max-w-7xl mx-auto px-6 md:px-12 mb-10 md:mb-24 w-full text-left">
            <h2 className="text-sm font-bold tracking-[0.2em] text-text-secondary uppercase mb-4">Discover</h2>
            <h3 className="text-4xl md:text-5xl lg:text-6xl font-black text-text-primary tracking-tighter">About Me</h3>
          </div>
        </FadeDown>

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20 px-6 md:px-12">
          
          <div className="lg:col-span-5 hidden lg:flex flex-col items-center lg:items-center justify-center relative">
            <div className="w-full max-w-[350px] lg:max-w-[450px] relative">
              <Fade>
                <div className="relative z-10 p-2 bg-background border border-text-secondary/10 rounded-3xl shadow-2xl overflow-hidden aspect-[4/5] w-full group transition-all duration-500 hover:shadow-[0_20px_40px_-5px_rgb(0,0,0,0.15)] dark:hover:shadow-[0_20px_40px_-5px_rgba(255,255,255,0.05)] hover:-translate-y-1">
                  <Image 
                    src="/images/hero.jpg" 
                    alt="Surya Jagad Sasena" 
                    fill 
                    className="object-cover transition-all duration-700 scale-100 group-hover:scale-105 grayscale group-hover:grayscale-0 hover:grayscale-0" 
                    sizes="(max-width: 1024px) 100vw, 500px"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-background/80 to-transparent opacity-60 group-hover:opacity-20 transition-opacity duration-500 rounded-3xl"></div>
                </div>
              </Fade>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-center">
            <div className="grid grid-cols-2 gap-4 md:gap-16">
              <div className="flex flex-col">
                <Fade>
                  <h4 className="text-sm md:text-xl font-bold text-text-primary mb-3 md:mb-4 flex items-center border-b border-text-secondary/20 pb-2 md:pb-4">Who Am I</h4>
                  <p className="text-[11px] md:text-base text-text-secondary leading-relaxed font-medium mb-4">Saya memiliki ketertarikan pada teknologi dan informasi, khususnya dalam memahami bagaimana suatu sistem bekerja dan dimanfaatkan untuk mendukung berbagai aktivitas. Saya senang mengeksplorasi hal-hal baru, mempelajari berbagai pendekatan, serta menemukan cara yang lebih efektif dalam melakukan sesuatu.</p>
                  <p className="text-[11px] md:text-base text-text-secondary leading-relaxed font-medium">Rasa ingin tahu tersebut mendorong saya untuk terus memperluas wawasan, mengembangkan kemampuan, dan terbuka terhadap berbagai peluang serta tantangan baru.</p>
                </Fade>
              </div>
              
              <div className="flex flex-col">
                <Fade>
                  <h4 className="text-sm md:text-xl font-bold text-text-primary mb-3 md:mb-4 flex items-center border-b border-text-secondary/20 pb-2 md:pb-4">My Approach</h4>
                  <p className="text-[11px] md:text-base text-text-secondary leading-relaxed font-medium mb-4">Saya mengutamakan pemahaman yang baik terhadap setiap permasalahan sebelum menentukan langkah penyelesaiannya. Dalam bekerja, saya berusaha berpikir secara analitis, memperhatikan detail, dan mempertimbangkan berbagai pendekatan untuk menemukan solusi yang sesuai.</p>
                  <p className="text-[11px] md:text-base text-text-secondary leading-relaxed font-medium">Saya juga terbuka terhadap masukan, perubahan, dan hal-hal baru yang dapat membantu meningkatkan kualitas pekerjaan. Kemauan untuk terus belajar dan kemampuan beradaptasi menjadi bagian penting dalam proses pengembangan diri.</p>
                </Fade>
              </div>
            </div>

            <div className="mt-16 md:mt-20">
              <Fade>
                <h4 className="text-lg md:text-xl font-bold text-text-primary mb-8 border-b border-text-secondary/20 pb-4 border-l-4 border-l-text-primary pl-4">Personal Details</h4>
              </Fade>

              <div className="grid grid-cols-2 gap-y-4 gap-x-3 md:gap-x-10 md:gap-y-6 max-w-sm mx-auto md:max-w-none md:mx-0">
                <FadeLeft delay={0.1}>
                  <div className="flex flex-col p-2 -m-2 rounded-xl transition-colors duration-300 hover:bg-thirdary/40">
                    <span className="text-[10px] md:text-xs uppercase tracking-wider md:tracking-widest font-bold text-text-secondary mb-0.5 md:mb-1">Name</span>
                    <span className="text-xs md:text-base font-semibold text-text-primary break-all md:break-normal">Surya Jagad Sasena</span>
                  </div>
                </FadeLeft>

                <FadeLeft delay={0.2}>
                  <div className="flex flex-col p-2 -m-2 rounded-xl transition-colors duration-300 hover:bg-thirdary/40">
                    <span className="text-[10px] md:text-xs uppercase tracking-wider md:tracking-widest font-bold text-text-secondary mb-0.5 md:mb-1">Location</span>
                    <span className="text-xs md:text-base font-semibold text-text-primary break-all md:break-normal">Malang, Indonesia</span>
                  </div>
                </FadeLeft>

                <FadeLeft delay={0.3}>
                  <div className="flex flex-col p-2 -m-2 rounded-xl transition-colors duration-300 hover:bg-thirdary/40">
                    <span className="text-[10px] md:text-xs uppercase tracking-wider md:tracking-widest font-bold text-text-secondary mb-0.5 md:mb-1">Phone</span>
                    <span className="text-xs md:text-base font-semibold text-text-primary break-all md:break-normal">+62 858-5568-5492</span>
                  </div>
                </FadeLeft>

                <FadeLeft delay={0.4}>
                  <div className="flex flex-col p-2 -m-2 rounded-xl transition-colors duration-300 hover:bg-thirdary/40">
                    <span className="text-[10px] md:text-xs uppercase tracking-wider md:tracking-widest font-bold text-text-secondary mb-0.5 md:mb-1">Major</span>
                    <span className="text-xs md:text-base font-semibold text-text-primary break-all md:break-normal">Business Administration</span>
                  </div>
                </FadeLeft>

                <FadeLeft delay={0.5}>
                  <div className="flex flex-col p-2 -m-2 rounded-xl transition-colors duration-300 hover:bg-thirdary/40">
                    <span className="text-[10px] md:text-xs uppercase tracking-wider md:tracking-widest font-bold text-text-secondary mb-0.5 md:mb-1">Email</span>
                    <a href="mailto:suryajsena@gmail.com" className="text-xs md:text-base font-semibold text-text-primary break-all md:break-normal hover:text-text-secondary transition-colors underline decoration-text-secondary/30 underline-offset-4">
                      suryajsena@gmail.com
                    </a>
                  </div>
                </FadeLeft>

                <FadeLeft delay={0.6}>
                  <div className="flex flex-col p-2 -m-2 rounded-xl transition-colors duration-300 hover:bg-thirdary/40">
                    <span className="text-[10px] md:text-xs uppercase tracking-wider md:tracking-widest font-bold text-text-secondary mb-0.5 md:mb-1">Education</span>
                    <span className="text-xs md:text-base font-semibold text-text-primary break-all md:break-normal">Universitas Brawijaya</span>
                  </div>
                </FadeLeft>
              </div>
            </div>
          </div>
        </div>

        <Fade>
          <div className="mt-24 md:mt-32 pb-6 border-text-secondary/10">
            <ScrollVelocity texts={["Hello I'm Surya", "Business & Data Enthusiast"]} velocity={velocity} className="font-black tracking-tighter text-thirdary dark:text-button-hover opacity-50" />
          </div>
        </Fade>
      </section>
    </>
  )
}
