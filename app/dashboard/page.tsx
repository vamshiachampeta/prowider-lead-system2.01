
"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, RefreshCw, Users } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

type Lead = {
  id: string;
  customerName: string;
  mobile: string;
  city: string;
  serviceName: string;
  description: string;
  createdAt: string;
};

type Provider = {
  id: string;
  name: string;
  services: string[];
  quota: number;
  totalLeads: number;
  remainingQuota: number;
  leads: Lead[];
};

export default function Dashboard() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [search, setSearch] = useState("");
  const [service, setService] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchProviders = useCallback(async () => {
    try {
      setError("");

      const response = await fetch(
        `${API_URL}/api/providers/dashboard`
      );

      if (!response.ok) {
        throw new Error("Unable to load dashboard.");
      }

      const data = await response.json();
      setProviders(data.providers);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Dashboard error"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialTimer=setTimeout(() => {
        fetchProviders();
    }, 0);
    

    // Temporary polling. We will replace this with Socket.IO.
    const timer = setInterval(fetchProviders, 10000);

    return () => {
        clearTimeout(initialTimer);
        clearInterval(timer);
    };
  }, [fetchProviders]);

  return (
    <div>
      <div className="page-heading">
        <span className="eyebrow">PROVIDER MANAGEMENT</span>
        <h1>Provider Dashboard</h1>
        <p className="muted">
          Monitor provider leads and monthly quotas.
        </p>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={18} />
          <input
            placeholder="Search customer or mobile..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={service}
          onChange={(e) => setService(e.target.value)}
        >
          <option value="all">All Services</option>
          <option value="Service 1">Service 1</option>
          <option value="Service 2">Service 2</option>
          <option value="Service 3">Service 3</option>
        </select>

        <button className="btn btn-outline" onClick={fetchProviders}>
          <RefreshCw size={17} /> Refresh
        </button>
      </div>

      {loading && <p>Loading providers...</p>}
      {error && <div className="alert error">{error}</div>}

      {!loading && !error && (
        <div className="provider-grid">
          {providers.map((provider) => {
            const filteredLeads = provider.leads.filter((lead) => {
              const matchesSearch =
                `${lead.customerName} ${lead.mobile}`
                  .toLowerCase()
                  .includes(search.toLowerCase());

              const matchesService =
                service === "all" || lead.serviceName === service;

              return matchesSearch && matchesService;
            });

            const progress =
              (provider.totalLeads / provider.quota) * 100;

            return (
              <div className="provider-card" key={provider.id}>
                <div className="provider-title">
                  <div className="feature-icon">
                    <Users size={22} />
                  </div>
                  <div>
                    <h3>{provider.name}</h3>
                    <span className="muted">
                      {provider.services.join(", ")}
                    </span>
                  </div>
                </div>

                <div className="stats-row">
                  <div>
                    <strong>{provider.totalLeads}</strong>
                    <span>Received</span>
                  </div>
                  <div>
                    <strong>{provider.remainingQuota}</strong>
                    <span>Remaining</span>
                  </div>
                  <div>
                    <strong>{provider.quota}</strong>
                    <span>Monthly quota</span>
                  </div>
                </div>

                <div className="progress-track">
                  <div
                    className="progress-value"
                    style={{
                      width: `${Math.min(progress, 100)}%`,
                    }}
                  />
                </div>

                <h4>Received Leads ({filteredLeads.length})</h4>

                {filteredLeads.length === 0 ? (
                  <p className="muted">No matching leads.</p>
                ) : (
                  <div className="lead-list">
                    {filteredLeads.map((lead) => (
                      <div className="lead-item" key={lead.id}>
                        <strong>{lead.customerName}</strong>
                        <p>{lead.mobile} · {lead.city}</p>
                        <p>{lead.serviceName}</p>
                        <p>{lead.description}</p>
                        <small>
                          {new Date(lead.createdAt).toLocaleString()}
                        </small>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}