"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const dates = Array.from({ length: 7 }, (_, index) => {
  const date = new Date();
  date.setDate(date.getDate() + index);

  return {
    label: date.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
    }),
    value: [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-"),
  };
});

const times = ["09:00 AM", "10:00 AM", "11:00 AM", "02:00 PM"];

const features = [
  {
    number: "01",
    title: "Easy Scheduling",
    description:
      "Book appointments in just a few clicks without the back-and-forth.",
  },
  {
    number: "02",
    title: "Smart Management",
    description:
      "Keep your appointments organized in one simple dashboard.",
  },
  {
    number: "03",
    title: "More Control",
    description:
      "Choose a time that works for you and stay in control of your schedule.",
  },
];

export default function Home() {
  const [selectedDate, setSelectedDate] = useState(dates[0].value);
  const [selectedTime, setSelectedTime] = useState("10:00 AM");
  const [selectedService, setSelectedService] = useState(
    "Personal Consultation"
  );

  const [services, setServices] = useState([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState("");

  const [bookingConfirmed, setBookingConfirmed] = useState(false);
  const [bookingConfirmationDetails, setBookingConfirmationDetails] =
    useState(null);

  const [bookingMessage, setBookingMessage] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [isBooking, setIsBooking] = useState(false);

  const [connectionStatus, setConnectionStatus] = useState("Not tested");
  const [isTesting, setIsTesting] = useState(false);

  useEffect(() => {
    async function loadServices() {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("services")
        .select("*")
        .eq("is_active", true)
        .order("id");

      if (error) {
        setServicesError(error.message);
      } else {
        setServices(data || []);
      }

      setServicesLoading(false);
    }

    loadServices();
  }, []);

  async function handleBooking() {
    if (
      !customerName.trim() ||
      !customerEmail.trim() ||
      !customerPhone.trim()
    ) {
      setBookingMessage("Please fill in all your details.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(customerEmail.trim())) {
      setBookingMessage("Please enter a valid email address.");
      return;
    }

    const phoneRegex = /^[6-9]\d{9}$/;

    if (!phoneRegex.test(customerPhone.trim())) {
      setBookingMessage(
        "Please enter a valid 10-digit Indian mobile number."
      );
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const bookingDate = new Date(selectedDate + "T00:00:00");

    if (bookingDate < today) {
      setBookingMessage("Please select a valid future date.");
      return;
    }

    if (!selectedTime || !times.includes(selectedTime)) {
      setBookingMessage("Please select a valid appointment time.");
      return;
    }

    const selectedServiceData = services.find(
      (service) => service.name === selectedService
    );

    if (!selectedServiceData) {
      setBookingMessage("Please select a valid service.");
      return;
    }

    setIsBooking(true);
    setBookingMessage("");

    try {
      const supabase = createClient();
      const bookingReference =
  "SLT-" +
  crypto.randomUUID()
    .replace(/-/g, "")
    .slice(0, 8)
    .toUpperCase();

      const { error } = await supabase.from("bookings").insert([
        {
          
  booking_reference: bookingReference,
  
          customer_name: customerName.trim(),
          customer_email: customerEmail.trim(),
          customer_phone: customerPhone.trim(),
          service_id: selectedServiceData.id,
          booking_date: selectedDate,
          booking_time: selectedTime,
          status: "pending",
        },
      ]);

      if (error) {
        throw error;
      }

      setBookingConfirmationDetails({
         reference: bookingReference,
        name: customerName,
        email: customerEmail,
        phone: customerPhone,
        service: selectedService,
        date: selectedDate,
        time: selectedTime,
      });

      setBookingConfirmed(true);
      setBookingMessage("");

      setCustomerName("");
      setCustomerEmail("");
      setCustomerPhone("");
    } catch (error) {
      setBookingMessage("Booking failed: " + error.message);
    } finally {
      setIsBooking(false);
    }
  }

  function handleBookAnother() {
    setBookingConfirmed(false);
    setBookingConfirmationDetails(null);
    setBookingMessage("");
  }

  async function testConnection() {
    setIsTesting(true);
    setConnectionStatus("Checking connection...");

    try {
      const supabase = createClient();

      const { error } = await supabase
        .from("services")
        .select("*")
        .limit(1);

      if (
        error &&
        (error.code === "42P01" || error.code === "PGRST205")
      ) {
        setConnectionStatus(
          "Connected! The services table has not been created yet."
        );
      } else if (error) {
        setConnectionStatus("Error: " + error.message);
      } else {
        setConnectionStatus("Connected successfully!");
      }
    } catch (error) {
      setConnectionStatus("Connection failed: " + error.message);
    } finally {
      setIsTesting(false);
    }
  }
    return (
    <main>
      {/* NAVBAR */}
      <nav className="navbar">
        <a href="#" className="logo">
          slotly<span>.</span>
        </a>

        <div className="nav-links">
          <a href="#features">Features</a>
          <a href="#booking">Services</a>
          <a href="#how-it-works">How it works</a>
          <a href="#about">About</a>
        </div>

        <a href="#booking" className="nav-cta">
          Get Started ↗
        </a>
      </nav>

      {/* HERO SECTION */}
      <section className="hero">
        <div className="hero-content">
          <span className="hero-badge">✦ YOUR TIME, REIMAGINED</span>

          <h1>
            Your time.
            <br />
            Your schedule.
            <br />
            <span>Simplified.</span>
          </h1>

          <p className="hero-description">
            A smarter way to manage appointments. Discover services,
            choose your perfect time and book effortlessly.
          </p>

          <div className="hero-actions">
            <a href="#booking" className="primary-btn">
              Book an appointment ↗
            </a>

            <a href="#how-it-works" className="secondary-btn">
              Explore how it works
            </a>
          </div>
        </div>

        {/* BOOKING CARD */}
        <div className="booking-card">
          <div className="booking-card-header">
            <div>
              <span className="small-label">
                {bookingConfirmed ? "BOOKING DETAILS" : "QUICK BOOKING"}
              </span>

              <h3>
                {bookingConfirmed
                  ? "You're all set."
                  : "Make it happen."}
              </h3>
            </div>

            <span className="booking-icon">✦</span>
          </div>

          <div className="booking-card-body">
            {bookingConfirmed && bookingConfirmationDetails ? (
              /* BOOKING CONFIRMATION SCREEN */
              <div className="booking-confirmation">
                <div className="confirmation-check">✓</div>

                <h3>Booking submitted!</h3>

                <p className="confirmation-intro">
                  Thank you, {bookingConfirmationDetails.name}!
                  Your appointment request has been received.
                </p>

                <div className="confirmation-details">
                  <div>
  <span>Booking reference</span>
  <strong>{bookingConfirmationDetails.reference}</strong>
</div>
                  <div>
                    <span>Customer</span>
                    <strong>{bookingConfirmationDetails.name}</strong>
                  </div>

                  <div>
                    <span>Email</span>
                    <strong>{bookingConfirmationDetails.email}</strong>
                  </div>

                  <div>
                    <span>Phone</span>
                    <strong>{bookingConfirmationDetails.phone}</strong>
                  </div>

                  <div>
                    <span>Service</span>
                    <strong>{bookingConfirmationDetails.service}</strong>
                  </div>

                  <div>
                    <span>Date</span>
                    <strong>
                      {new Date(
                        bookingConfirmationDetails.date + "T00:00:00"
                      ).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </strong>
                  </div>

                  <div>
                    <span>Time</span>
                    <strong>{bookingConfirmationDetails.time}</strong>
                  </div>

                  <div>
                    <span>Status</span>
                    <strong className="confirmation-pending">
                      Pending approval
                    </strong>
                  </div>
                </div>

                <p className="confirmation-note">
                  Your appointment is awaiting confirmation.
                  Please wait for the service provider to approve it.
                </p>

                <button
                  type="button"
                  className="book-btn"
                  onClick={handleBookAnother}
                >
                  Book Another Appointment ↗
                </button>
              </div>
            ) : (
              /* NORMAL BOOKING FORM */
              <>
                <div className="customer-details">
                  <p className="booking-label">Your details</p>

                  <input
                    type="text"
                    placeholder="Full name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    required
                  />

                  <input
                    type="email"
                    placeholder="Email address"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    required
                  />

                  <input
                    type="tel"
                    placeholder="Phone number"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    required
                  />
                </div>

                <p className="booking-label">Select a date</p>

                <div className="date-options">
                  {dates.map((date) => (
                    <button
                      key={date.value}
                      type="button"
                      onClick={() => {
                        setSelectedDate(date.value);
                        setBookingMessage("");
                      }}
                      className={`date-option ${
                        selectedDate === date.value ? "selected" : ""
                      }`}
                    >
                      {date.label}
                    </button>
                  ))}
                </div>

                <p className="booking-label">Choose a time</p>

                <div className="time-options">
                  {times.map((time) => (
                    <button
                      key={time}
                      type="button"
                      onClick={() => {
                        setSelectedTime(time);
                        setBookingMessage("");
                      }}
                      className={`time-option ${
                        selectedTime === time ? "selected" : ""
                      }`}
                    >
                      {time}
                    </button>
                  ))}
                </div>

                <div className="booking-summary">
                  <span>Selected appointment</span>

                  <strong>
                    {dates.find(
                      (date) => date.value === selectedDate
                    )?.label}{" "}
                    · {selectedTime}
                  </strong>
                </div>

                <button
                  type="button"
                  className="book-btn"
                  onClick={handleBooking}
                  disabled={isBooking}
                >
                  {isBooking
                    ? "Submitting booking..."
                    : "Confirm Booking ↗"}
                </button>

                {bookingMessage && (
                  <p className="booking-message" role="status">
                    {bookingMessage}
                  </p>
                )}

                <button
                  type="button"
                  className="book-btn"
                  onClick={testConnection}
                  disabled={isTesting}
                >
                  {isTesting
                    ? "Testing connection..."
                    : "Test Database Connection ↗"}
                </button>

                <p className="booking-message" role="status">
                  Database status: {connectionStatus}
                </p>
              </>
            )}
          </div>
        </div>
      </section>
            {/* FEATURES */}
      <section className="features-section" id="features">
        <div className="section-heading">
          <span className="small-label">WHY SLOTLY</span>
          <h2>Less scheduling. More living.</h2>
          <p>
            Everything you need for a smoother appointment experience.
          </p>
        </div>

        <div className="features-grid">
          {features.map((feature) => (
            <div className="feature-card" key={feature.number}>
              <span className="feature-number">{feature.number}</span>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SERVICES */}
      <section className="services-section" id="booking">
        <div className="services-heading">
          <div>
            <span className="small-label">EXPLORE SERVICES</span>
            <h2>Find your perfect fit.</h2>
          </div>

          <p>
            Choose a service and start planning your next appointment.
          </p>
        </div>

        {servicesLoading ? (
          <p>Loading services...</p>
        ) : servicesError ? (
          <p>Unable to load services: {servicesError}</p>
        ) : services.length === 0 ? (
          <p>No services are currently available.</p>
        ) : (
          <div className="services-grid">
            {services.map((service, index) => (
              <button
                type="button"
                className={`service-card ${
                  selectedService === service.name
                    ? "service-selected"
                    : ""
                }`}
                key={service.id}
                onClick={() => {
                  setSelectedService(service.name);
                  setBookingMessage("");
                }}
              >
                <span className="service-number">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <span className="service-icon">
                  {["✦", "✧", "◈", "❋"][index % 4]}
                </span>

                <h3>{service.name}</h3>
                <p>{service.description}</p>

                <div className="service-bottom">
                  <span>{service.duration_minutes} mins</span>
                  <span>₹{service.price}</span>
                </div>
              </button>
            ))}
          </div>
        )}

        <p className="service-selection">
          Selected service: <strong>{selectedService}</strong>
        </p>
      </section>

      {/* HOW IT WORKS */}
      <section className="how-section" id="how-it-works">
        <div className="section-heading">
          <span className="small-label">SIMPLE BY DESIGN</span>
          <h2>Three steps. That's it.</h2>
        </div>

        <div className="how-grid">
          <div>
            <span>01</span>
            <h3>Explore</h3>
            <p>Browse services and find what you need.</p>
          </div>

          <div>
            <span>02</span>
            <h3>Choose</h3>
            <p>Select a date and time that suits your schedule.</p>
          </div>

          <div>
            <span>03</span>
            <h3>Confirm</h3>
            <p>
              Review your selection and get ready for your appointment.
            </p>
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section className="about-section" id="about">
        <span className="small-label">A BETTER WAY TO PLAN</span>

        <h2>Your schedule should work for you.</h2>

        <p>
          SLOTLY is a smarter appointment booking experience designed
          to make scheduling simple, organized and stress-free.
        </p>

        <a href="#booking" className="primary-btn">
          Find a service ↗
        </a>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <a href="#" className="logo">
          slotly<span>.</span>
        </a>

        <p>Making every moment count.</p>

        <span>© 2026 SLOTLY. All rights reserved.</span>
      </footer>
    </main>
  );
}