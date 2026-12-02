"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AdminDashboard() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState("Overview");

  // Dashboard data
  const [bookings, setBookings] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // Booking management
  const [updatingId, setUpdatingId] = useState(null);
  const [appointmentSearch, setAppointmentSearch] = useState("");
  const [appointmentStatusFilter, setAppointmentStatusFilter] = useState("all");

  // Service management
  const [serviceName, setServiceName] = useState("");
  const [serviceDescription, setServiceDescription] = useState("");
  const [serviceDuration, setServiceDuration] = useState("60");
  const [servicePrice, setServicePrice] = useState("");
  const [editingServiceId, setEditingServiceId] = useState(null);
  const [serviceMessage, setServiceMessage] = useState("");
  const [savingService, setSavingService] = useState(false);

  // Customer management
  const [customerSearch, setCustomerSearch] = useState("");

  const menuItems = [
    "Overview",
    "Appointments",
    "Services",
    "Customers",
    "Settings",
  ];

  // Load dashboard data
  async function loadDashboard() {
    setLoading(true);
    setErrorMessage("");

    try {
      const supabase = createClient();

      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData.user) {
        router.replace("/admin/login");
        return;
      }

      const [bookingResult, serviceResult] = await Promise.all([
        supabase
          .from("bookings")
          .select("*")
          .order("created_at", { ascending: false }),

        supabase
          .from("services")
          .select("*")
          .order("id", { ascending: true }),
      ]);

      if (bookingResult.error) throw bookingResult.error;
      if (serviceResult.error) throw serviceResult.error;

      setBookings(bookingResult.data || []);
      setServices(serviceResult.data || []);
    } catch (error) {
      setErrorMessage(error.message || "Could not load dashboard data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  // Sign out
  async function handleSignOut() {
    const supabase = createClient();

    const { error } = await supabase.auth.signOut();

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    router.replace("/admin/login");
    router.refresh();
  }

  // Update booking status
  async function updateBookingStatus(id, status) {
    setUpdatingId(id);
    setErrorMessage("");

    try {
      const supabase = createClient();

      const { error } = await supabase
        .from("bookings")
        .update({ status })
        .eq("id", id);

      if (error) throw error;

      await loadDashboard();
    } catch (error) {
      setErrorMessage(error.message || "Could not update booking status.");
    } finally {
      setUpdatingId(null);
    }
  }

  // Service form
  function resetServiceForm() {
    setServiceName("");
    setServiceDescription("");
    setServiceDuration("60");
    setServicePrice("");
    setEditingServiceId(null);
    setServiceMessage("");
  }

  function handleEditService(service) {
    setEditingServiceId(service.id);
    setServiceName(service.name);
    setServiceDescription(service.description || "");
    setServiceDuration(String(service.duration_minutes));
    setServicePrice(String(service.price));
    setServiceMessage("");
  }

  async function handleSaveService(event) {
    event.preventDefault();
    setServiceMessage("");

    if (!serviceName.trim() || servicePrice === "") {
      setServiceMessage("Please enter a service name and price.");
      return;
    }

    if (
      !Number.isFinite(Number(serviceDuration)) ||
      Number(serviceDuration) <= 0 ||
      !Number.isFinite(Number(servicePrice)) ||
      Number(servicePrice) < 0
    ) {
      setServiceMessage("Please enter a valid duration and price.");
      return;
    }

    setSavingService(true);

    try {
      const supabase = createClient();

      const serviceData = {
        name: serviceName.trim(),
        description: serviceDescription.trim(),
        duration_minutes: Number(serviceDuration),
        price: Number(servicePrice),
      };

      let result;

      if (editingServiceId) {
        result = await supabase
          .from("services")
          .update(serviceData)
          .eq("id", editingServiceId);
      } else {
        result = await supabase
          .from("services")
          .insert([serviceData]);
      }

      if (result.error) throw result.error;

      setServiceMessage(
        editingServiceId
          ? "Service updated successfully!"
          : "Service added successfully!"
      );

      setServiceName("");
      setServiceDescription("");
      setServiceDuration("60");
      setServicePrice("");
      setEditingServiceId(null);

      await loadDashboard();
    } catch (error) {
      setServiceMessage(error.message || "Could not save service.");
    } finally {
      setSavingService(false);
    }
  }

  // Deactivate service
  async function handleDeactivateService(id) {
    const confirmed = window.confirm(
      "Are you sure you want to deactivate this service?"
    );

    if (!confirmed) return;

    setServiceMessage("");

    try {
      const supabase = createClient();

      const { error } = await supabase
        .from("services")
        .update({ is_active: false })
        .eq("id", id);

      if (error) throw error;

      setServiceMessage("Service deactivated successfully!");
      await loadDashboard();
    } catch (error) {
      setServiceMessage(error.message || "Could not deactivate service.");
    }
  }

  // Customer data grouped by email
  const customerList = Object.values(
    bookings.reduce((result, booking) => {
      const email = (booking.customer_email || "unknown").toLowerCase();

      if (!result[email]) {
        result[email] = {
          name: booking.customer_name,
          email: booking.customer_email,
          phone: booking.customer_phone || "—",
          totalBookings: 0,
          latestBooking: booking.booking_date,
        };
      }

      result[email].totalBookings += 1;

      if (booking.booking_date > result[email].latestBooking) {
        result[email].latestBooking = booking.booking_date;
      }

      return result;
    }, {})
  );

  const filteredCustomers = customerList.filter((customer) => {
    const search = customerSearch.trim().toLowerCase();

    return (
      (customer.name || "").toLowerCase().includes(search) ||
      (customer.email || "").toLowerCase().includes(search) ||
      (customer.phone || "").toLowerCase().includes(search)
    );
  });

  // Appointment search and status filters
  const filteredAppointments = bookings.filter((booking) => {
    const search = appointmentSearch.trim().toLowerCase();
    const matchesSearch =
      !search ||
      [
        booking.booking_reference,
        booking.customer_name,
        booking.customer_email,
        booking.customer_phone,
        getServiceNameForSearch(booking.service_id),
      ].some((value) => String(value || "").toLowerCase().includes(search));

    const matchesStatus =
      appointmentStatusFilter === "all" ||
      booking.status === appointmentStatusFilter;

    return matchesSearch && matchesStatus;
  });

  // Helpers
  const uniqueCustomers = new Set(
    bookings.map((booking) => (booking.customer_email || "unknown").toLowerCase())
  );

  function getServiceName(serviceId) {
    const service = services.find((item) => item.id === serviceId);
    return service ? service.name : "Service unavailable";
  }
    function getServiceNameForSearch(serviceId) {
    const service = services.find((item) => item.id === serviceId);
    return service?.name || "";
  }

  function formatDate(date) {
    if (!date) return "—";

    return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  // Appointments table
  function renderAppointments(list) {
    if (list.length === 0) {
      const hasAnyBookings = bookings.length > 0;

      return (
        <div className="admin-empty">
          <div>▦</div>
          <h3>{hasAnyBookings ? "No matching appointments." : "No appointments yet."}</h3>
          <p>
            {hasAnyBookings
              ? "Try changing your search or status filter."
              : "New booking requests will appear here."}
          </p>
        </div>
      );
    }

    return (
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Booking Reference</th>
              <th>Customer</th>
              <th>Service</th>
              <th>Date & Time</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {list.map((booking) => (
              <tr key={booking.id}>
                <td>
                  <strong>{booking.booking_reference || "—"}</strong>
                </td>
                <td>
                  <strong>{booking.customer_name}</strong>
                  <small>{booking.customer_email}</small>
                  <small>{booking.customer_phone || "No phone"}</small>
                </td>

                <td>{getServiceName(booking.service_id)}</td>

                <td>
                  {formatDate(booking.booking_date)}
                  <small>{booking.booking_time}</small>
                </td>

                <td>
                  <span
                    className={`admin-status admin-status-${booking.status}`}
                  >
                    {booking.status}
                  </span>
                </td>

                <td>
                  {booking.status === "pending" ? (
                    <div className="admin-actions">
                      <button
                        type="button"
                        disabled={updatingId === booking.id}
                        onClick={() =>
                          updateBookingStatus(booking.id, "confirmed")
                        }
                      >
                        Confirm
                      </button>

                      <button
                        type="button"
                        className="admin-cancel-btn"
                        disabled={updatingId === booking.id}
                        onClick={() =>
                          updateBookingStatus(booking.id, "cancelled")
                        }
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <span className="admin-action-done">Updated</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <main className="admin-layout">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <a href="/" className="admin-logo">
          slotly<span>.</span>
        </a>

        <p className="admin-menu-label">WORKSPACE</p>

        <nav className="admin-menu">
          {menuItems.map((item) => (
            <button
              key={item}
              className={activeTab === item ? "active" : ""}
              onClick={() => setActiveTab(item)}
            >
              {item === "Overview" && "◫"}
              {item === "Appointments" && "▦"}
              {item === "Services" && "✦"}
              {item === "Customers" && "♙"}
              {item === "Settings" && "⚙"}
              <span>{item}</span>
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-bottom">
          <span>FORMORA DIGITAL STUDIO</span>
          <p>Powered by Slotly</p>
        </div>
      </aside>

      {/* Main content */}
      <section className="admin-main">
        <header className="admin-header">
          <div>
            <span className="admin-eyebrow">
              WORKSPACE / {activeTab.toUpperCase()}
            </span>
            <h1>{activeTab}</h1>
          </div>

          <a href="/" className="admin-view-site">
            View website ↗
          </a>
        </header>

        {errorMessage && (
          <p className="admin-error">{errorMessage}</p>
        )}

        {loading ? (
          <div className="admin-content-card">
            <div className="admin-empty">
              <h3>Loading your workspace...</h3>
              <p>Please wait while we fetch your data.</p>
            </div>
          </div>
        ) : (
          <>
            {/* OVERVIEW */}
            {activeTab === "Overview" && (
              <>
                <div className="admin-welcome">
                  <div>
                    <span>YOUR BUSINESS AT A GLANCE</span>
                    <h2>Welcome back, Admin.</h2>
                    <p>Here's what's happening with your appointments.</p>
                  </div>
                  <div className="admin-welcome-icon">✦</div>
                </div>

                <div className="admin-stats">
                  <article>
                    <span>Total bookings</span>
                    <strong>{bookings.length}</strong>
                    <small>All time</small>
                  </article>

                  <article>
                    <span>Pending requests</span>
                    <strong>
                      {bookings.filter((b) => b.status === "pending").length}
                    </strong>
                    <small>Awaiting review</small>
                  </article>

                  <article>
                    <span>Services</span>
                    <strong>
                      {services.filter((s) => s.is_active).length}
                    </strong>
                    <small>Active services</small>
                  </article>

                  <article>
                    <span>Customers</span>
                    <strong>{uniqueCustomers.size}</strong>
                    <small>Unique customers</small>
                  </article>
                </div>

                <div className="admin-content-card">
                  <div className="admin-card-heading">
                    <div>
                      <span>LATEST ACTIVITY</span>
                      <h3>Recent appointments</h3>
                    </div>

                    <button onClick={() => setActiveTab("Appointments")}>
                      View all ↗
                    </button>
                  </div>

                  {renderAppointments(bookings.slice(0, 5))}
                </div>
              </>
            )}

            {/* APPOINTMENTS */}
            {activeTab === "Appointments" && (
              <div className="admin-content-card">
                <div className="admin-card-heading">
                  <div>
                    <span>BOOKING MANAGEMENT</span>
                    <h3>All appointments ({filteredAppointments.length} of {bookings.length})</h3>
                  </div>

                  <button onClick={loadDashboard}>Refresh ↻</button>
                </div>

                <div className="admin-customer-search admin-appointment-search">
                  <span>⌕</span>
                  <input
                    type="search"
                    placeholder="Search reference, customer, email or phone..."
                    value={appointmentSearch}
                    onChange={(event) => setAppointmentSearch(event.target.value)}
                    aria-label="Search appointments"
                  />
                  {appointmentSearch && (
                    <button
                      type="button"
                      onClick={() => setAppointmentSearch("")}
                      aria-label="Clear appointment search"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div className="admin-appointment-filters">
                  <label htmlFor="appointment-status-filter">Filter by status</label>
                  <select
                    id="appointment-status-filter"
                    className="admin-appointment-status-filter"
                    value={appointmentStatusFilter}
                    onChange={(event) => setAppointmentStatusFilter(event.target.value)}
                  >
                    <option value="all">All statuses ({bookings.length})</option>
                    <option value="pending">Pending ({bookings.filter((booking) => booking.status === "pending").length})</option>
                    <option value="confirmed">Confirmed ({bookings.filter((booking) => booking.status === "confirmed").length})</option>
                    <option value="cancelled">Cancelled ({bookings.filter((booking) => booking.status === "cancelled").length})</option>
                  </select>

                  {(appointmentSearch || appointmentStatusFilter !== "all") && (
                    <button
                      type="button"
                      className="admin-clear-filters"
                      onClick={() => {
                        setAppointmentSearch("");
                        setAppointmentStatusFilter("all");
                      }}
                    >
                      Clear filters
                    </button>
                  )}
                </div>

                <p className="admin-results-count">
                  Showing {filteredAppointments.length} appointment(s)
                </p>

                {renderAppointments(filteredAppointments)}
              </div>
            )}
                        {/* SERVICES */}
            {activeTab === "Services" && (
              <>
                <div className="admin-content-card">
                  <div className="admin-card-heading">
                    <div>
                      <span>SERVICE MANAGEMENT</span>
                      <h3>
                        {editingServiceId ? "Edit service" : "Add a new service"}
                      </h3>
                    </div>
                  </div>

                  <form
                    className="admin-service-form"
                    onSubmit={handleSaveService}
                  >
                    <label>
                      Service name
                      <input
                        type="text"
                        placeholder="e.g. Personal Consultation"
                        value={serviceName}
                        onChange={(e) => setServiceName(e.target.value)}
                        required
                      />
                    </label>

                    <label>
                      Description
                      <textarea
                        placeholder="Describe your service..."
                        value={serviceDescription}
                        onChange={(e) =>
                          setServiceDescription(e.target.value)
                        }
                      />
                    </label>

                    <div className="admin-service-fields">
                      <label>
                        Duration (minutes)
                        <input
                          type="number"
                          min="1"
                          value={serviceDuration}
                          onChange={(e) =>
                            setServiceDuration(e.target.value)
                          }
                          required
                        />
                      </label>

                      <label>
                        Price (₹)
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="499"
                          value={servicePrice}
                          onChange={(e) => setServicePrice(e.target.value)}
                          required
                        />
                      </label>
                    </div>

                    <div className="admin-service-form-actions">
                      <button type="submit" disabled={savingService}>
                        {savingService
                          ? "Saving..."
                          : editingServiceId
                            ? "Update service"
                            : "Add service"}
                      </button>

                      {editingServiceId && (
                        <button
                          type="button"
                          onClick={resetServiceForm}
                        >
                          Cancel edit
                        </button>
                      )}
                    </div>

                    {serviceMessage && (
                      <p className="admin-service-message">
                        {serviceMessage}
                      </p>
                    )}
                  </form>
                </div>

                <div className="admin-content-card admin-services-list">
                  <div className="admin-card-heading">
                    <div>
                      <span>YOUR CATALOGUE</span>
                      <h3>All services ({services.length})</h3>
                    </div>

                    <button onClick={loadDashboard}>Refresh ↻</button>
                  </div>

                  {services.length === 0 ? (
                    <div className="admin-empty">
                      <h3>No services found.</h3>
                      <p>Add your first service using the form above.</p>
                    </div>
                  ) : (
                    <div className="admin-service-grid">
                      {services.map((service) => (
                        <article
                          className="admin-service-card"
                          key={service.id}
                        >
                          <div className="admin-service-card-top">
                            <span>✦</span>
                            <span
                              className={
                                service.is_active
                                  ? "service-active"
                                  : "service-inactive"
                              }
                            >
                              {service.is_active ? "Active" : "Inactive"}
                            </span>
                          </div>

                          <h3>{service.name}</h3>
                          <p>
                            {service.description ||
                              "No description provided."}
                          </p>

                          <div className="admin-service-details">
                            <span>
                              {service.duration_minutes} minutes
                            </span>
                            <strong>
                              ₹
                              {Number(service.price).toLocaleString("en-IN")}
                            </strong>
                          </div>

                          <div className="admin-service-card-actions">
                            <button
                              type="button"
                              onClick={() => handleEditService(service)}
                            >
                              Edit
                            </button>

                            {service.is_active && (
                              <button
                                type="button"
                                className="admin-cancel-btn"
                                onClick={() =>
                                  handleDeactivateService(service.id)
                                }
                              >
                                Deactivate
                              </button>
                            )}
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* CUSTOMERS */}
            {activeTab === "Customers" && (
              <div className="admin-content-card">
                <div className="admin-card-heading">
                  <div>
                    <span>CUSTOMER MANAGEMENT</span>
                    <h3>All customers ({customerList.length})</h3>
                  </div>

                  <button onClick={loadDashboard}>Refresh ↻</button>
                </div>

                <div className="admin-customer-search">
                  <span>⌕</span>
                  <input
                    type="text"
                    placeholder="Search by name, email or phone..."
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                  />
                </div>

                {filteredCustomers.length === 0 ? (
                  <div className="admin-empty">
                    <div>♙</div>
                    <h3>No customers found.</h3>
                    <p>Try another search or wait for new bookings.</p>
                  </div>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table admin-customer-table">
                      <thead>
                        <tr>
                          <th>Customer</th>
                          <th>Phone</th>
                          <th>Total bookings</th>
                          <th>Latest booking</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredCustomers.map((customer) => (
                          <tr key={customer.email}>
                            <td>
                              <strong>{customer.name}</strong>
                              <small>{customer.email}</small>
                            </td>

                            <td>{customer.phone}</td>

                            <td>
                              <strong>{customer.totalBookings}</strong>
                            </td>

                            <td>{formatDate(customer.latestBooking)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* SETTINGS */}
            {activeTab === "Settings" && (
              <div className="admin-content-card">
                <div className="admin-card-heading">
                  <div>
                    <span>ACCOUNT SETTINGS</span>
                    <h3>Manage your account</h3>
                  </div>
                </div>

                <div className="admin-settings-section">
                  <div>
                    <h3>Admin account</h3>
                    <p>Manage your Slotly administrator session.</p>
                  </div>

                  <button
                    type="button"
                    className="admin-signout-btn"
                    onClick={handleSignOut}
                  >
                    <span>↪</span> Sign Out
                  </button>
                </div>

                <div className="admin-settings-section">
                  <div>
                    <h3>Platform</h3>
                    <p>Slotly appointment booking platform</p>
                    <small>Powered by FORMORA DIGITAL STUDIO</small>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}