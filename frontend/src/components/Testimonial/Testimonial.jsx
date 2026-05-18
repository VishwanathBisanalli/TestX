// src/components/Testimonial.jsx
import React, { useEffect, useRef, useState } from 'react';
import { FaStar, FaQuoteLeft, FaCar, FaRoad, FaKey, FaMapMarkerAlt } from 'react-icons/fa';
import { GiSteeringWheel } from 'react-icons/gi';
import testimonials from './Testimonialdata';
import { testimonialStyles as styles } from '../../assets/dummyStyles';

const Testimonial = () => {
  const [isVisible, setIsVisible] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
          }
        });
      },
      { threshold: 0.1 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      if (containerRef.current) {
        observer.unobserve(containerRef.current);
      }
    };
  }, []);

  return (
    <div className={styles.container}>
      <div className={styles.innerContainer}>
        {/* Header */}
        <div className={styles.headerContainer}>
          <div className={styles.badge}>
            <FaCar className={`${styles.quoteIcon} mr-2`} />
            <span className={styles.badgeText}>Customer Experiences</span>
          </div>

          <h1 className={styles.title}>
            Premium <span className={styles.accentText}>Drive</span> Experiences
          </h1>

          <div className={styles.dividerContainer}>
            <div className={styles.dividerLine} />
            <GiSteeringWheel className={`${styles.accentText} mx-4`} size={24} />
            <div className={styles.dividerLine} />
          </div>

          <p className={styles.subtitle}>
            Hear from our valued customers about their journey with our premium fleet
          </p>
        </div>

        {/* Testimonial Cards */}
        <div ref={containerRef} className={styles.grid}>
          {testimonials.map((t, index) => {
            const shape = styles.cardShapes[index % styles.cardShapes.length];
            const IconComponent = styles.icons[index % styles.icons.length];

            return (
              <div
                key={t.id}
                className={`${styles.card} testimonial-card`}
                style={{
                  clipPath: "polygon(0% 10%, 10% 0%, 100% 0%, 100% 90%, 90% 100%, 0% 100%)",
                  background: "linear-gradient(145deg, rgba(30,30,40,0.8), rgba(20,20,30,0.8))",
                  backdropFilter: "blur(10px)",
                  border: "1px solid rgba(100,100,120,0.2)",
                  boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
                  animationDelay: `${index * 0.15}s`,
                  opacity: isVisible ? 1 : 0,
                  transform: isVisible ? 'translateY(0) scale(1)' : 'translateY(50px) scale(0.9)',
                  transition: `all 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) ${index * 0.15}s`
                }}
              >
              <div className={styles.cardContent}>
                <div className="flex justify-between items-start mb-6">
                  <FaQuoteLeft className={`${styles.quoteIcon} quote-icon`} size={28} />

                  {/* Rating */}
                  <div className={`${styles.ratingContainer} rating-container`}>
                    {[...Array(5)].map((_, i) => (
                      <FaStar
                        key={i}
                        className={`${i < t.rating ? styles.accentText : 'text-gray-700'} ${styles.star}`}
                        size={18}
                        style={{
                          animationDelay: `${0.3 + i * 0.1}s`,
                          animation: 'starPop 0.4s ease-out forwards',
                          opacity: isVisible ? 1 : 0
                        }}
                      />
                    ))}
                  </div>
                </div>

                <p className={`${styles.comment} comment-text`}>
                  "{t.comment}"
                </p>

                <div className={styles.carInfo}>
                  <GiSteeringWheel className={styles.carIcon} size={20} />
                  <span className={styles.carText}>
                    {t.car}
                  </span>
                </div>

                <div className={`${styles.authorContainer} author-section`}>
                  <div className={styles.avatar}>
                    {t.name.charAt(0)}
                  </div>
                  <div className={styles.authorInfo}>
                    <h3 className={styles.authorName}>
                      {t.name}
                    </h3>
                    <p className={styles.authorRole}>
                      {t.role}
                    </p>
                  </div>
                </div>
              </div>

              {/* Decorative Corner */}
              <div className={styles.decorativeCorner}></div>

              {/* Pattern Icon */}
              <div className={styles.patternIcon}>
                <IconComponent size={36} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Stats Section */}
      <div className={styles.statsContainer}>
        <div className={styles.statsGrid}>
          <div className={styles.statItem}>
            <div className={styles.statValue(styles.statColors.value[0])}>10K+</div>
            <div className={styles.statLabel(styles.statColors.label[0])}>
              Happy Customers
            </div>
          </div>

          <div className={styles.statItem}>
            <div className={styles.statValue(styles.statColors.value[1])}>250+</div>
            <div className={styles.statLabel(styles.statColors.label[1])}>
              Luxury Vehicles
            </div>
          </div>

          <div className={styles.statItem}>
            <div className={styles.statValue(styles.statColors.value[2])}>24/7</div>
            <div className={styles.statLabel(styles.statColors.label[2])}>
              Support
            </div>
          </div>

          <div className={styles.statItem}>
            <div className={styles.statValue(styles.statColors.value[3])}>50+</div>
            <div className={styles.statLabel(styles.statColors.label[3])}>
              Locations
            </div>
          </div>
        </div>
      </div>

      {/* Call to Action */}
      <div className={styles.ctaContainer}>
        <h2 className={styles.ctaTitle}>Ready for Your Premium Experience?</h2>
        <p className={styles.ctaText}>
          Join thousands of satisfied customers who have experienced our premium fleet and exceptional service.
        </p>
        <a href='/cars' className={styles.ctaButton}>
          Book Your Luxury Ride
        </a>
      </div>
    </div>

    {/* Bottom Decorative Elements */}
    <div className={styles.bottomGradient}></div>

    <style>{`
      .testimonial-card {
        animation: fadeInUp 0.8s ease-out forwards;
      }

      .testimonial-card:hover {
        animation: cardFloat 3s ease-in-out infinite;
        transform: translateY(-8px) scale(1.02) !important;
      }

      @keyframes fadeInUp {
        from {
          opacity: 0;
          transform: translateY(50px) scale(0.9);
        }
        to {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
      }

      @keyframes cardFloat {
        0%, 100% {
          transform: translateY(-8px) scale(1.02);
        }
        50% {
          transform: translateY(-12px) scale(1.02);
        }
      }

      .testimonial-card .rating-container {
        animation: starPop 0.6s ease-out forwards;
        animation-delay: 0.3s;
        opacity: 0;
      }

      .testimonial-card:hover .rating-container {
        animation: starPop 0.6s ease-out forwards;
      }

      @keyframes starPop {
        from {
          opacity: 0;
          transform: scale(0.5);
        }
        to {
          opacity: 1;
          transform: scale(1);
        }
      }

      .testimonial-card .quote-icon {
        animation: quoteSpin 0.8s ease-out forwards;
        animation-delay: 0.2s;
        opacity: 0;
        transform: rotate(-180deg);
      }

      .testimonial-card:hover .quote-icon {
        animation: quoteSpin 0.8s ease-out forwards;
      }

      @keyframes quoteSpin {
        from {
          opacity: 0;
          transform: rotate(-180deg) scale(0.5);
        }
        to {
          opacity: 1;
          transform: rotate(0deg) scale(1);
        }
      }

      .testimonial-card .comment-text {
        animation: textFadeIn 0.8s ease-out forwards;
        animation-delay: 0.4s;
        opacity: 0;
      }

      @keyframes textFadeIn {
        from {
          opacity: 0;
          transform: translateX(-20px);
        }
        to {
          opacity: 1;
          transform: translateX(0);
        }
      }

      .testimonial-card .author-section {
        animation: slideInLeft 0.6s ease-out forwards;
        animation-delay: 0.6s;
        opacity: 0;
        transform: translateX(-30px);
      }

      @keyframes slideInLeft {
        from {
          opacity: 0;
          transform: translateX(-30px);
        }
        to {
          opacity: 1;
          transform: translateX(0);
        }
      }
    `}</style>
  </div>
  );
};

export default Testimonial;