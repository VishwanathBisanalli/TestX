// src/components/Home.jsx
import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Users, Fuel, Gauge, CheckCircle, Zap } from "lucide-react";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import axios from "axios";
import { homeCarsStyles as styles } from "../../assets/dummyStyles";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const startOfDay = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
const daysBetween = (from, to) =>
  Math.ceil((startOfDay(to) - startOfDay(from)) / MS_PER_DAY);

const HomeCars = () => {
  const navigate = useNavigate();
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [animateCards, setAnimateCards] = useState(false);
  const badgeRef = useRef(null);
  const titleRef = useRef(null);
  const subtitleRef = useRef(null);
  const [headerInView, setHeaderInView] = useState(false);
  const [hoveredCard, setHoveredCard] = useState(null);
  const abortRef = useRef(null);

  const base = "http://localhost:5000";
  const api = axios.create({
    baseURL: base,
    headers: { Accept: "application/json" },
  });
  const limit = 6;
  const fallbackImage = `${base}/uploads/default-car.png`;

  useEffect(() => {
    const t = setTimeout(() => setAnimateCards(true), 300);
    fetchCars();
    return () => {
      clearTimeout(t);
      try {
        abortRef.current?.abort();
      } catch {}
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const target = titleRef.current || badgeRef.current;
    if (!target) return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.35) {
            setHeaderInView(true);
          } else {
            setHeaderInView(false);
          }
        });
      },
      { threshold: [0, 0.15, 0.35] }
    );
    obs.observe(target);
    return () => obs.disconnect();
  }, []);

  const fetchCars = async () => {
    setLoading(true);
    setError("");
    try {
      abortRef.current?.abort();
    } catch {}
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const res = await api.get("/api/cars", {
        params: { limit },
        signal: ctrl.signal,
      });
      setCars(res.data?.data || []);
    } catch (err) {
      const isCanceled =
        err?.code === "ERR_CANCELED" ||
        err?.name === "CanceledError" ||
        err?.message === "canceled";
      if (!isCanceled) {
        console.error("Error fetching cars:", err);
        setError(
          err?.response?.data?.message || err.message || "Failed to load cars"
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const buildImageSrc = (image) => {
    if (!image) return "";
    if (Array.isArray(image)) image = image[0];
    if (typeof image !== "string") return "";
    const t = image.trim();
    if (!t) return "";
    if (t.startsWith("http://") || t.startsWith("https://")) return t;
    if (t.startsWith("/")) return `${base}${t}`;
    return `${base}/uploads/${t}`;
  };

  const handleImageError = (e) => {
    const img = e?.target;
    if (!img) return;
    img.onerror = null;
    img.src = fallbackImage;
    img.onerror = () => {
      img.onerror = null;
      img.src = "https://via.placeholder.com/400x250.png?text=No+Image";
    };
    img.alt = img.alt || "Image not available";
    img.style.objectFit = img.style.objectFit || "cover";
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    try {
      const d = new Date(dateStr);
      const now = new Date();
      const opts =
        d.getFullYear() === now.getFullYear()
          ? { day: "numeric", month: "short" }
          : { day: "numeric", month: "short", year: "numeric" };
      return new Intl.DateTimeFormat("en-IN", opts).format(d);
    } catch {
      return dateStr;
    }
  };

  const plural = (n, singular, pluralForm) =>
    n === 1 ? `1 ${singular}` : `${n} ${pluralForm ?? singular + "s"}`;

  const computeEffectiveAvailability = (car) => {
    const today = new Date();

    if (Array.isArray(car.bookings) && car.bookings.length) {
      const overlapping = car.bookings
        .map((b) => {
          const pickup = b.pickupDate ?? b.startDate ?? b.start ?? b.from;
          const ret = b.returnDate ?? b.endDate ?? b.end ?? b.to;
          if (!pickup || !ret) return null;
          return { pickup: new Date(pickup), return: new Date(ret), raw: b };
        })
        .filter(Boolean)
        .filter(
          (b) =>
            startOfDay(b.pickup) <= startOfDay(today) &&
            startOfDay(today) <= startOfDay(b.return)
        );

      if (overlapping.length) {
        overlapping.sort((a, b) => b.return - a.return);
        return {
          state: "booked",
          until: overlapping[0].return.toISOString(),
          source: "bookings",
        };
      }
    }

    if (car.availability) {
      if (car.availability.state === "booked" && car.availability.until) {
        return {
          state: "booked",
          until: car.availability.until,
          source: "availability",
        };
      }
      if (
        car.availability.state === "available_until_reservation" &&
        Number(car.availability.daysAvailable ?? -1) === 0
      ) {
        return {
          state: "booked",
          until: car.availability.until ?? null,
          source: "availability-res-starts-today",
          nextBookingStarts: car.availability.nextBookingStarts,
        };
      }
      return { ...car.availability, source: "availability" };
    }

    return { state: "fully_available", source: "none" };
  };

  const computeAvailableMeta = (untilIso) => {
    if (!untilIso) return null;
    try {
      const until = new Date(untilIso);
      const available = new Date(until);
      available.setDate(available.getDate() + 1);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return {
        availableIso: available.toISOString(),
        daysUntilAvailable: daysBetween(today, available),
      };
    } catch {
      return null;
    }
  };

  const renderAvailabilityBadge = (rawAvailability, car) => {
    const effective = computeEffectiveAvailability(car);
    if (!effective)
      return (
        <span className="px-2 py-1 text-xs rounded-md bg-green-50 text-green-700">
          Available
        </span>
      );

    if (effective.state === "booked") {
      if (effective.until) {
        const meta = computeAvailableMeta(effective.until);
        if (meta?.availableIso) {
          return (
            <div className="flex flex-col items-end">
              <span className="px-2 py-1 text-xs rounded-md bg-red-50 text-red-700 font-semibold">
                Booked — available on {formatDate(meta.availableIso)}
              </span>
              <small className="text-xs text-gray-400 mt-1">
                until {formatDate(effective.until)}
              </small>
            </div>
          );
        }
        return (
          <div className="flex flex-col items-end">
            <span className="px-2 py-1 text-xs rounded-md bg-red-50 text-red-700 font-semibold">
              Booked
            </span>
            {effective.until && (
              <small className="text-xs text-gray-400 mt-1">
                until {formatDate(effective.until)}
              </small>
            )}
          </div>
        );
      }
      return (
        <div className="flex flex-col items-end">
          <span className="px-2 py-1 text-xs rounded-md bg-red-50 text-red-700 font-semibold">
            Booked
          </span>
        </div>
      );
    }

    if (effective.state === "available_until_reservation") {
      const days = Number(effective.daysAvailable ?? -1);
      if (!Number.isFinite(days) || days < 0) {
        return (
          <div className="flex flex-col items-end">
            <span className="px-2 py-1 text-xs rounded-md bg-amber-50 text-amber-800 font-semibold">
              Available
            </span>
            {effective.nextBookingStarts && (
              <small className="text-xs text-gray-400 mt-1">
                from {formatDate(effective.nextBookingStarts)}
              </small>
            )}
          </div>
        );
      }
      return (
        <div className="flex flex-col items-end">
          <span className="px-2 py-1 text-xs rounded-md bg-amber-50 text-amber-800 font-semibold">
            Available — reserved in {plural(days, "day")}
          </span>
          {effective.nextBookingStarts && (
            <small className="text-xs text-gray-400 mt-1">
              from {formatDate(effective.nextBookingStarts)}
            </small>
          )}
        </div>
      );
    }

    return (
      <span className="px-2 py-1 text-xs rounded-md bg-green-50 text-green-700">
        Available
      </span>
    );
  };

  const isBookDisabled = (car) => {
    const effective = computeEffectiveAvailability(car);
    if (car?.status && car.status !== "available") return true;
    if (!effective) return false;
    return effective.state === "booked";
  };

  const handleBook = (car) => {
    if (isBookDisabled(car)) return;
    navigate(`/cars/${car._id || car.id}`, { state: { car } });
  };

  const handleBookClick = (car) => {
    const disabled = isBookDisabled(car);
    const carName = `${car.make || car.name || ""} ${car.model || ""}`.trim() || car.name || "Unnamed";
    if (disabled) {
      toast.error(`${carName} is currently booked. Please check another car!`, {
        position: "top-right",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
    } else {
      handleBook(car);
    }
  };

  return (
    <div id="home-cars-section" className={styles.container}>
      <ToastContainer />
      <div className={styles.headerContainer}>
        <div className={`${styles.premiumBadge} glass-badge ${headerInView ? 'in-view' : ''}`} ref={badgeRef}>
          <Zap className="w-4 h-4 text-amber-400 mr-2" />
          <span className={styles.premiumText + (headerInView ? ' premium-in' : '')}>Premium Fleet Selection</span>
        </div>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 w-full">
          <div className="w-full text-center">
            <h1 ref={titleRef} className={styles.title + ' enter-from-left ' + (headerInView ? 'in-view' : '')}>Luxury Car Collection</h1>
            <p ref={subtitleRef} className={styles.subtitle + ' enter-from-right ' + (headerInView ? 'in-view' : '')}>
              Discover premium vehicles with exceptional performance and comfort
              for your next journey
            </p>
          </div>
        </div>
      </div>

      <div className={styles.grid}>
        {loading &&
          Array.from({ length: limit }).map((_, idx) => (
            <div
              key={`s-${idx}`}
              className={`${styles.card} border ${
                styles.borderGradients?.[
                  idx % (styles.borderGradients?.length || 1)
                ] || ""
              } opacity-50 animate-pulse`}
            >
              <div className={styles.borderOverlay}></div>
              <div className={styles.imageContainer}>
                <div className="w-full h-full bg-gray-200" />
              </div>
              <div className={styles.content}>
                <div className="h-6 bg-gray-200 rounded w-3/4 mb-2" />
                <div className="h-4 bg-gray-200 rounded w-1/4 mb-4" />
                <div className="grid grid-cols-4 gap-2">
                  <div className="h-8 bg-gray-200 rounded" />
                  <div className="h-8 bg-gray-200 rounded" />
                  <div className="h-8 bg-gray-200 rounded" />
                  <div className="h-8 bg-gray-200 rounded" />
                </div>
                <div className="h-10 bg-gray-200 rounded mt-4" />
              </div>
              <div className={styles.accentBlur}></div>
            </div>
          ))}

        {!loading && error && (
          <div className="col-span-full text-center text-red-600">{error}</div>
        )}
        {!loading && !error && cars.length === 0 && (
          <div className="col-span-full text-center">No cars found.</div>
        )}

        {!loading &&
          cars.map((car, idx) => {
            const carName =
              `${car.make || ""} ${car.model || ""}`.trim() ||
              car.name ||
              "Unnamed";
            const patternStyle =
              styles.cardPatterns && styles.cardPatterns.length
                ? styles.cardPatterns[idx % styles.cardPatterns.length]
                : "";
            const borderStyle =
              styles.borderGradients && styles.borderGradients.length
                ? styles.borderGradients[idx % styles.borderGradients.length]
                : "";
            const imageSrc = buildImageSrc(car.image) || fallbackImage;
            const transitionDelay = `${idx * 100}ms`;
            const initialTranslateY = "40px";
            const transformWhenHovered =
              hoveredCard === (car._id || car.id) ? "translateY(0px)" : "none";
            const disabled = isBookDisabled(car);

            return (
              <div
                key={car._id || car.id || idx}
                onMouseEnter={() => setHoveredCard(car._id || car.id)}
                onMouseLeave={() => setHoveredCard(null)}
                className={`${styles.card} ${patternStyle} border ${borderStyle} hover:shadow-2xl`}
                style={{
                  transformStyle: "preserve-3d",
                  transform: animateCards
                    ? transformWhenHovered
                    : `translateY(${initialTranslateY})`,
                  opacity: animateCards ? 1 : 0,
                  transition: `transform 420ms cubic-bezier(.2,.8,.2,1), opacity 420ms ease`,
                  transitionDelay,
                }}
              >
                <div className={styles.borderOverlay}></div>

                <div className={styles.priceBadge}>
                  <span className={styles.priceText}>
                    ₹{car.dailyRate ?? car.price ?? 0}/day
                  </span>
                </div>

                <div className="absolute right-4 top-4 z-20">
                  {renderAvailabilityBadge(car.availability, car)}
                </div>

                <div className={styles.imageContainer}>
                  <img
                    src={imageSrc}
                    alt={carName}
                    onError={handleImageError}
                    className={styles.carImage}
                  />
                </div>

                <div className={styles.cardContent}>
                  <div className={styles.headerRow}>
                    <div>
                      <h3 className={styles.carName}>{carName}</h3>
                      <p className={styles.carType}>
                        {car.category || "Sedan"}
                      </p>
                    </div>
                  </div>

                  <div className={styles.specsGrid}>
                    {[
                      { icon: Users, label: " Seats", value: car.seats || "4" },
                      {
                        icon: Fuel,
                        label: "",
                        value: car.fuelType || "Petrol",
                      },
                      {
                        icon: Gauge,
                        label: " kmpl",
                        value: car.mileage || "11",
                      },
                      {
                        icon: CheckCircle,
                        label: "",
                        value: "Premium",
                      },
                    ].map((spec, i) => (
                      <div key={i} className={styles.specItem}>
                        <div className={styles.specIconContainer}>
                          <spec.icon className="w-4 h-4 text-slate-400" />
                        </div>
                        <span>{spec.value}{spec.label}</span>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => handleBookClick(car)}
                    className={`${styles.bookButton} ${
                      disabled
                        ? "opacity-60 cursor-not-allowed"
                        : "hover:shadow-md"
                    }`}
                    aria-disabled={disabled}
                    title={
                      disabled
                        ? "This car is currently booked or unavailable"
                        : "Book this car"
                    }
                  >
                    <span className={styles.buttonText}>
                      {disabled ? "Unavailable" : "Book Now"}
                      <ArrowRight className={styles.buttonIcon} />
                    </span>
                  </button>
                </div>

                <div className={styles.accentBlur}></div>
              </div>
            );
          })}
      </div>
    </div>
  );
};

export default HomeCars;
