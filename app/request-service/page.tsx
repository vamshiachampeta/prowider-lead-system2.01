
"use client";

import { useState } from "react";
import { submitEnquiry } from "@/lib/api";

export default function RequestServicePage() {
  const [form, setForm] = useState({
    customerName: "",
    mobile: "",
    city: "",
    serviceId: "service-1",
    description: "",
  });

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const result = await submitEnquiry(form);
      setMessage(result.message || "Enquiry submitted successfully!");
      setForm({
        customerName: "",
        mobile: "",
        city: "",
        serviceId: "service-1",
        description: "",
      });
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: "550px", margin: "40px auto", padding: "20px" }}>
      <h1>Request a Service</h1>
      <p>Submit your enquiry to connect with service providers.</p>

      <form onSubmit={handleSubmit}>
        <label>Full Name</label>
        <input
          name="customerName"
          value={form.customerName}
          onChange={handleChange}
          required
          placeholder="Enter your name"
        />

        <label>Mobile Number</label>
        <input
          name="mobile"
          value={form.mobile}
          onChange={handleChange}
          required
          pattern="[0-9]{10}"
          maxLength={10}
          placeholder="10-digit mobile number"
        />

        <label>City</label>
        <input
          name="city"
          value={form.city}
          onChange={handleChange}
          required
          placeholder="Enter your city"
        />

        <label>Service Type</label>
        <select
          name="serviceId"
          value={form.serviceId}
          onChange={handleChange}
        >
          <option value="service-1">Service 1</option>
          <option value="service-2">Service 2</option>
          <option value="service-3">Service 3</option>
        </select>

        <label>Description</label>
        <textarea
          name="description"
          value={form.description}
          onChange={handleChange}
          required
          placeholder="Describe the service you need"
          rows={4}
        />

        <button type="submit" disabled={loading}>
          {loading ? "Submitting..." : "Submit Enquiry"}
        </button>
      </form>

      {message && <p>{message}</p>}

      <style jsx>{`
        form {
          display: grid;
          gap: 12px;
        }
        input, select, textarea {
          padding: 12px;
          border: 1px solid #ccc;
          border-radius: 6px;
          font: inherit;
        }
        button {
          padding: 13px;
          background: #2563eb;
          color: white;
          border: none;
          border-radius: 6px;
          cursor: pointer;
        }
        button:disabled {
          opacity: 0.6;
        }
      `}</style>
    </main>
  );
}
