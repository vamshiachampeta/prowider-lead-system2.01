
"use client";

import { useState } from "react";
import { Play, Activity } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function TestTools() {
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  async function runTest(endpoint: string, body = {}) {
    setLoading(true);
    setResult("");

    try {
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      setResult(JSON.stringify(data, null, 2));
    } catch (error) {
      setResult(
        error instanceof Error ? error.message : "Request failed"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="page-heading">
        <span className="eyebrow">ADMINISTRATION</span>
        <h1>Testing Tools</h1>
        <p className="muted">
          Test lead allocation, payment processing and system reliability.
        </p>
      </div>

      <div className="test-grid">
        <TestCard
          title="Generate Test Lead"
          description="Generate one sample customer enquiry."
          onClick={() => runTest("/api/test/generate-lead")}
        />

        <TestCard
          title="Generate 10 Leads"
          description="Test ten simultaneous enquiries."
          onClick={() => runTest("/api/test/bulk-leads", { count: 10 })}
        />

        <TestCard
          title="Generate 20 Leads"
          description="Test twenty simultaneous enquiries."
          onClick={() => runTest("/api/test/bulk-leads", { count: 20 })}
        />

        <TestCard
          title="Successful Payment"
          description="Simulate a successful payment webhook."
          onClick={() => runTest("/api/test/payment", { status: "success" })}
        />

        <TestCard
          title="Failed Payment"
          description="Simulate a failed payment."
          onClick={() => runTest("/api/test/payment", { status: "failed" })}
        />

        <TestCard
          title="Duplicate Webhook"
          description="Test duplicate payment event handling."
          onClick={() => runTest("/api/test/payment-duplicate")}
        />

        <TestCard
          title="Invalid Signature"
          description="Test webhook signature validation."
          onClick={() => runTest("/api/test/payment-invalid")}
        />

        <TestCard
          title="View Provider Quotas"
          description="Check all eight provider quotas."
          onClick={() => runTest("/api/test/quotas")}
        />

        <TestCard
          title="Pending Allocations"
          description="View leads waiting for allocation."
          onClick={() => runTest("/api/test/pending")}
        />

        <TestCard
          title="Retry Notifications"
          description="Retry failed notification deliveries."
          onClick={() => runTest("/api/test/retry-notifications")}
        />
      </div>

      <div className="result-card">
        <h3>
          <Activity size={20} /> Test Results
        </h3>

        {loading ? (
          <p>Running test...</p>
        ) : (
          <pre>{result || "Results will appear here."}</pre>
        )}
      </div>
    </div>
  );
}

function TestCard({
  title,
  description,
  onClick,
}: {
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <div className="test-card">
      <h3>{title}</h3>
      <p>{description}</p>

      <button
        className="btn btn-outline"
        onClick={onClick}
      >
        <Play size={16} /> Run Test
      </button>
    </div>
  );
}