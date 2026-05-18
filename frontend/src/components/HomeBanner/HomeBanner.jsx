// src/components/HeroSleek.jsx
import React, { useEffect, useRef, useState } from "react";
import { heroStyles as styles } from "../../assets/dummyStyles";

export default function HeroSleek() {
  const wrapRef = useRef(null);
  const bgRef = useRef(null);
  const videoRef = useRef(null);
  const [mouse, setMouse] = useState({ x: 0.5, y: 0.5 });

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;

    function onMove(e) {
      const r = el.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const x = (clientX - r.left) / r.width;
      const y = (clientY - r.top) / r.height;
      setMouse({ x, y });
      el.style.setProperty("--mx", `${x}`);
      el.style.setProperty("--my", `${y}`);
    }

    function onLeave() {
      setMouse({ x: 0.5, y: 0.5 });
      el.style.setProperty("--mx", `0.5`);
      el.style.setProperty("--my", `0.5`);
    }

    el.addEventListener("mousemove", onMove);
    el.addEventListener("touchmove", onMove, { passive: true });
    el.addEventListener("mouseleave", onLeave);
    el.addEventListener("touchend", onLeave);

    return () => {
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("mouseleave", onLeave);
      el.removeEventListener("touchend", onLeave);
    };
  }, []);

  useEffect(() => {
    // Auto-play video when component mounts
    if (videoRef.current) {
      videoRef.current.play().catch((error) => {
        console.log("Video autoplay prevented:", error);
      });
    }
  }, []);

  const scrollToNextSection = () => {
    const nextSection = document.getElementById("home-cars-section");
    if (nextSection) {
      nextSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const maxTranslate = 14;
  const tx = (mouse.x - 0.5) * 2 * maxTranslate;
  const ty = (mouse.y - 0.5) * 2 * (maxTranslate * 0.55);

  return (
    <div className="pt-14 sm:pt-16">
      <div
        ref={wrapRef}
        className={styles.container}
        style={{ 
          ["--mx"]: 0.5, 
          ["--my"]: 0.5,
          minHeight: "calc(100vh - 3.5rem)",
          height: "calc(100vh - 3.5rem)"
        }}
      >
        {/* Video Background */}
        <div
          ref={bgRef}
          className={styles.background}
          style={{
            transform: `translate3d(${tx * 0.55}px, ${
              ty * 0.55
            }px, 0) scale(1.03)`,
            transition: "transform 220ms cubic-bezier(.2,.9,.25,1)",
          }}
        >
          <video
            ref={videoRef}
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover opacity-95"
            style={{ 
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              pointerEvents: "none"
            }}
          >
            <source src="/video.mp4" type="video/mp4" />
            Your browser does not support the video tag.
          </video>

          <div className={styles.gradientOverlay} />
        </div>

        {/* Big Text Content */}
        <div className="relative z-20 flex flex-col items-center justify-center h-full px-4 sm:px-6 lg:px-8">
          <h1 className="text-center mb-4 leading-none flex flex-col items-center">
            <span className="veloura-title block text-6xl sm:text-7xl md:text-8xl lg:text-9xl xl:text-9xl font-semibold" style={{
              display: 'inline-block',
              transform: 'translateX(20px)',
              opacity: 0,
              animation: 'slideInRight 1600ms cubic-bezier(.2,.9,.25,1) forwards',
              marginBottom: '0.5rem'
            }}>
              VELOURA
            </span>

            <span className="block text-sm sm:text-base md:text-lg lg:text-xl font-light text-white/90 tracking-[0.2em] mt-4 tagline" style={{
              fontFamily: "'Poppins', sans-serif",
              fontWeight: 300,
              textShadow: "0 0 15px rgba(255, 255, 255, 0.15)",
              letterSpacing: "0.2em",
              fontStyle: "italic",
              display: 'inline-block',
              transform: 'translateX(-20px)',
              opacity: 0,
              animation: 'slideInLeft 1600ms cubic-bezier(.2,.9,.25,1) forwards',
              animationDelay: '240ms'
            }}>
              THE ULTIMATE PREMIUM CAR RENTALS
            </span>
          </h1>
          
          <style>{`
            .veloura-title {
              font-family: 'Lora', serif;
              font-weight: 500;
              letter-spacing: 0.12em;
              text-transform: uppercase;
              -webkit-text-stroke: 0.8px rgba(0,0,0,0.14);
              background-image: linear-gradient(90deg, #FFFFFF 0%, #E5E7EB 100%);
              -webkit-background-clip: text;
              background-clip: text;
              color: transparent;
              text-shadow: 0 10px 28px rgba(0,0,0,0.45), 0 4px 12px rgba(0,0,0,0.25);
              transform-origin: center left;
              -webkit-font-smoothing: antialiased;
            }

            @keyframes slideInRight {
              0% { transform: translateX(60px); opacity: 0; }
              100% { transform: translateX(0); opacity: 1; }
            }
            @keyframes slideInLeft {
              0% { transform: translateX(-60px); opacity: 0; }
              100% { transform: translateX(0); opacity: 1; }
            }
          `}</style>
        </div>

        {/* Unique Scroll Down Component - Bottom Positioned */}
        <button
          onClick={scrollToNextSection}
          className="absolute bottom-8 left-1/2 transform -translate-x-1/2 z-30 flex flex-col items-center justify-center group cursor-pointer"
          aria-label="Scroll to next section"
        >
          <div className="relative flex flex-col items-center">
            {/* Mouse Shape */}
            <div className="w-8 h-12 sm:w-10 sm:h-14 rounded-full border-2 border-white/40 group-hover:border-white/70 transition-all duration-300 flex items-start justify-center pt-2 sm:pt-3">
              {/* Scroll wheel */}
              <div className="w-1 h-2 sm:w-1.5 sm:h-3 rounded-full bg-white/60 group-hover:bg-white/90 transition-all duration-300" style={{
                animation: "scrollWheel 2s ease-in-out infinite"
              }}></div>
            </div>
            
            {/* Animated Chevrons */}
            <div className="mt-2 flex flex-col items-center space-y-1">
              <svg 
                className="w-4 h-4 text-white/50 group-hover:text-white/80 transition-colors duration-300" 
                style={{ animation: "chevron1 2s ease-in-out infinite" }}
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
              <svg 
                className="w-4 h-4 text-white/40 group-hover:text-white/70 transition-colors duration-300" 
                style={{ animation: "chevron2 2s ease-in-out infinite" }}
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>

            {/* Glow effect on hover */}
            <div className="absolute inset-0 rounded-full bg-white/0 group-hover:bg-white/5 blur-xl transition-all duration-500 -z-10"></div>
          </div>

          <style>{`
            @keyframes scrollWheel {
              0% { opacity: 0.6; transform: translateY(0); }
              50% { opacity: 1; transform: translateY(6px); }
              100% { opacity: 0.6; transform: translateY(0); }
            }
            @keyframes chevron1 {
              0%, 100% { opacity: 0.5; transform: translateY(0); }
              50% { opacity: 0.8; transform: translateY(4px); }
            }
            @keyframes chevron2 {
              0%, 100% { opacity: 0.4; transform: translateY(0); }
              50% { opacity: 0.7; transform: translateY(4px); }
            }
          `}</style>
        </button>
      </div>
    </div>
  );
}
